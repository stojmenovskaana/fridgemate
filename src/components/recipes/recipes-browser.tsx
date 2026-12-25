
"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";

import {
  Search,
  Refrigerator,
  Bookmark,
  BookOpen,
  SlidersHorizontal,
  X,
} from "lucide-react";

import { createClient } from "@/lib/supabase/client";

import RecipeCard from "@/components/recipes/recipe-card";

import GenerateRecipeModal from "@/components/recipes/generate-recipe-modal";

import type { Recipe } from "@/lib/recipes/recommendations";

type RecipeTab = "all" | "fridge" | "saved";

type RecipesBrowserProps = {
  userId: string;
  recipes: Recipe[];
  initialSavedIds: string[];
  initialQuery: string;
  ingredientCount: number | null;
  savedRecipesError: boolean;
};

const tabs = [
  {
    id: "all" as const,
    label: "All recipes",
    icon: BookOpen,
  },
  {
    id: "fridge" as const,
    label: "From my fridge",
    icon: Refrigerator,
  },
  {
    id: "saved" as const,
    label: "Saved recipes",
    icon: Bookmark,
  },
];

const selectClass =
  "w-full cursor-pointer rounded-lg border border-[#DDD7C8] bg-white px-3 py-2.5 text-sm text-[#454B3E] outline-none focus:border-[#52633D]";

export default function RecipesBrowser({
  userId,
  recipes,
  initialSavedIds,
  initialQuery,
  ingredientCount,
  savedRecipesError,
}: RecipesBrowserProps) {
  const router = useRouter();

  const searchParams = useSearchParams();

  const tab = searchParams.get("tab");

  const activeTab: RecipeTab =
    tab === "saved"
      ? "saved"
      : tab === "fridge"
        ? "fridge"
        : "all";

  function changeTab(nextTab: RecipeTab) {
    const url = new URL(window.location.href);

    if (nextTab === "all") {
      url.searchParams.delete("tab");
    } else {
      url.searchParams.set("tab", nextTab);
    }

    window.history.replaceState(
      null,
      "",
      url.pathname + url.search + url.hash
    );
  }

  const [search, setSearch] =
    useState(initialQuery);

  const [sort, setSort] = useState("match");

  const [difficulty, setDifficulty] =
    useState("all");

  const [maxTime, setMaxTime] =
    useState("all");

  const [minimumMatch, setMinimumMatch] =
    useState("all");

  const [showFilters, setShowFilters] =
    useState(false);

  const [savedIds, setSavedIds] =
    useState<string[]>(initialSavedIds);

  const [savingId, setSavingId] =
    useState<string | null>(null);

  const [error, setError] = useState("");

  const savedSet = new Set(savedIds);

  const normalizedSearch =
    search.trim().toLowerCase();

  const activeFilterCount = [
    difficulty !== "all",
    maxTime !== "all",
    minimumMatch !== "all",
  ].filter(Boolean).length;

  // Search, tabs and filters

  const filteredRecipes = recipes.filter(
    (recipe) => {
      const matchesSearch =
        !normalizedSearch ||
        recipe.title
          .toLowerCase()
          .includes(normalizedSearch) ||
        (recipe.description ?? "")
          .toLowerCase()
          .includes(normalizedSearch) ||
        recipe.ingredients.some(
          (ingredient) =>
            ingredient
              .toLowerCase()
              .includes(normalizedSearch)
        );

      const matchesTab =
        activeTab === "all" ||
        (
          activeTab === "saved" &&
          savedSet.has(recipe.id)
        ) ||
        (
          activeTab === "fridge" &&
          recipe.matchPercentage !== null &&
          recipe.matchPercentage > 0
        );

      const matchesDifficulty =
        difficulty === "all" ||
        recipe.difficulty === difficulty;

      const matchesTime =
        maxTime === "all" ||
        recipe.cookingTime <= Number(maxTime);

      const matchesPercentage =
        minimumMatch === "all" ||
        (
          recipe.matchPercentage !== null &&
          recipe.matchPercentage >= Number(minimumMatch)
        );

      return (
        matchesSearch &&
        matchesTab &&
        matchesDifficulty &&
        matchesTime &&
        matchesPercentage
      );
    }
  );

  // Sort recipes

  const sortedRecipes = [...filteredRecipes].sort(
    (a, b) => {
      if (sort === "quickest") {
        return (
          a.cookingTime - b.cookingTime ||
          a.title.localeCompare(b.title)
        );
      }

      if (sort === "name") {
        return a.title.localeCompare(b.title);
      }

      return (
        (b.matchPercentage ?? -1) -
        (a.matchPercentage ?? -1) ||
        a.title.localeCompare(b.title)
      );
    }
  );

  const fridgeRecipeCount = recipes.filter(
    (recipe) =>
      recipe.matchPercentage !== null &&
      recipe.matchPercentage > 0
  ).length;

  // Save or remove a recipe

  async function toggleSavedRecipe(
    recipeId: string
  ) {
    if (savingId || savedRecipesError) return;

    setSavingId(recipeId);
    setError("");

    const isSaved = savedSet.has(recipeId);

    try {
      const supabase = createClient();

      if (isSaved) {
        const { error: deleteError } =
          await supabase
            .from("saved_recipes")
            .delete()
            .eq("user_id", userId)
            .eq("recipe_id", recipeId);

        if (deleteError) throw deleteError;

        setSavedIds((previous) =>
          previous.filter(
            (id) => id !== recipeId
          )
        );
      } else {
        const { error: insertError } =
          await supabase
            .from("saved_recipes")
            .insert({
              user_id: userId,
              recipe_id: recipeId,
            });

        if (
          insertError &&
          insertError.code !== "23505"
        ) {
          throw insertError;
        }

        setSavedIds((previous) =>
          previous.includes(recipeId)
            ? previous
            : [...previous, recipeId]
        );
      }

      router.refresh();
    } catch (err) {
      console.error(err);

      setError(
        "Unable to update saved recipes. Please try again."
      );
    } finally {
      setSavingId(null);
    }
  }

  // Reset search and filters

  function clearFilters() {
    setSearch("");
    setDifficulty("all");
    setMaxTime("all");
    setMinimumMatch("all");
    setSort("match");
  }

  const sectionTitle =
    activeTab === "fridge"
      ? "Best matches"
      : activeTab === "saved"
        ? "Your saved recipes"
        : "Explore recipes";

  const hasFilters =
    activeFilterCount > 0 ||
    normalizedSearch.length > 0;

  return (
    <div>
      {/* Page heading */}

      <div className="mb-7">
        <h1 className="text-3xl font-semibold tracking-tight text-[#2A3312] sm:text-4xl">
          Recipes
        </h1>

        <p className="mt-3 text-sm text-[#777D70] sm:text-base">
          Find something delicious to cook with
          what you have.
        </p>
      </div>

      {/* AI recipe generator */}

      <GenerateRecipeModal
        ingredientCount={ingredientCount}
      />

      {/* Search and filters */}

      <section className="mt-8">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="flex min-w-0 flex-1 items-center gap-3 rounded-xl border border-[#DDD7C8] bg-white px-4 py-3">
            <Search
              size={20}
              className="shrink-0 text-[#777D70]"
            />

            <input
              type="text"
              value={search}
              aria-label="Search recipes"
              placeholder="Search recipes or ingredients..."
              onChange={(event) =>
                setSearch(event.target.value)
              }
              className="min-w-0 flex-1 bg-transparent text-sm outline-none"
            />

            {search && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearch("")}
                className="cursor-pointer text-[#777D70] hover:text-[#34462E]"
              >
                <X size={18} />
              </button>
            )}
          </div>

          <button
            type="button"
            aria-expanded={showFilters}
            onClick={() =>
              setShowFilters(
                (previous) => !previous
              )
            }
            className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl border px-5 py-3 text-sm font-medium transition-colors ${
              showFilters || activeFilterCount > 0
                ? "border-[#87936D] bg-[#E7EBDD] text-[#34462E]"
                : "border-[#DDD7C8] bg-white text-[#52633D] hover:bg-[#E7EBDD]"
            }`}
          >
            <SlidersHorizontal size={18} />

            Filters

            {activeFilterCount > 0 && (
              <span className="rounded-full bg-[#52633D] px-2 py-0.5 text-xs text-white">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>

        {/* Expandable filter panel */}

        {showFilters && (
          <div className="mt-3 rounded-xl border border-[#E2E4DC] bg-white p-4 sm:p-5">
            <div className="grid gap-4 sm:grid-cols-3">
              <label className="text-xs font-medium text-[#777D70]">
                Difficulty

                <select
                  value={difficulty}
                  onChange={(event) =>
                    setDifficulty(
                      event.target.value
                    )
                  }
                  className={`${selectClass} mt-2`}
                >
                  <option value="all">
                    Any difficulty
                  </option>

                  <option value="Easy">Easy</option>
                  <option value="Medium">Medium</option>
                  <option value="Hard">Hard</option>
                </select>
              </label>

              <label className="text-xs font-medium text-[#777D70]">
                Maximum time

                <select
                  value={maxTime}
                  onChange={(event) =>
                    setMaxTime(event.target.value)
                  }
                  className={`${selectClass} mt-2`}
                >
                  <option value="all">Any time</option>
                  <option value="15">15 minutes</option>
                  <option value="30">30 minutes</option>
                  <option value="45">45 minutes</option>
                  <option value="60">60 minutes</option>
                </select>
              </label>

              <label className="text-xs font-medium text-[#777D70]">
                Ingredient match

                <select
                  value={minimumMatch}
                  onChange={(event) =>
                    setMinimumMatch(
                      event.target.value
                    )
                  }
                  className={`${selectClass} mt-2`}
                >
                  <option value="all">Any match</option>
                  <option value="25">25% or more</option>
                  <option value="50">50% or more</option>
                  <option value="75">75% or more</option>
                  <option value="100">100% match</option>
                </select>
              </label>
            </div>

            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={clearFilters}
                className="cursor-pointer text-sm font-medium text-[#52633D] underline"
              >
                Reset filters
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Recipe tabs */}

      <div className="mt-6 flex flex-wrap gap-2">
        {tabs.map((tab) => {
          const Icon = tab.icon;

          const count =
            tab.id === "all"
              ? recipes.length
              : tab.id === "fridge"
                ? fridgeRecipeCount
                : savedIds.length;

          const countUnavailable =
            (
              tab.id === "fridge" &&
              ingredientCount === null
            ) ||
            (
              tab.id === "saved" &&
              savedRecipesError
            );

          return (
            <button
              key={tab.id}
              type="button"
              aria-pressed={activeTab === tab.id}
              onClick={() =>
                changeTab(tab.id)
              }
              className={`flex cursor-pointer items-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium transition-colors ${
                activeTab === tab.id
                  ? "bg-[#52633D] text-white"
                  : "bg-[#E7EBDD] text-[#52633D] hover:bg-[#DDE5D5]"
              }`}
            >
              <Icon size={16} />

              {tab.label}

              {!countUnavailable && (
                <span className="text-xs opacity-70">
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Error messages */}

      {error && (
        <p
          role="alert"
          className="mt-5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          {error}
        </p>
      )}

      {savedRecipesError && (
        <p
          role="alert"
          className="mt-5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          Unable to load saved recipes.
          Please refresh the page.
        </p>
      )}

      {ingredientCount === null && (
        <p
          role="alert"
          className="mt-5 rounded-lg border border-[#DDD7C8] bg-white p-3 text-sm text-[#777D70]"
        >
          Ingredient matching is currently unavailable.
          Please refresh the page.
        </p>
      )}

      {/* Recipes section */}

      <section className="mt-7 border-t border-[#E2E4DC] pt-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-[#2A3312] sm:text-2xl">
              {sectionTitle}
            </h2>

            <p className="mt-1 text-sm text-[#777D70]">
              {sortedRecipes.length} recipes
            </p>
          </div>

          <div className="flex items-center gap-2">
            <label
              htmlFor="recipe-sort"
              className="whitespace-nowrap text-xs text-[#777D70]"
            >
              Sort by
            </label>

            <select
              id="recipe-sort"
              value={sort}
              onChange={(event) =>
                setSort(event.target.value)
              }
              className={selectClass}
            >
              <option value="match">
                Best match
              </option>

              <option value="quickest">
                Quickest
              </option>

              <option value="name">
                Name A-Z
              </option>
            </select>
          </div>
        </div>

        {/* Recipe grid */}

        {sortedRecipes.length > 0 ? (
          <div className="mt-6 grid grid-cols-1 gap-x-6 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
            {sortedRecipes.map((recipe) => (
              <RecipeCard
                key={recipe.id}
                recipe={recipe}
                saved={savedSet.has(recipe.id)}
                saving={savingId === recipe.id}
                saveDisabled={
                  savedRecipesError ||
                  savingId !== null
                }
                onToggleSave={toggleSavedRecipe}
              />
            ))}
          </div>
        ) : (
          <div className="mt-6 flex flex-col items-center rounded-2xl border border-[#E2E4DC] bg-white px-6 py-14 text-center">
            {activeTab === "saved" ? (
              <Bookmark
                size={42}
                strokeWidth={1.3}
                className="text-[#87936D]"
              />
            ) : activeTab === "fridge" ? (
              <Refrigerator
                size={42}
                strokeWidth={1.3}
                className="text-[#87936D]"
              />
            ) : (
              <BookOpen
                size={42}
                strokeWidth={1.3}
                className="text-[#87936D]"
              />
            )}

            <h3 className="mt-4 font-medium text-[#34462E]">
              {activeTab === "saved" &&
              savedRecipesError
                ? "Saved recipes unavailable"
                : activeTab === "fridge" &&
                    ingredientCount === null
                  ? "Ingredient matching unavailable"
                  : hasFilters
                    ? "No matching recipes"
                    : activeTab === "saved"
                      ? "No saved recipes yet"
                      : activeTab === "fridge"
                        ? "No matching fridge recipes"
                        : "No recipes available"}
            </h3>

            <p className="mt-2 max-w-sm text-sm text-[#777D70]">
              {activeTab === "saved" &&
              savedRecipesError
                ? "Please refresh the page and try again."
                : activeTab === "fridge" &&
                    ingredientCount === null
                  ? "We could not load your fridge ingredients."
                  : hasFilters
                    ? "Try a different search or adjust your filters."
                    : activeTab === "saved"
                      ? "Save your favorite recipes and find them here whenever you need inspiration."
                      : activeTab === "fridge"
                        ? "Add more ingredients to your fridge to discover matching recipes."
                        : "New recipes will appear here when available."}
            </p>

            {hasFilters ? (
              <button
                type="button"
                onClick={clearFilters}
                className="mt-5 cursor-pointer rounded-xl bg-[#E7EBDD] px-5 py-3 text-sm font-medium text-[#52633D]"
              >
                Clear filters
              </button>
            ) : activeTab === "saved" &&
                !savedRecipesError ? (
              <button
                type="button"
                onClick={() => changeTab("all")}
                className="mt-5 cursor-pointer rounded-xl bg-[#52633D] px-5 py-3 text-sm font-medium text-white"
              >
                Explore recipes
              </button>
            ) : activeTab === "fridge" ? (
              <Link
                href="/my-fridge"
                className="mt-5 rounded-xl bg-[#52633D] px-5 py-3 text-sm font-medium text-white"
              >
                Go to my fridge
              </Link>
            ) : null}
          </div>
        )}

        {/* Image and matching information */}

        {sortedRecipes.length > 0 && (
          <p className="mt-8 text-xs leading-relaxed text-[#777D70]">
            Ingredient match is based on ingredient
            availability, excluding basic pantry staples
            where specified. Recipe images are for
            illustration.
          </p>
        )}
      </section>
    </div>
  );
}
