
import "server-only";

import type { createClient } from "@/lib/supabase/server";

import {
  parseFoodPreferences,
  hasFoodConflict,
} from "@/lib/recipes/food-preferences";

type SupabaseClient = Awaited<
  ReturnType<typeof createClient>
>;

type RecipeIngredient = {
  id: string;
  ingredient_id: string | null;
  ingredient_name: string;
  amount_text: string | null;
  is_pantry: boolean;
  position: number;
};

type RecipeRow = {
  id: string;
  title: string;
  description: string | null;
  image_url: string | null;
  prep_time: number;
  cook_time: number;
  difficulty: "Easy" | "Medium" | "Hard";
  source: "catalog" | "ai";
  recipe_ingredients: RecipeIngredient[];
  instructions?: string[] | null;
  chef_tip?: string | null;
};

type RecipeDetailsRow = RecipeRow & {
  servings: number;
  calories: number | null;
  protein: number | null;
  carbs: number | null;
  fats: number | null;
  instructions: string[];
  chef_tip: string | null;
};

type FridgeItem = {
  ingredient_id: string | null;
  custom_name: string | null;
  ingredients: {
    name: string;
  } | null;
};

export type Recipe = {
  id: string;
  title: string;
  description: string | null;
  image: string;
  cookingTime: number;
  difficulty: "Easy" | "Medium" | "Hard";
  source: "catalog" | "ai";
  ingredients: string[];
  matchedIngredients: string[];
  missingIngredients: string[];
  matchPercentage: number | null;
};

type AvailabilityChecker =
  | ((ingredient: RecipeIngredient) => boolean)
  | null;

const recipeSelect = `
  id,
  title,
  description,
  image_url,
  prep_time,
  cook_time,
  difficulty,
  source,
  recipe_ingredients (
    id,
    ingredient_id,
    ingredient_name,
    amount_text,
    is_pantry,
    position
  )
`;

function normalize(value: string): string {
  return value.trim().toLowerCase();
}

// Load user's fridge

async function loadFridge(
  supabase: SupabaseClient,
  userId: string
) {
  const result = await supabase
    .from("fridge_items")
    .select(
      `
        ingredient_id,
        custom_name,
        ingredients (
          name
        )
      `,
      { count: "exact" }
    )
    .eq("user_id", userId);

  if (result.error) {
    console.error(
      "Unable to load fridge:",
      result.error.message
    );
  }

  return {
    items: result.error
      ? null
      : (result.data ?? []) as unknown as FridgeItem[],
    count: result.error ? null : result.count,
  };
}

// Check ingredient availability

function createAvailabilityChecker(
  fridgeItems: FridgeItem[] | null
): AvailabilityChecker {
  if (fridgeItems === null) return null;

  const ingredientIds = new Set(
    fridgeItems
      .map((item) => item.ingredient_id)
      .filter((id): id is string => id !== null)
  );

  const customNames = new Set(
    fridgeItems
      .map((item) => normalize(item.custom_name ?? ""))
      .filter(Boolean)
  );

  const allNames = new Set(
    fridgeItems
      .map((item) =>
        normalize(
          item.custom_name ??
          item.ingredients?.name ??
          ""
        )
      )
      .filter(Boolean)
  );

  return (ingredient) => {
    const name = normalize(
      ingredient.ingredient_name
    );

    return ingredient.ingredient_id
      ? ingredientIds.has(ingredient.ingredient_id) ||
          customNames.has(name)
      : allNames.has(name);
  };
}

// Calculate recipe match

function calculateMatch(
  recipe: RecipeRow,
  isAvailable: AvailabilityChecker
): Recipe {
  const requiredIngredients = Array.from(
    new Map(
      recipe.recipe_ingredients
        .filter((ingredient) => !ingredient.is_pantry)
        .sort((a, b) => a.position - b.position)
        .map((ingredient) => [
          ingredient.ingredient_id ??
            normalize(ingredient.ingredient_name),
          ingredient,
        ])
    ).values()
  );

  const matchedIngredients: string[] = [];
  const missingIngredients: string[] = [];

  if (isAvailable) {
    for (const ingredient of requiredIngredients) {
      if (isAvailable(ingredient)) {
        matchedIngredients.push(
          ingredient.ingredient_name
        );
      } else {
        missingIngredients.push(
          ingredient.ingredient_name
        );
      }
    }
  }

  const matchPercentage =
    !isAvailable ||
    requiredIngredients.length === 0
      ? null
      : Math.round(
          (matchedIngredients.length /
            requiredIngredients.length) * 100
        );

  return {
    id: recipe.id,
    title: recipe.title,
    description: recipe.description,
    image: recipe.image_url ?? "",
    cookingTime: recipe.prep_time + recipe.cook_time,
    difficulty: recipe.difficulty,
    source: recipe.source,

    ingredients: requiredIngredients.map(
      (ingredient) => ingredient.ingredient_name
    ),

    matchedIngredients,
    missingIngredients,
    matchPercentage,
  };
}

// Load recipe catalog

export async function getRecipeMatches(
  supabase: SupabaseClient,
  userId: string,
  personalize = false
) {
  const [recipesResult, fridge, profileResult] =
    await Promise.all([
      supabase
        .from("recipes")
        .select(
          personalize
            ? recipeSelect + ", instructions, chef_tip"
            : recipeSelect
        )
        .order("title"),

      loadFridge(supabase, userId),

      personalize
        ? supabase
            .from("user_preferences")
            .select("dietary_preference, allergies, disliked_ingredients")
            .eq("user_id", userId)
            .maybeSingle()
        : Promise.resolve(null),
    ]);

  if (recipesResult.error) {
    console.error(
      "Unable to load recipes:",
      recipesResult.error.message
    );
  }

  const recipeRows = (
    recipesResult.data ?? []
  ) as unknown as RecipeRow[];

  const isAvailable =
    createAvailabilityChecker(fridge.items);

  const recipes = recipeRows.map((recipe) =>
    calculateMatch(recipe, isAvailable)
  );

  let recommendedRecipes: Recipe[] = [];
  let recommendationError = false;

  if (personalize && !recipesResult.error) {
    try {
      if (!profileResult || profileResult.error) {
        throw new Error("Unable to load food preferences.");
      }

      const preferences =
        parseFoodPreferences(profileResult.data);

      const compatibleRecipes = recipes.filter(
        (recipe, index) => {
          const row = recipeRows[index];

          if (!row.recipe_ingredients?.length) {
            return false;
          }

          const recipeContent = [
            row.title,
            row.description ?? "",
            ...row.recipe_ingredients.flatMap((ingredient) => [
              ingredient.ingredient_name,
              ingredient.amount_text ?? "",
            ]),
            ...(row.instructions ?? []),
            row.chef_tip ?? "",
          ];

          return !hasFoodConflict(
            recipeContent,
            preferences
          );
        }
      );

      recommendedRecipes = getRecommendedRecipes(
        compatibleRecipes,
        userId,
        3
      );
    } catch (error) {
      console.error(
        "Unable to personalize recommendations:",
        error
      );

      recommendationError = true;
    }
  }

  return {
    recipes,
    recommendedRecipes,
    recommendationError,
    ingredientCount: fridge.count,
    recipeError: !!recipesResult.error,
  };
}

// Load a single recipe with all details

export async function getRecipeDetails(
  supabase: SupabaseClient,
  userId: string,
  recipeId: string
) {
  const [recipeResult, fridge, savedResult] =
    await Promise.all([
      supabase
        .from("recipes")
        .select(`
          ${recipeSelect},
          servings,
          calories,
          protein,
          carbs,
          fats,
          instructions,
          chef_tip
        `)
        .eq("id", recipeId)
        .maybeSingle(),

      loadFridge(supabase, userId),

      supabase
        .from("saved_recipes")
        .select("recipe_id")
        .eq("user_id", userId)
        .eq("recipe_id", recipeId)
        .maybeSingle(),
    ]);

  if (recipeResult.error) {
    console.error(
      "Unable to load recipe:",
      recipeResult.error.message
    );

    return {
      details: null,
      error: true,
    };
  }

  if (!recipeResult.data) {
    return {
      details: null,
      error: false,
    };
  }

  const row =
    recipeResult.data as unknown as RecipeDetailsRow;

  const isAvailable =
    createAvailabilityChecker(fridge.items);

  const recipe = calculateMatch(
    row,
    isAvailable
  );

  const ingredients = [...row.recipe_ingredients]
    .sort((a, b) => a.position - b.position)
    .map((ingredient) => ({
      ...ingredient,
      available: isAvailable
        ? isAvailable(ingredient)
        : null,
    }));

  return {
    error: false,
    details: {
      recipe,
      ingredients,
      prepTime: row.prep_time,
      cookTime: row.cook_time,
      servings: row.servings,

      nutrition: {
        calories: row.calories,
        protein: row.protein,
        carbs: row.carbs,
        fats: row.fats,
      },

      instructions: row.instructions,
      chefTip: row.chef_tip,
      saved: !!savedResult.data,
      savedError: !!savedResult.error,
      fridgeError: fridge.items === null,
    },
  };
}

// Stable daily rotation

function hashString(value: string): number {
  let hash = 0;

  for (let i = 0; i < value.length; i++) {
    hash =
      (Math.imul(31, hash) + value.charCodeAt(i)) >>> 0;
  }

  return hash;
}

// Dashboard recommendations

export function getRecommendedRecipes(
  recipes: Recipe[],
  userId: string,
  limit = 3,
  date = new Date()
): Recipe[] {
  if (!recipes.length) return [];

  const sorted = [...recipes].sort(
    (a, b) => a.id.localeCompare(b.id)
  );

  const day = Math.floor(
    date.getTime() / 86_400_000
  );

  const userSeed = hashString(userId);

  const startIndex =
    (userSeed + day) % sorted.length;

  const rotated = [
    ...sorted.slice(startIndex),
    ...sorted.slice(0, startIndex),
  ];

  return rotated
    .sort(
      (a, b) => {
        const band = (value: number | null) =>
          value === null
            ? -1
            : Math.floor(Math.min(value, 99) / 10);

        return band(b.matchPercentage) -
          band(a.matchPercentage);
      }
    )
    .slice(0, limit);
}
