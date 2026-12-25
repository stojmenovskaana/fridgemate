
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import RecipeCard from "@/components/recipes/recipe-card";

import type { Recipe } from "@/lib/recipes/recommendations";

type RecommendedRecipesProps = {
  recipes: Recipe[];
};

export default function RecommendedRecipes({
  recipes,
}: RecommendedRecipesProps) {
  return (
    <section
      className="mt-9 sm:mt-10"
      aria-labelledby="recommended-heading"
    >
      <div
        className="mb-5 flex items-center
        justify-between gap-4"
      >
        <h2
          id="recommended-heading"
          className="text-xl font-semibold
          tracking-tight text-[#2A3312]
          sm:text-2xl"
        >
          Recommended for you
        </h2>

        <Link
          href="/recipes"
          className="flex shrink-0 items-center
          gap-2 text-sm font-medium
          text-[#52633D]
          underline-offset-4 hover:underline"
        >
          View all
          <ArrowRight size={16} />
        </Link>
      </div>

      {recipes.length > 0 ? (
        <>
          <div
            className="grid grid-cols-1
            gap-x-5 gap-y-7 sm:grid-cols-3"
          >
            {recipes.map((recipe) => (
              <RecipeCard
                key={recipe.id}
                recipe={recipe}
              />
            ))}
          </div>

          <p className="mt-4 text-xs text-[#777D70]">
            AI-generated images for illustration.
          </p>
        </>
      ) : (
        <div
          className="rounded-xl border
          border-[#E2E4DC] p-6"
        >
          <p className="text-sm text-[#777D70]">
            No recipes match your current food preferences.
          </p>
        </div>
      )}
    </section>
  );
}
