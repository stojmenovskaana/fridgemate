"use client";

import { useId, useRef, useState } from "react";
import type { FormEvent } from "react";

import {
  Plus,
  X,
  CheckCircle2,
  LoaderCircle,
  Utensils,
} from "lucide-react";

import { createClient } from "@/lib/supabase/client";

type MealType = "breakfast" | "lunch" | "dinner" | "snack";

type NutritionValue = number | string | null;

type LogMealButtonProps = {
  userId: string;
  recipeId: string;
  recipeTitle: string;
  nutrition: {
    calories: NutritionValue;
    protein: NutritionValue;
    carbs: NutritionValue;
    fats: NutritionValue;
  };
};

const mealTypes = [
  { value: "breakfast", label: "Breakfast" },
  { value: "lunch", label: "Lunch" },
  { value: "dinner", label: "Dinner" },
  { value: "snack", label: "Snack" },
] as const;

function getLocalDate() {
  const date = new Date();

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function normalizeNutrition(value: NutritionValue) {
  if (value === null || String(value).trim() === "") {
    return null;
  }

  const number = Number(value);

  return Number.isFinite(number) && number >= 0
    ? number
    : null;
}

export default function LogMealButton({
  userId,
  recipeId,
  recipeTitle,
  nutrition,
}: LogMealButtonProps) {

  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  const [mealType, setMealType] = useState<MealType | "">("");
  const [servings, setServings] = useState("1");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const servingNumber = Number(
    servings.trim().replace(",", ".")
  );

  const validServings =
    /^(?:\d+(?:[.,]\d*)?|[.,]\d+)$/.test(servings.trim()) &&
    Number.isFinite(servingNumber) &&
    servingNumber > 0;

  const values = {
    calories: normalizeNutrition(nutrition.calories),
    protein: normalizeNutrition(nutrition.protein),
    carbs: normalizeNutrition(nutrition.carbs),
    fats: normalizeNutrition(nutrition.fats),
  };

  const nutritionItems = [
    { label: "Calories", value: values.calories, unit: "kcal" },
    { label: "Protein", value: values.protein, unit: "g" },
    { label: "Carbs", value: values.carbs, unit: "g" },
    { label: "Fats", value: values.fats, unit: "g" },
  ];

  function openModal() {
    setMealType("");
    setServings("1");
    setError("");
    setSuccess(false);

    dialogRef.current?.showModal();
  }

  function closeModal() {
    if (!saving) {
      dialogRef.current?.close();
    }
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (saving || success) return;

    setError("");

    if (!mealType) {
      setError("Please select a meal type.");
      return;
    }

    if (!validServings) {
      setError("Please enter a valid number of servings.");
      return;
    }

    setSaving(true);

    try {
      const supabase = createClient();

      const { error: insertError } = await supabase
        .from("meal_logs")
        .insert({
          user_id: userId,
          recipe_id: recipeId,
          recipe_title: recipeTitle,
          meal_type: mealType,
          servings: servingNumber,
          calories_per_serving: values.calories,
          protein_per_serving: values.protein,
          carbs_per_serving: values.carbs,
          fats_per_serving: values.fats,
          meal_date: getLocalDate(),
        });

      if (insertError) {
        throw insertError;
      }

      setSuccess(true);
    } catch (err) {
      console.error("Unable to log meal:", err);

      setError(
        "Unable to log your meal. Please try again."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      {/* Open modal button */}

      <button
        type="button"
        onClick={openModal}
        className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#52633D] px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-[#34462E]"
      >
        <Plus size={18} />
        Log meal
      </button>

      {/* Success message */}

      {success && (
        <div
          role="status"
          className="mt-3 flex items-center gap-2 text-sm font-medium text-[#52633D]"
        >
          <CheckCircle2 size={18} />
          Meal logged successfully.
        </div>
      )}

      {/* Modal */}

      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        onCancel={(event) => {
          if (saving) {
            event.preventDefault();
          }
        }}
        className="fixed inset-0 m-auto max-h-[90dvh] w-[92vw] max-w-md overflow-y-auto rounded-2xl border-0 bg-[#FFFEFA] p-0 shadow-xl backdrop:bg-black/40"
      >
        <form
          noValidate
          onSubmit={handleSubmit}
          className="p-6 sm:p-7"
        >
          {success ? (
            <div className="py-5 text-center">
              <CheckCircle2
                size={56}
                strokeWidth={1.5}
                className="mx-auto text-[#52633D]"
              />

              <h2 id={titleId} className="mt-5 text-2xl font-semibold text-[#34462E]">
                Meal logged!
              </h2>

              <p className="mt-3 font-medium text-[#52633D]">
                {recipeTitle}
              </p>

              <p className="mt-3 text-sm text-[#777D70]">
                Your meal has been added to today's meal history.
              </p>

              <button
                type="button"
                onClick={closeModal}
                className="mt-6 w-full cursor-pointer rounded-xl bg-[#52633D] py-3 text-sm font-semibold text-white hover:bg-[#34462E]"
              >
                Done
              </button>
            </div>
          ) : (
            <>
          {/* Header */}

          <div className="flex items-start justify-between gap-4">
            <div>
              <h2
                id={titleId}
                className="text-2xl font-semibold text-[#2A3312]"
              >
                Log your meal
              </h2>

              <p className="mt-1 text-sm text-[#777D70]">
                Add this recipe to today's meals.
              </p>
            </div>

            <button
              type="button"
              aria-label="Close dialog"
              disabled={saving}
              onClick={closeModal}
              className="cursor-pointer rounded-full p-2 text-[#777D70] hover:bg-[#E7EBDD] disabled:opacity-50"
            >
              <X size={20} />
            </button>
          </div>

          {/* Recipe */}

          <div className="mt-6 flex items-center gap-3 rounded-xl bg-[#E7EBDD] p-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-[#52633D]">
              <Utensils size={21} />
            </div>

            <div>
              <p className="font-semibold text-[#34462E]">
                {recipeTitle}
              </p>

              <p className="mt-1 text-xs text-[#777D70]">
                {values.calories === null
                  ? "Calories unavailable"
                  : `${values.calories} kcal per serving`}
              </p>
            </div>
          </div>

          {/* Meal type */}

          <div className="mt-6">
            <p className="text-sm font-semibold text-[#34462E]">
              Meal type
            </p>

            <div className="mt-3 grid grid-cols-2 gap-2">
              {mealTypes.map((meal) => (
                <button
                  key={meal.value}
                  type="button"
                  disabled={saving}
                  aria-pressed={mealType === meal.value}
                  onClick={() => {
                    setMealType(meal.value);
                    setError("");
                  }}
                  className={`cursor-pointer rounded-lg border px-3 py-3 text-sm font-medium transition-colors ${
                    mealType === meal.value
                      ? "border-[#52633D] bg-[#52633D] text-white"
                      : "border-[#DDD7C8] bg-white text-[#52633D] hover:bg-[#E7EBDD]"
                  }`}
                >
                  {meal.label}
                </button>
              ))}
            </div>
          </div>

          {/* Servings */}

          <div className="mt-6">
            <label
              htmlFor={`${titleId}-servings`}
              className="text-sm font-semibold text-[#34462E]"
            >
              Servings eaten
            </label>

            <div className="mt-3 grid grid-cols-4 gap-2">
              {["0.5", "1", "1.5", "2"].map((amount) => (
                <button
                  key={amount}
                  type="button"
                  disabled={saving}
                  aria-pressed={servingNumber === Number(amount)}
                  onClick={() => {
                    setServings(amount);
                    setError("");
                  }}
                  className={`cursor-pointer rounded-lg border py-2.5 text-sm font-medium ${
                    servingNumber === Number(amount)
                      ? "border-[#52633D] bg-[#E7EBDD] text-[#34462E]"
                      : "border-[#DDD7C8] bg-white text-[#777D70]"
                  }`}
                >
                  {amount}
                </button>
              ))}
            </div>

            <input
              id={`${titleId}-servings`}
              type="text"
              inputMode="decimal"
              value={servings}
              disabled={saving}
              onChange={(event) => {
                setServings(event.target.value);
                setError("");
              }}
              placeholder="Enter number of servings"
              className="mt-3 w-full rounded-lg border border-[#DDD7C8] bg-white px-4 py-3 text-sm text-[#34462E] outline-none focus:border-[#52633D]"
            />
          </div>

          {/* Nutrition preview */}

          <div className="mt-6 border-t border-[#E2E4DC] pt-5">
            <p className="text-sm font-semibold text-[#34462E]">
              Nutrition summary
            </p>

            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {nutritionItems.map((item) => (
                <div
                  key={item.label}
                  className="rounded-lg bg-[#F1F3EC] px-2 py-3 text-center"
                >
                  <p className="text-xs text-[#777D70]">
                    {item.label}
                  </p>

                  <p className="mt-1 text-sm font-semibold text-[#34462E]">
                    {item.value === null || !validServings
                      ? "—"
                      : `${Number(
                          (item.value * servingNumber).toFixed(1)
                        )} ${item.unit}`}
                  </p>
                </div>
              ))}
            </div>

            <p className="mt-3 text-xs text-[#777D70]">
              Nutrition values are estimates.
            </p>
          </div>

          {/* Custom error */}

          {error && (
            <p
              role="alert"
              className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
            >
              {error}
            </p>
          )}

          {/* Submit */}

          <button
            type="submit"
            disabled={saving}
            className="mt-6 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#52633D] px-5 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#34462E] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? (
              <>
                <LoaderCircle size={18} className="animate-spin" />
                Logging meal...
              </>
            ) : (
              "Log meal"
            )}
          </button>
            </>
          )}
        </form>
      </dialog>
    </div>
  );
}