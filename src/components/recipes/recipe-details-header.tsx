
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";

import {
  Clock,
  ChefHat,
  Users,
  Bookmark,
  Sparkles,
  LoaderCircle,
} from "lucide-react";

import { createClient } from "@/lib/supabase/client";
import type { Recipe } from "@/lib/recipes/recommendations";

type RecipeDetailsHeaderProps = {
  recipe: Recipe;
  userId: string;
  servings: number;
  prepTime: number;
  cookTime: number;
  initialSaved: boolean;
  savedError: boolean;
};

export default function RecipeDetailsHeader({
  recipe,
  userId,
  servings,
  prepTime,
  cookTime,
  initialSaved,
  savedError,
}: RecipeDetailsHeaderProps) {
  const router = useRouter();

  const [saved, setSaved] = useState(initialSaved);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [imageFailed, setImageFailed] = useState(false);

  const showImage =
    recipe.image.startsWith("/") &&
    !recipe.image.startsWith("//") &&
    !imageFailed;

  async function toggleSavedRecipe() {
    if (saving || savedError) return;

    setSaving(true);
    setError("");

    try {
      const supabase = createClient();

      if (saved) {
        const { error: deleteError } =
          await supabase
            .from("saved_recipes")
            .delete()
            .eq("user_id", userId)
            .eq("recipe_id", recipe.id);

        if (deleteError) throw deleteError;

        setSaved(false);
      } else {
        const { error: insertError } =
          await supabase
            .from("saved_recipes")
            .insert({
              user_id: userId,
              recipe_id: recipe.id,
            });

        if (
          insertError &&
          insertError.code !== "23505"
        ) {
          throw insertError;
        }

        setSaved(true);
      }

      router.refresh();
    } catch (err) {
      console.error(err);
      setError(
        "Unable to update saved recipes. Please try again."
      );
    } finally {
      setSaving(false);
    }
  }

  const information = [
    {
      icon: Clock,
      value: `${recipe.cookingTime} min`,
      label: "Total time",
    },
    {
      icon: ChefHat,
      value: recipe.difficulty,
      label: "Difficulty",
    },
    {
      icon: Users,
      value: servings,
      label: "Servings",
    },
  ];

  return (
    <section className="grid items-center gap-7 lg:grid-cols-2 lg:gap-10">
      {/* Image */}

      <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-[#E7EBDD]">
        {showImage ? (
          <Image
            src={recipe.image}
            alt={recipe.title}
            fill
            sizes="(max-width: 1024px) 100vw, 50vw"
            className="object-cover"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <div className="flex h-full items-center justify-center">
            <ChefHat
              size={65}
              strokeWidth={1.3}
              className="text-[#87936D]"
            />
          </div>
        )}
      </div>

      {/* Recipe information */}

      <div>
        {recipe.source === "ai" && (
          <span className="mb-3 inline-flex items-center gap-2 rounded-full bg-[#E7EBDD] px-3 py-1.5 text-xs font-medium text-[#52633D]">
            <Sparkles size={14} />
            AI recipe
          </span>
        )}

        <h1 className="text-3xl font-semibold leading-tight tracking-tight text-[#2A3312] sm:text-4xl">
          {recipe.title}
        </h1>

        {recipe.description && (
          <p className="mt-4 text-sm leading-relaxed text-[#777D70] sm:text-base">
            {recipe.description}
          </p>
        )}

        <div className="mt-7 grid grid-cols-3 gap-2 sm:gap-3">
          {information.map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.label}
                className="flex flex-col items-center gap-2 rounded-xl bg-[#E7EBDD] px-2 py-4 text-center"
              >
                <Icon
                  size={21}
                  className="text-[#52633D]"
                />

                <span className="text-sm font-semibold text-[#34462E] sm:text-base">
                  {item.value}
                </span>

                <span className="text-xs text-[#777D70]">
                  {item.label}
                </span>
              </div>
            );
          })}
        </div>

        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-[#777D70] sm:text-sm">
          <span>Prep: {prepTime} min</span>
          <span>Cook: {cookTime} min</span>
        </div>

        {/* Save button */}

        <button
          type="button"
          disabled={saving || savedError}
          aria-pressed={saved}
          onClick={toggleSavedRecipe}
          className={`mt-7 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border px-5 py-3.5 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto ${
            saved
              ? "border-[#52633D] bg-[#E7EBDD] text-[#52633D]"
              : "border-[#52633D] bg-[#52633D] text-white hover:bg-[#34462E]"
          }`}
        >
          {saving ? (
            <LoaderCircle
              size={18}
              className="animate-spin"
            />
          ) : (
            <Bookmark
              size={18}
              fill={saved ? "currentColor" : "none"}
            />
          )}

          {saved ? "Saved recipe" : "Save recipe"}
        </button>

        {(error || savedError) && (
          <p
            role="alert"
            className="mt-3 text-sm text-red-700"
          >
            {error ||
              "Unable to load saved status. Please refresh."}
          </p>
        )}
      </div>
    </section>
  );
}
