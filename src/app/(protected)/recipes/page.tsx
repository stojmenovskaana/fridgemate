
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";
import { getRecipeMatches } from "@/lib/recipes/recommendations";

import RecipesBrowser from "@/components/recipes/recipes-browser";

type RecipesPageProps = {
  searchParams: Promise<{
    q?: string | string[];
    tab?: string | string[];
  }>;
};

export default async function RecipesPage({
  searchParams,
}: RecipesPageProps) {
  const supabase = await createClient();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    redirect("/login");
  }

  const params = await searchParams;

  const query =
    typeof params.q === "string"
      ? params.q
      : "";

  const [recipeOverview, savedResult] =
    await Promise.all([
      getRecipeMatches(supabase, user.id),

      supabase
        .from("saved_recipes")
        .select("recipe_id")
        .eq("user_id", user.id),
    ]);

  if (savedResult.error) {
    console.error(
      "Unable to load saved recipes:",
      savedResult.error.message
    );
  }

  const savedIds = (savedResult.data ?? []).map(
    (item) => item.recipe_id
  );

  return (
    <main className="mx-auto w-full max-w-[1280px] px-4 py-7 sm:px-6 sm:py-9 lg:px-10">
      {recipeOverview.recipeError ? (
        <section>
          <h1 className="text-3xl font-semibold text-[#2A3312]">
            Recipes
          </h1>

          <p
            role="alert"
            className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            Unable to load recipes. Please refresh and
            try again.
          </p>
        </section>
      ) : (
        <RecipesBrowser
          key={`${user.id}:${query}`}
          userId={user.id}
          recipes={recipeOverview.recipes}
          initialSavedIds={savedIds}
          initialQuery={query}
          ingredientCount={
            recipeOverview.ingredientCount
          }
          savedRecipesError={!!savedResult.error}
        />
      )}
    </main>
  );
}
