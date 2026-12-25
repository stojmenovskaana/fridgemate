
import { NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/server";

import {
  parseFoodPreferences,
  type FoodPreferences,
} from "@/lib/recipes/food-preferences";

import {
  generateRecipe,
  RecipeGenerationError,
  type RecipePreferences,
} from "@/lib/ai/generate-recipe";

export const runtime = "nodejs";

const mealTypes = [
  "Any",
  "Breakfast",
  "Lunch",
  "Dinner",
  "Snack",
];

const dietaryPreferences = [
  "No preference",
  "High protein",
  "Vegetarian",
  "Vegan",
  "Low carb",
  "Mediterranean",
];

type FridgeItem = {
  custom_name: string | null;
  ingredients: {
    name: string;
  } | null;
};

function invalidPreferences(): never {
  throw new RecipeGenerationError(
    "Invalid recipe preferences.",
    400
  );
}

function optionalNumber(
  value: unknown,
  min: number,
  max: number
): number | null {
  if (
    value === undefined ||
    value === null
  ) {
    return null;
  }

  if (
    typeof value !== "number" ||
    !Number.isInteger(value) ||
    value < min ||
    value > max
  ) {
    invalidPreferences();
  }

  return value;
}

function validatePreferences(
  value: unknown
): RecipePreferences {
  if (
    typeof value !== "object" ||
    value === null ||
    Array.isArray(value)
  ) {
    invalidPreferences();
  }

  const data = value as Record<string, unknown>;

  const mealType = data.mealType ?? "Any";

  const dietaryPreference =
    data.dietaryPreference ?? "No preference";

  const servings = data.servings ?? 2;

  const onlyFridge = data.onlyFridge ?? false;

  const avoidIngredients =
    data.avoidIngredients ?? "";

  if (
    typeof mealType !== "string" ||
    !mealTypes.includes(mealType)
  ) {
    invalidPreferences();
  }

  if (
    typeof dietaryPreference !== "string" ||
    !dietaryPreferences.includes(dietaryPreference)
  ) {
    invalidPreferences();
  }

  if (
    typeof servings !== "number" ||
    !Number.isInteger(servings) ||
    servings < 1 ||
    servings > 6
  ) {
    invalidPreferences();
  }

  if (typeof onlyFridge !== "boolean") {
    invalidPreferences();
  }

  if (
    typeof avoidIngredients !== "string" ||
    avoidIngredients.length > 500
  ) {
    invalidPreferences();
  }

  return {
    mealType,
    servings,

    maxTime: optionalNumber(
      data.maxTime, 5, 240
    ),

    dietaryPreference,

    maxCalories: optionalNumber(
      data.maxCalories, 1, 3000
    ),

    minProtein: optionalNumber(
      data.minProtein, 0, 300
    ),

    avoidIngredients:
      avoidIngredients.trim(),

    onlyFridge,
  };
}

export async function POST(request: Request) {
  try {
    const supabase = await createClient();

    // 1. Check authentication

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        {
          error: "You must be signed in.",
        },
        {
          status: 401,
        }
      );
    }

    // 2. Validate user preferences

    const body: unknown =
      await request.json().catch(() => null);

    const requestedPreferences =
      validatePreferences(body);

    const profileResult = await supabase
      .from("user_preferences")
      .select("dietary_preference, allergies, disliked_ingredients")
      .eq("user_id", user.id)
      .maybeSingle();

    if (profileResult.error) {
      console.error(
        "Unable to load food preferences:",
        profileResult.error.message
      );

      throw new RecipeGenerationError(
        "Unable to load your food preferences. Please try again.",
        503
      );
    }

    let foodPreferences: FoodPreferences;

    try {
      foodPreferences = parseFoodPreferences(profileResult.data);
    } catch {
      throw new RecipeGenerationError(
        "Please review your food preferences in your profile.",
        422
      );
    }

    const preferences: RecipePreferences = {
      ...requestedPreferences,
      foodPreferences,
    };

    // 3. Load the user's fridge

    const {
      data: fridgeData,
      error: fridgeError,
    } = await supabase
      .from("fridge_items")
      .select(`
        custom_name,
        ingredients (
          name
        )
      `)
      .eq("user_id", user.id);

    if (fridgeError) {
      console.error(
        "Unable to load fridge:",
        fridgeError.message
      );

      return NextResponse.json(
        {
          error: "Unable to load your fridge ingredients.",
        },
        {
          status: 500,
        }
      );
    }

    const fridgeItems =
      (fridgeData ?? []) as unknown as FridgeItem[];

    const names = fridgeItems
      .map(
        (item) =>
          item.custom_name ??
          item.ingredients?.name ??
          ""
      )
      .map((name) => name.trim())
      .filter(Boolean);

    const fridgeIngredients = Array.from(
      new Map(
        names.map((name) => [
          name.toLowerCase(),
          name,
        ])
      ).values()
    );

    if (fridgeIngredients.length === 0) {
      return NextResponse.json(
        {
          error: "Add ingredients to your fridge before generating a recipe.",
        },
        {
          status: 400,
        }
      );
    }

    // 4. Generate recipe with Gemini

    const recipe = await generateRecipe(
      fridgeIngredients,
      preferences
    );

    // 5. Save recipe and ingredients atomically

    const {
      data: recipeId,
      error: saveError,
    } = await supabase.rpc(
      "save_ai_recipe",
      {
        p_recipe: recipe,
      }
    );

    if (
      saveError ||
      typeof recipeId !== "string"
    ) {
      console.error(
        "Unable to save generated recipe:",
        saveError?.message
      );

      return NextResponse.json(
        {
          error: "The recipe was generated but could not be saved. Please try again.",
        },
        {
          status: 500,
        }
      );
    }

    // 6. Return the new recipe ID

    return NextResponse.json(
      {
        success: true,
        recipeId,
      },
      {
        status: 201,
      }
    );

  } catch (error) {
    if (
      error instanceof RecipeGenerationError
    ) {
      return NextResponse.json(
        {
          error: error.message,
        },
        {
          status: error.status,
        }
      );
    }

    if (
      error instanceof Error &&
      (
        error.name === "TimeoutError" ||
        error.name === "AbortError"
      )
    ) {
      return NextResponse.json(
        {
          error: "Recipe generation timed out. Please try again.",
        },
        {
          status: 504,
        }
      );
    }

    console.error(
      "Recipe generation failed:",
      error
    );

    return NextResponse.json(
      {
        error: "Unable to generate a recipe. Please try again.",
      },
      {
        status: 500,
      }
    );
  }
}
