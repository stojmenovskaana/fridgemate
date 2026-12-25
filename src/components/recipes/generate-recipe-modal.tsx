
"use client";

import { useRef, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";

import {
  Sparkles,
  Refrigerator,
  X,
  LoaderCircle,
} from "lucide-react";

type GenerateRecipeModalProps = {
  ingredientCount: number | null;
};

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

const inputClass =
  "mt-2 w-full rounded-xl border border-[#DDD7C8] bg-white px-3 py-3 text-sm text-[#34462E] outline-none focus:border-[#52633D] focus:ring-1 focus:ring-[#52633D]";

const invalidInputClass =
  "mt-2 w-full rounded-xl border border-red-400 bg-white px-3 py-3 text-sm text-[#34462E] outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500";

const labelClass =
  "block text-sm font-medium text-[#34462E]";

// Validate optional numeric fields

function validateNumber(
  value: string,
  min: number,
  max: number
): string {
  if (!value.trim()) return "";

  if (
    !/^\d+$/.test(value.trim()) ||
    !Number.isInteger(Number(value)) ||
    Number(value) < min ||
    Number(value) > max
  ) {
    return `Enter a whole number between ${min} and ${max}.`;
  }

  return "";
}

export default function GenerateRecipeModal({
  ingredientCount,
}: GenerateRecipeModalProps) {
  const dialogRef =
    useRef<HTMLDialogElement>(null);

  const requestInProgress = useRef(false);

  const [mealType, setMealType] =
    useState("Any");

  const [servings, setServings] =
    useState("2");

  const [maxTime, setMaxTime] =
    useState("");

  const [dietaryPreference, setDietaryPreference] =
    useState("No preference");

  const [maxCalories, setMaxCalories] =
    useState("");

  const [minProtein, setMinProtein] =
    useState("");

  const [avoidIngredients, setAvoidIngredients] =
    useState("");

  const [onlyFridge, setOnlyFridge] =
    useState(false);

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState("");

  // Real-time validation

  const caloriesError = validateNumber(
    maxCalories,
    1,
    3000
  );

  const proteinError = validateNumber(
    minProtein,
    0,
    300
  );

  const hasValidationErrors =
    Boolean(caloriesError || proteinError);

  const canGenerate =
    ingredientCount !== null &&
    ingredientCount > 0;

  function openModal() {
    if (!canGenerate || requestInProgress.current) {
      return;
    }

    setError("");

    const dialog = dialogRef.current;

    if (dialog && !dialog.open) {
      dialog.showModal();
      dialog.scrollTop = 0;
    }
  }

  function closeModal() {
    if (requestInProgress.current) return;

    setError("");
    dialogRef.current?.close();
  }

  async function handleGenerate(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (
      requestInProgress.current ||
      !canGenerate ||
      hasValidationErrors
    ) {
      return;
    }

    setError("");

    const preferences = {
      mealType,

      servings: Number(servings),

      maxTime:
        maxTime === ""
          ? null
          : Number(maxTime),

      dietaryPreference,

      maxCalories:
        maxCalories.trim() === ""
          ? null
          : Number(maxCalories),

      minProtein:
        minProtein.trim() === ""
          ? null
          : Number(minProtein),

      avoidIngredients:
        avoidIngredients.trim(),

      onlyFridge,
    };

    requestInProgress.current = true;
    setLoading(true);

    try {
      const response = await fetch(
        "/api/generate-recipe",
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
          },

          body: JSON.stringify(preferences),
        }
      );

      const result = await response
        .json()
        .catch(() => null);

      if (!response.ok) {
        throw new Error(
          typeof result?.error === "string"
            ? result.error
            : "Unable to generate a recipe. Please try again."
        );
      }

      const recipeId = result?.recipeId;

      const validRecipeId =
        typeof recipeId === "string" &&
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
          recipeId
        );

      if (
        result?.success !== true ||
        !validRecipeId
      ) {
        throw new Error(
          "Invalid recipe generation response."
        );
      }

      window.location.assign(
        `/recipes/${recipeId}`
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );

      requestInProgress.current = false;
      setLoading(false);
    }
  }

  return (
    <>
      {/* AI generator banner */}

      <section className="rounded-2xl bg-[#34462E] p-6 text-white sm:p-8">
        <div className="flex items-center gap-3">
          <Sparkles
            size={24}
            className="shrink-0 text-[#DDE5D5]"
          />

          <h2 className="text-xl font-semibold sm:text-2xl">
            Turn ingredients into inspiration.
          </h2>
        </div>

        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#DDE5D5]">
          Let AI create a personalized recipe based
          on your fridge and personal preferences.
        </p>

        <div className="mt-5 flex flex-wrap items-center gap-4">
          <button
            type="button"
            disabled={!canGenerate}
            onClick={openModal}
            className="flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-medium text-[#34462E] transition-colors hover:bg-[#E7EBDD] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Sparkles size={18} />
            Generate a recipe
          </button>

          <Link
            href="/my-fridge"
            className="inline-flex items-center gap-2 text-xs text-[#DDE5D5] hover:underline"
          >
            <Refrigerator size={16} />

            {ingredientCount === null
              ? "Fridge unavailable"
              : `${ingredientCount} ingredients in your fridge`}
          </Link>
        </div>

        {ingredientCount === 0 && (
          <p className="mt-4 text-xs text-[#DDE5D5]">
            Add ingredients to your fridge to
            generate your first recipe.
          </p>
        )}
      </section>

      {/* Generate recipe dialog */}

      <dialog
        ref={dialogRef}
        aria-labelledby="generate-recipe-title"
        onCancel={(event) => {
          if (requestInProgress.current) {
            event.preventDefault();
          }
        }}
        className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-[560px] overflow-y-auto rounded-2xl border border-[#E2E4DC] bg-[#FAFAF7] p-0 shadow-xl backdrop:bg-black/40"
      >
        <div className="p-5 sm:p-7">

          {/* Modal heading */}

          <div className="flex items-start gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#E7EBDD] text-[#52633D]">
              <Sparkles size={24} />
            </div>

            <div className="min-w-0 flex-1">
              <h2
                id="generate-recipe-title"
                className="text-xl font-semibold text-[#34462E] sm:text-2xl"
              >
                Create your recipe
              </h2>

              <p className="mt-1 text-sm text-[#777D70]">
                Personalize your next meal.
              </p>
            </div>

            <button
              type="button"
              onClick={closeModal}
              disabled={loading}
              aria-label="Close recipe generator"
              className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#777D70] hover:bg-[#E7EBDD] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <X size={21} />
            </button>
          </div>

          {/* Fridge summary */}

          <div className="mt-6 rounded-xl bg-[#E7EBDD] p-4">
            <div className="flex items-center gap-3">
              <Refrigerator
                size={23}
                className="shrink-0 text-[#52633D]"
              />

              <div>
                <p className="text-sm font-medium text-[#34462E]">
                  Using your fridge ingredients
                </p>

                <p className="mt-1 text-xs text-[#777D70]">
                  {ingredientCount ?? 0} ingredients
                  available
                </p>
              </div>
            </div>
          </div>

          {/* Preferences form */}

          <form
            onSubmit={handleGenerate}
            onChange={() => setError("")}
            noValidate
            className="mt-6"
          >
            <fieldset
              disabled={loading}
              className="min-w-0 space-y-5 disabled:opacity-60"
            >

              {/* Meal type */}

              <div>
                <p className={labelClass}>
                  Meal type
                </p>

                <div className="mt-3 flex flex-wrap gap-2">
                  {mealTypes.map((meal) => (
                    <button
                      key={meal}
                      type="button"
                      aria-pressed={mealType === meal}
                      onClick={() => {
                        setMealType(meal);
                        setError("");
                      }}
                      className={`cursor-pointer rounded-full px-3.5 py-2 text-xs font-medium transition-colors ${
                        mealType === meal
                          ? "bg-[#52633D] text-white"
                          : "bg-[#E7EBDD] text-[#52633D] hover:bg-[#DDE5D5]"
                      }`}
                    >
                      {meal}
                    </button>
                  ))}
                </div>
              </div>

              {/* Servings and time */}

              <div className="grid grid-cols-2 gap-4">
                <label className={labelClass}>
                  Servings

                  <select
                    value={servings}
                    onChange={(event) =>
                      setServings(event.target.value)
                    }
                    className={inputClass}
                  >
                    {[1, 2, 3, 4, 5, 6].map(
                      (value) => (
                        <option
                          key={value}
                          value={value}
                        >
                          {value}{" "}
                          {value === 1
                            ? "serving"
                            : "servings"}
                        </option>
                      )
                    )}
                  </select>
                </label>

                <label className={labelClass}>
                  Maximum time

                  <select
                    value={maxTime}
                    onChange={(event) =>
                      setMaxTime(event.target.value)
                    }
                    className={inputClass}
                  >
                    <option value="">
                      Any time
                    </option>

                    <option value="15">
                      15 minutes
                    </option>

                    <option value="30">
                      30 minutes
                    </option>

                    <option value="45">
                      45 minutes
                    </option>

                    <option value="60">
                      60 minutes
                    </option>
                  </select>
                </label>
              </div>

              {/* Dietary preference */}

              <label className={labelClass}>
                Dietary preference

                <select
                  value={dietaryPreference}
                  onChange={(event) =>
                    setDietaryPreference(
                      event.target.value
                    )
                  }
                  className={inputClass}
                >
                  {dietaryPreferences.map(
                    (preference) => (
                      <option
                        key={preference}
                        value={preference}
                      >
                        {preference}
                      </option>
                    )
                  )}
                </select>
              </label>

              {/* Nutrition preferences */}

              <div className="grid grid-cols-2 items-start gap-4">

                {/* Maximum calories */}

                <div>
                  <label
                    htmlFor="max-calories"
                    className={labelClass}
                  >
                    Max. calories (kcal)
                  </label>

                  <input
                    id="max-calories"
                    type="text"
                    inputMode="numeric"
                    value={maxCalories}
                    placeholder="Optional"
                    aria-invalid={Boolean(caloriesError)}
                    aria-describedby={
                      caloriesError
                        ? "max-calories-error"
                        : undefined
                    }
                    onChange={(event) =>
                      setMaxCalories(
                        event.target.value
                      )
                    }
                    className={
                      caloriesError
                        ? invalidInputClass
                        : inputClass
                    }
                  />

                  {caloriesError && (
                    <p
                      id="max-calories-error"
                      aria-live="polite"
                      className="mt-2 text-xs leading-relaxed text-red-600"
                    >
                      {caloriesError}
                    </p>
                  )}
                </div>

                {/* Minimum protein */}

                <div>
                  <label
                    htmlFor="min-protein"
                    className={labelClass}
                  >
                    Min. protein (g)
                  </label>

                  <input
                    id="min-protein"
                    type="text"
                    inputMode="numeric"
                    value={minProtein}
                    placeholder="Optional"
                    aria-invalid={Boolean(proteinError)}
                    aria-describedby={
                      proteinError
                        ? "min-protein-error"
                        : undefined
                    }
                    onChange={(event) =>
                      setMinProtein(
                        event.target.value
                      )
                    }
                    className={
                      proteinError
                        ? invalidInputClass
                        : inputClass
                    }
                  />

                  {proteinError && (
                    <p
                      id="min-protein-error"
                      aria-live="polite"
                      className="mt-2 text-xs leading-relaxed text-red-600"
                    >
                      {proteinError}
                    </p>
                  )}
                </div>
              </div>

              <p className="-mt-2 text-xs text-[#777D70]">
                Nutrition preferences are per serving.
              </p>

              {/* Ingredients to avoid */}

              <label className={labelClass}>
                Ingredients to avoid

                <input
                  type="text"
                  value={avoidIngredients}
                  maxLength={500}
                  placeholder="e.g. Mushrooms, peanuts"
                  onChange={(event) =>
                    setAvoidIngredients(
                      event.target.value
                    )
                  }
                  className={inputClass}
                />
              </label>

              <p className="-mt-2 text-xs leading-relaxed text-[#777D70]">
                Separate ingredients with commas.
                AI cannot guarantee allergen-free recipes.
              </p>

              {/* Only fridge ingredients */}

              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-[#E2E4DC] bg-white p-4">
                <input
                  type="checkbox"
                  checked={onlyFridge}
                  onChange={(event) =>
                    setOnlyFridge(
                      event.target.checked
                    )
                  }
                  className="mt-0.5 h-4 w-4 shrink-0 accent-[#52633D]"
                />

                <div>
                  <span className="text-sm font-medium text-[#34462E]">
                    Use only ingredients I already have
                  </span>

                  <p className="mt-1 text-xs leading-relaxed text-[#777D70]">
                    Do not add ingredients that are
                    missing from my fridge.
                  </p>
                </div>
              </label>
            </fieldset>

            {/* API error message */}

            {error && (
              <p
                role="alert"
                className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
              >
                {error}
              </p>
            )}

            {/* Loading state */}

            {loading && (
              <div
                role="status"
                aria-live="polite"
                className="mt-5 flex items-center gap-3 rounded-xl bg-[#E7EBDD] p-4"
              >
                <LoaderCircle
                  size={23}
                  className="shrink-0 animate-spin text-[#52633D]"
                />

                <div>
                  <p className="text-sm font-medium text-[#34462E]">
                    Creating your recipe...
                  </p>

                  <p className="mt-1 text-xs text-[#777D70]">
                    Finding a suitable meal using
                    your ingredients and preferences.
                  </p>
                </div>
              </div>
            )}

            {/* Generate button */}

            <button
              type="submit"
              disabled={
                loading ||
                !canGenerate ||
                hasValidationErrors
              }
              className="mt-6 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#52633D] px-5 py-3.5 text-sm font-medium text-white transition-colors hover:bg-[#34462E] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <LoaderCircle
                  size={19}
                  className="animate-spin"
                />
              ) : (
                <Sparkles size={19} />
              )}

              {loading
                ? "Generating recipe..."
                : "Generate recipe"}
            </button>

            <p className="mt-3 text-center text-xs leading-relaxed text-[#777D70]">
              Your ingredient names and recipe
              preferences are sent to Google Gemini.
              Review AI-generated recipes and estimated
              nutrition values before cooking.
            </p>
          </form>
        </div>
      </dialog>
    </>
  );
}
