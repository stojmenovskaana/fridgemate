
"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";

import {
  Clock,
  ChefHat,
  Sparkles,
  Bookmark,
  LoaderCircle,
} from "lucide-react";

import type { Recipe } from "@/lib/recipes/recommendations";

type RecipeCardProps = {
  recipe: Recipe;
  saved?: boolean;
  saving?: boolean;
  saveDisabled?: boolean;
  onToggleSave?: (recipeId: string) => void;
};

export function RecipeCard({
  recipe,
  saved = false,
  saving = false,
  saveDisabled = false,
  onToggleSave,
}: RecipeCardProps) {
  const [failedImage, setFailedImage] =
    useState<string | null>(null);

  const showImage =
    recipe.image.startsWith("/") &&
    !recipe.image.startsWith("//") &&
    failedImage !== recipe.image;

  const match = recipe.matchPercentage;

  const matchColor =
    match === 100
      ? "#34462E"
      : match !== null && match >= 50
        ? "#52633D"
        : "#87936D";

  return (
    <article className="relative min-w-0">
      <Link
        href={`/recipes/${recipe.id}`}
        className="group block"
      >
        {/* Image */}

        <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-[#E7EBDD]">
          {showImage ? (
            <Image
              src={recipe.image}
              alt={recipe.title}
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
              className="object-cover transition-transform duration-300 group-hover:scale-105"
              onError={() =>
                setFailedImage(recipe.image)
              }
            />
          ) : (
            <div className="flex h-full items-center justify-center text-[#87936D]">
              <ChefHat size={48} strokeWidth={1.3} />
            </div>
          )}

          {recipe.source === "ai" && (
            <span className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-xs font-medium text-[#52633D]">
              <Sparkles size={13} />
              AI recipe
            </span>
          )}
        </div>

        {/* Title */}

        <h3 className="mt-3 text-base font-semibold leading-snug text-[#2A3312] transition-colors group-hover:text-[#52633D] sm:text-lg">
          {recipe.title}
        </h3>

        {/* Information */}

        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-[#777D70] sm:text-sm">
          <Clock size={15} />
          <span>{recipe.cookingTime} min</span>
          <span aria-hidden="true">·</span>
          <span>{recipe.difficulty}</span>
        </div>

        {/* Ingredient match */}

        {match !== null && (
          <div className="mt-3">
            <div className="flex flex-wrap items-center justify-between gap-1">
              <span
                className="text-xs font-medium"
                style={{ color: matchColor }}
              >
                {match}% ingredient match
              </span>

              <span className="text-xs text-[#777D70]">
                {recipe.matchedIngredients.length}/
                {recipe.ingredients.length}
              </span>
            </div>

            <div
              role="progressbar"
              aria-label="Ingredient match"
              aria-valuenow={match}
              aria-valuemin={0}
              aria-valuemax={100}
              className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#E7EBDD]"
            >
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${match}%`,
                  backgroundColor: matchColor,
                }}
              />
            </div>
          </div>
        )}
      </Link>

      {/* Bookmark button */}

      {onToggleSave && (
        <button
          type="button"
          disabled={saving || saveDisabled}
          aria-pressed={saved}
          aria-label={
            saved
              ? `Remove ${recipe.title} from saved recipes`
              : `Save ${recipe.title}`
          }
          title={
            saved
              ? "Remove from saved recipes"
              : "Save recipe"
          }
          onClick={() => onToggleSave(recipe.id)}
          className="absolute right-3 top-3 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-white/95 text-[#52633D] shadow-sm transition-colors hover:bg-[#E7EBDD] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving ? (
            <LoaderCircle
              size={19}
              className="animate-spin"
            />
          ) : (
            <Bookmark
              size={20}
              strokeWidth={1.8}
              fill={saved ? "currentColor" : "none"}
            />
          )}
        </button>
      )}
    </article>
  );
}

export default RecipeCard;
