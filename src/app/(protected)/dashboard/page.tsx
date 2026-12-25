
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

import HeroSection from "@/components/dashboard/hero-section";
import RecommendedRecipes from "@/components/dashboard/recommended-recipes";
import DailyOverview from "@/components/dashboard/daily-overview";

import { getRecipeMatches } from "@/lib/recipes/recommendations";

export default async function DashboardPage() {
  const supabase = await createClient();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    redirect("/login");
  }

  const fullName =
    user.user_metadata?.full_name;

  const firstName =
    typeof fullName === "string" &&
    fullName.trim()
      ? fullName.trim().split(/\s+/)[0]
      : "Chef";

  // Load recommendations and saved recipes count

  const [recipeOverview, savedRecipesResult] =
    await Promise.all([
      getRecipeMatches(supabase, user.id, true),

      supabase
        .from("saved_recipes")
        .select("recipe_id", {
          count: "exact",
          head: true,
        })
        .eq("user_id", user.id),
    ]);

  const recommendedRecipes =
    recipeOverview.recommendedRecipes;

  if (savedRecipesResult.error) {
    console.error(
      "Unable to load saved recipes count:",
      savedRecipesResult.error.message
    );
  }

  return (
    <main className="mx-auto w-full max-w-[1280px] px-4 py-7 sm:px-6 sm:py-9 lg:px-10">
      <HeroSection
        firstName={firstName}
      />

      {recipeOverview.recipeError || recipeOverview.recommendationError ? (
        <section className="mt-9">
          <h2 className="text-xl font-semibold text-[#2A3312]">
            Recommended for you
          </h2>

          <p
            role="alert"
            className="mt-4 rounded-xl border border-[#E2E4DC] bg-white p-4 text-sm text-[#777D70]"
          >
            Unable to load recipes.
            Please refresh and try again.
          </p>
        </section>
      ) : (
        <RecommendedRecipes
          recipes={recommendedRecipes}
        />
      )}

      <DailyOverview
        ingredientCount={
          recipeOverview.ingredientCount
        }
        savedRecipeCount={
          savedRecipesResult.error
            ? null
            : savedRecipesResult.count
        }
        userId={user.id}
      />
    </main>
  );
}
