import AddMissingIngredientsButton from "@/components/recipes/add-missing-ingredients-button";

import Link from "next/link";
import { redirect, notFound } from "next/navigation";

import {
  ArrowLeft,
  CheckCircle2,
  Circle,
  ShoppingBasket,
  Lightbulb,
  Flame,
  Beef,
  Wheat,
  Droplets,
} from "lucide-react";

import { createClient } from "@/lib/supabase/server";
import { getRecipeDetails } from "@/lib/recipes/recommendations";

import RecipeDetailsHeader from "@/components/recipes/recipe-details-header";
import LogMealButton from "@/components/recipes/log-meal-button";

type RecipeDetailsPageProps = {
  params: Promise<{
    id: string;
  }>;
};

export default async function RecipeDetailsPage({
  params,
}: RecipeDetailsPageProps) {
  const { id } = await params;

  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/login");
  }

  const validId =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      id
    );

  if (!validId) {
    notFound();
  }

  const result = await getRecipeDetails(
    supabase,
    user.id,
    id
  );

  if (result.error) {
    return (
      <main className="mx-auto w-full max-w-[1280px] px-4 py-8 sm:px-6 lg:px-10">
        <Link
          href="/recipes"
          className="text-sm text-[#52633D]"
        >
          Back to recipes
        </Link>

        <p
          role="alert"
          className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          Unable to load this recipe. Please refresh
          and try again.
        </p>
      </main>
    );
  }

  if (!result.details) {
    notFound();
  }

  const details = result.details;
  const recipe = details.recipe;

  const mainIngredients =
    details.ingredients.filter(
      (ingredient) => !ingredient.is_pantry
    );

  const pantryIngredients =
    details.ingredients.filter(
      (ingredient) => ingredient.is_pantry
    );

  const missingIngredients =
    recipe.missingIngredients;

  const nutrition = [
    {
      label: "Calories",
      value: details.nutrition.calories,
      unit: "kcal",
      icon: Flame,
    },
    {
      label: "Protein",
      value: details.nutrition.protein,
      unit: "g",
      icon: Beef,
    },
    {
      label: "Carbs",
      value: details.nutrition.carbs,
      unit: "g",
      icon: Wheat,
    },
    {
      label: "Fats",
      value: details.nutrition.fats,
      unit: "g",
      icon: Droplets,
    },
  ];

  const nutritionUnavailable = nutrition.every(
    (item) => item.value === null
  );

  return (
    <main className="mx-auto w-full max-w-[1280px] px-4 py-7 sm:px-6 sm:py-9 lg:px-10">
      {/* Back navigation */}

      <Link
        href="/recipes"
        className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-[#52633D] hover:underline"
      >
        <ArrowLeft size={18} />
        Back to recipes
      </Link>

      {/* Recipe header */}

      <RecipeDetailsHeader
        key={`${recipe.id}:${details.saved}`}
        recipe={recipe}
        userId={user.id}
        servings={details.servings}
        prepTime={details.prepTime}
        cookTime={details.cookTime}
        initialSaved={details.saved}
        savedError={details.savedError}
      />

      <div className="mt-6">
        <LogMealButton
          userId={user.id}
          recipeId={recipe.id}
          recipeTitle={recipe.title}
          nutrition={details.nutrition}
        />
      </div>

      {/* Ingredients and instructions */}

      <div className="mt-10 grid items-start gap-10 border-t border-[#E2E4DC] pt-8 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-14">
        {/* Left column */}

        <div className="min-w-0 space-y-8">
          {/* Ingredients */}

          <section>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-xl font-semibold text-[#2A3312] sm:text-2xl">
                Ingredients
              </h2>

              {recipe.matchPercentage !== null && (
                <span className="rounded-full bg-[#E7EBDD] px-3 py-1.5 text-xs font-medium text-[#52633D]">
                  {recipe.matchPercentage}% match
                </span>
              )}
            </div>

            <p className="mt-2 text-sm text-[#777D70]">
              For {details.servings}{" "}
              {details.servings === 1
                ? "serving"
                : "servings"}
            </p>

            {recipe.matchPercentage !== null && (
              <div className="mt-4">
                <div
                  role="progressbar"
                  aria-label="Ingredient match"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={recipe.matchPercentage}
                  className="h-2 overflow-hidden rounded-full bg-[#E7EBDD]"
                >
                  <div
                    className="h-full rounded-full bg-[#87936D]"
                    style={{
                      width: `${recipe.matchPercentage}%`,
                    }}
                  />
                </div>

                <p className="mt-2 text-xs text-[#777D70]">
                  {recipe.matchedIngredients.length} of{" "}
                  {recipe.ingredients.length} main
                  ingredients available
                </p>
              </div>
            )}

            {details.fridgeError && (
              <p
                role="alert"
                className="mt-4 text-sm text-[#777D70]"
              >
                Ingredient availability is currently
                unavailable.
              </p>
            )}

            {/* Main ingredients */}

            <ul className="mt-5 divide-y divide-[#E2E4DC]">
              {mainIngredients.map((ingredient) => (
                <li
                  key={ingredient.id}
                  className="flex items-center gap-3 py-3.5"
                >
                  {ingredient.available === true ? (
                    <CheckCircle2
                      size={19}
                      className="shrink-0 text-[#52633D]"
                      aria-label="Available"
                    />
                  ) : (
                    <Circle
                      size={19}
                      className={`shrink-0 ${
                        ingredient.available === null
                          ? "text-[#B4B7AC]"
                          : "text-[#B58C51]"
                      }`}
                      aria-label={
                        ingredient.available === null
                          ? "Availability unknown"
                          : "Missing"
                      }
                    />
                  )}

                  <span className="min-w-0 flex-1 text-sm font-medium text-[#34462E]">
                    {ingredient.ingredient_name}
                  </span>

                  <span className="text-right text-sm text-[#777D70]">
                    {ingredient.amount_text ?? "As needed"}
                  </span>
                </li>
              ))}
            </ul>

            {/* Pantry ingredients */}

            {pantryIngredients.length > 0 && (
              <div className="mt-6">
                <h3 className="text-sm font-semibold text-[#52633D]">
                  Pantry staples
                </h3>

                <ul className="mt-3 divide-y divide-[#E2E4DC]">
                  {pantryIngredients.map(
                    (ingredient) => (
                      <li
                        key={ingredient.id}
                        className="flex items-center gap-3 py-3"
                      >
                        {ingredient.available === true ? (
                          <CheckCircle2
                            size={17}
                            className="shrink-0 text-[#52633D]"
                            aria-label="Available"
                          />
                        ) : (
                          <Circle
                            size={17}
                            className="shrink-0 text-[#B4B7AC]"
                            aria-label="Check availability"
                          />
                        )}

                        <span className="flex-1 text-sm text-[#34462E]">
                          {ingredient.ingredient_name}
                        </span>

                        <span className="text-right text-sm text-[#777D70]">
                          {ingredient.amount_text ??
                            "To taste"}
                        </span>
                      </li>
                    )
                  )}
                </ul>

                <p className="mt-2 text-xs leading-relaxed text-[#777D70]">
                  Pantry staples are excluded from the
                  ingredient match percentage. Check that
                  you have them before cooking.
                </p>
              </div>
            )}

            {/* Missing ingredients */}

            {missingIngredients.length > 0 && (
              <div className="mt-6 rounded-xl bg-[#F3EDE0] p-4">
                <div className="flex items-center gap-2">
                  <ShoppingBasket
                    size={19}
                    className="text-[#9B7948]"
                  />

                  <h3 className="text-sm font-semibold text-[#806137]">
                    Missing ingredients
                  </h3>
                </div>

                <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-[#806137]">
                  {missingIngredients.map(
                    (ingredient, index) => (
                      <li key={`${ingredient}-${index}`}>
                        {ingredient}
                      </li>
                    )
                  )}
                </ul>

                <Link
                  href="/my-fridge"
                  className="mt-4 inline-block text-xs font-medium text-[#806137] underline"
                >
                  Update my fridge
                </Link>

                <AddMissingIngredientsButton
                  userId={user.id}
                  ingredients={details.ingredients.filter(
                    (ingredient) =>
                      !ingredient.is_pantry &&
                      ingredient.available === false
                  )}
                />
              </div>
            )}

            <p className="mt-4 text-xs leading-relaxed text-[#777D70]">
              Availability is based on your fridge
              inventory, not ingredient quantity or
              expiration date.
            </p>
          </section>

          {/* Nutrition */}

          <section className="border-t border-[#E2E4DC] pt-6">
            <h2 className="text-xl font-semibold text-[#2A3312]">
              Nutrition
            </h2>

            <p className="mt-2 text-sm text-[#777D70]">
              Per serving
            </p>

            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4">
              {nutrition.map((item) => {
                const Icon = item.icon;

                return (
                  <div
                    key={item.label}
                    className="flex flex-col items-center gap-2 rounded-xl border border-[#E2E4DC] bg-white px-2 py-4 text-center"
                  >
                    <Icon
                      size={20}
                      className="text-[#87936D]"
                    />

                    <span className="text-base font-semibold text-[#34462E]">
                      {item.value === null
                        ? "—"
                        : `${item.value} ${item.unit}`}
                    </span>

                    <span className="text-xs text-[#777D70]">
                      {item.label}
                    </span>
                  </div>
                );
              })}
            </div>

            <p className="mt-3 text-xs text-[#777D70]">
              {nutritionUnavailable
                ? "Nutrition information is not yet available for this recipe."
                : "Nutrition values are estimates and may vary depending on ingredients."}
            </p>
          </section>
        </div>

        {/* Right column */}

        <div className="min-w-0 space-y-8">
          {/* Instructions */}

          <section>
            <h2 className="text-xl font-semibold text-[#2A3312] sm:text-2xl">
              Instructions
            </h2>

            <p className="mt-2 text-sm text-[#777D70]">
              Follow these steps to prepare your meal.
            </p>

            {details.instructions.length > 0 ? (
              <ol className="mt-6 space-y-6">
                {details.instructions.map(
                  (instruction, index) => (
                    <li
                      key={index}
                      className="flex items-start gap-4"
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E7EBDD] text-sm font-semibold text-[#52633D]">
                        {index + 1}
                      </span>

                      <div className="min-w-0 pt-1">
                        <h3 className="text-sm font-medium text-[#34462E]">
                          Step {index + 1}
                        </h3>

                        <p className="mt-2 text-sm leading-relaxed text-[#666E60] sm:text-base">
                          {instruction}
                        </p>
                      </div>
                    </li>
                  )
                )}
              </ol>
            ) : (
              <p className="mt-5 text-sm text-[#777D70]">
                No instructions available.
              </p>
            )}
          </section>

          {/* Chef tip */}

          {details.chefTip && (
            <section className="rounded-xl bg-[#E7EBDD] p-5 sm:p-6">
              <div className="flex items-start gap-3">
                <Lightbulb
                  size={23}
                  className="shrink-0 text-[#52633D]"
                />

                <div>
                  <h3 className="font-semibold text-[#34462E]">
                    Chef&apos;s tip
                  </h3>

                  <p className="mt-2 text-sm leading-relaxed text-[#666E60]">
                    {details.chefTip}
                  </p>
                </div>
              </div>
            </section>
          )}
        </div>
      </div>

      <p className="mt-10 text-xs text-[#777D70]">
        Recipe images are for illustration.
      </p>
    </main>
  );
}
