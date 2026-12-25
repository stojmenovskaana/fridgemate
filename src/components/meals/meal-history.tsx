"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import {
  ChevronLeft,
  ChevronRight,
  Pencil,
  Trash2,
  Utensils,
  LoaderCircle,
} from "lucide-react";

import { createClient } from "@/lib/supabase/client";

type Meal = {
  id: string;
  recipe_id: string | null;
  recipe_title: string;
  meal_type: string;
  servings: number;
  calories_per_serving: number | null;
  protein_per_serving: number | null;
  carbs_per_serving: number | null;
  fats_per_serving: number | null;
};

type Nutrient =
  | "calories_per_serving"
  | "protein_per_serving"
  | "carbs_per_serving"
  | "fats_per_serving";

const mealGroups = [
  { type: "breakfast", label: "Breakfast" },
  { type: "lunch", label: "Lunch" },
  { type: "dinner", label: "Dinner" },
  { type: "snack", label: "Snacks" },
];

const nutrients: {
  label: string;
  key: Nutrient;
  unit: string;
}[] = [
  { label: "Calories", key: "calories_per_serving", unit: "kcal" },
  { label: "Protein", key: "protein_per_serving", unit: "g" },
  { label: "Carbs", key: "carbs_per_serving", unit: "g" },
  { label: "Fats", key: "fats_per_serving", unit: "g" },
];

function getLocalDate(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function formatNumber(value: number) {
  return Number(value.toFixed(1)).toLocaleString("en-US");
}

export default function MealHistory({
  userId,
}: {
  userId: string;
}) {
  const [date, setDate] = useState("");
  const [today, setToday] = useState("");
  const [meals, setMeals] = useState<Meal[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [editingId, setEditingId] = useState<string | null>(null);
  const [servings, setServings] = useState("");
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const currentDate = getLocalDate();

      setToday(currentDate);
      setDate(currentDate);
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!date) return;

    let cancelled = false;

    async function loadMeals() {
      try {
        const supabase = createClient();

        const { data, error } = await supabase
          .from("meal_logs")
          .select(
            `id,
            recipe_id,
            recipe_title,
            meal_type,
            servings,
            calories_per_serving,
            protein_per_serving,
            carbs_per_serving,
            fats_per_serving`
          )
          .eq("user_id", userId)
          .eq("meal_date", date)
          .order("created_at", { ascending: true });

        if (error) throw error;

        if (!cancelled) {
          setMeals(data ?? []);
          setLoading(false);
        }
      } catch (err) {
        console.error(err);

        if (!cancelled) {
          setMeals([]);
          setError("Unable to load your meals.");
          setLoading(false);
        }
      }
    }

    void loadMeals();

    return () => {
      cancelled = true;
    };
  }, [date, userId]);

  function changeDate(nextDate: string) {
    if (
      savingId ||
      !nextDate ||
      nextDate > today ||
      nextDate === date
    ) {
      return;
    }

    setLoading(true);
    setMeals([]);
    setError("");
    setSuccess("");
    setEditingId(null);
    setDeleteId(null);
    setDate(nextDate);
  }

  function moveDate(days: number) {
    if (!date) return;

    const nextDate = new Date(`${date}T12:00:00`);
    nextDate.setDate(nextDate.getDate() + days);

    changeDate(getLocalDate(nextDate));
  }

  function calculateTotal(key: Nutrient) {
    if (meals.length === 0) return 0;

    let total = 0;
    let knownCount = 0;

    for (const meal of meals) {
      const value = meal[key];

      if (value !== null) {
        total += Number(value) * Number(meal.servings);
        knownCount++;
      }
    }

    return knownCount === 0 ? null : total;
  }

  const incompleteNutrition = meals.some((meal) =>
    nutrients.some((nutrient) => meal[nutrient.key] === null)
  );

  async function updateMeal(id: string) {
    if (savingId) return;

    const amount = Number(servings.trim().replace(",", "."));

    if (!Number.isFinite(amount) || amount <= 0) {
      setError("Please enter a valid number of servings.");
      return;
    }

    setSavingId(id);
    setError("");
    setSuccess("");

    try {
      const supabase = createClient();

      const { data, error } = await supabase
        .from("meal_logs")
        .update({ servings: amount })
        .eq("id", id)
        .eq("user_id", userId)
        .select("id")
        .maybeSingle();

      if (error || !data) throw error ?? new Error("Meal not found");

      setMeals((previous) =>
        previous.map((meal) =>
          meal.id === id
            ? { ...meal, servings: amount }
            : meal
        )
      );

      setEditingId(null);
      setSuccess("Meal updated successfully.");
    } catch (err) {
      console.error(err);
      setError("Unable to update this meal.");
    } finally {
      setSavingId(null);
    }
  }

  async function removeMeal(id: string) {
    if (savingId) return;

    setSavingId(id);
    setError("");
    setSuccess("");

    try {
      const supabase = createClient();

      const { data, error } = await supabase
        .from("meal_logs")
        .delete()
        .eq("id", id)
        .eq("user_id", userId)
        .select("id")
        .maybeSingle();

      if (error || !data) throw error ?? new Error("Meal not found");

      setMeals((previous) =>
        previous.filter((meal) => meal.id !== id)
      );

      setDeleteId(null);
      setSuccess("Meal removed successfully.");
    } catch (err) {
      console.error(err);
      setError("Unable to remove this meal.");
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div className="space-y-8">
      {/* Page heading */}

      <div>
        <h1 className="text-3xl font-semibold tracking-tight text-[#2A3312] sm:text-4xl">
          Meal history
        </h1>

        <p className="mt-2 text-sm text-[#777D70] sm:text-base">
          Keep track of your meals and daily nutrition.
        </p>
      </div>

      {/* Date navigation */}

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          aria-label="Previous day"
          disabled={!date || !!savingId}
          onClick={() => moveDate(-1)}
          className="cursor-pointer rounded-lg border border-[#DDD7C8] bg-white p-3 text-[#52633D] disabled:opacity-40"
        >
          <ChevronLeft size={20} />
        </button>

        <input
          type="date"
          aria-label="Meal history date"
          value={date}
          max={today}
          disabled={!!savingId}
          onChange={(event) => changeDate(event.target.value)}
          className="rounded-lg border border-[#DDD7C8] bg-white px-4 py-2.5 text-sm text-[#34462E] outline-none"
        />

        <button
          type="button"
          aria-label="Next day"
          disabled={!date || date >= today || !!savingId}
          onClick={() => moveDate(1)}
          className="cursor-pointer rounded-lg border border-[#DDD7C8] bg-white p-3 text-[#52633D] disabled:opacity-40"
        >
          <ChevronRight size={20} />
        </button>

        {date !== today && (
          <button
            type="button"
            disabled={!!savingId}
            onClick={() => changeDate(today)}
            className="cursor-pointer text-sm font-medium text-[#52633D] underline"
          >
            Today
          </button>
        )}
      </div>

      {/* Daily totals */}

      <section className="rounded-2xl border border-[#E2E4DC] bg-white p-5 sm:p-7">
        <h2 className="text-xl font-semibold text-[#2A3312]">
          Nutrition summary
        </h2>

        <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {nutrients.map((nutrient) => {
            const total = calculateTotal(nutrient.key);

            return (
              <div
                key={nutrient.key}
                className="rounded-xl bg-[#F1F3EC] px-4 py-5"
              >
                <p className="text-sm text-[#777D70]">
                  {nutrient.label}
                </p>

                <p className="mt-2 text-xl font-semibold text-[#34462E]">
                  {loading || total === null
                    ? "—"
                    : `${formatNumber(total)} ${nutrient.unit}`}
                </p>
              </div>
            );
          })}
        </div>

        {incompleteNutrition && (
          <p className="mt-3 text-xs text-[#777D70]">
            Some nutrition values are unavailable.
            Totals may be incomplete.
          </p>
        )}
      </section>

      {/* Status messages */}

      {error && (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {error}
        </p>
      )}

      {success && (
        <p
          role="status"
          className="rounded-xl bg-[#E7EBDD] p-4 text-sm text-[#34462E]"
        >
          {success}
        </p>
      )}

      {loading ? (
        <div className="flex justify-center py-12 text-[#52633D]">
          <LoaderCircle size={28} className="animate-spin" />
        </div>
      ) : meals.length === 0 && !error ? (
        <div className="rounded-2xl border border-[#E2E4DC] bg-white p-12 text-center">
          <Utensils
            size={36}
            className="mx-auto text-[#87936D]"
          />

          <h3 className="mt-4 font-semibold text-[#34462E]">
            No meals logged
          </h3>

          <p className="mt-2 text-sm text-[#777D70]">
            Log a recipe to start your meal history.
          </p>

          <Link
            href="/recipes"
            className="mt-5 inline-block rounded-xl bg-[#52633D] px-5 py-3 text-sm font-medium text-white"
          >
            Explore recipes
          </Link>
        </div>
      ) : (
        mealGroups.map((group) => {
          const groupMeals = meals.filter(
            (meal) => meal.meal_type === group.type
          );

          if (groupMeals.length === 0) return null;

          return (
            <section key={group.type}>
              <h2 className="mb-4 text-xl font-semibold text-[#34462E]">
                {group.label}
              </h2>

              <div className="divide-y divide-[#E2E4DC] rounded-2xl border border-[#E2E4DC] bg-white">
                {groupMeals.map((meal) => (
                  <article key={meal.id} className="p-5">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div className="min-w-0">
                        {meal.recipe_id ? (
                          <Link
                            href={`/recipes/${meal.recipe_id}`}
                            className="font-semibold text-[#34462E] hover:underline"
                          >
                            {meal.recipe_title}
                          </Link>
                        ) : (
                          <p className="font-semibold text-[#34462E]">
                            {meal.recipe_title}
                          </p>
                        )}

                        <p className="mt-1 text-sm text-[#777D70]">
                          {meal.servings} servings
                          {" · "}
                          {meal.calories_per_serving === null
                            ? "Nutrition unavailable"
                            : `${formatNumber(
                                Number(meal.calories_per_serving) *
                                  Number(meal.servings)
                              )} kcal`}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          aria-label="Edit servings"
                          disabled={!!savingId}
                          onClick={() => {
                            setEditingId(meal.id);
                            setServings(String(meal.servings));
                            setDeleteId(null);
                            setError("");
                            setSuccess("");
                          }}
                          className="cursor-pointer rounded-lg p-2.5 text-[#52633D] hover:bg-[#E7EBDD]"
                        >
                          <Pencil size={18} />
                        </button>

                        <button
                          type="button"
                          aria-label="Remove meal"
                          disabled={!!savingId}
                          onClick={() => {
                            setDeleteId(meal.id);
                            setEditingId(null);
                            setError("");
                            setSuccess("");
                          }}
                          className="cursor-pointer rounded-lg p-2.5 text-[#777D70] hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </div>

                    {/* Edit servings */}

                    {editingId === meal.id && (
                      <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl bg-[#F1F3EC] p-4">
                        <label
                          htmlFor={`servings-${meal.id}`}
                          className="text-sm text-[#52633D]"
                        >
                          Servings
                        </label>

                        <input
                          id={`servings-${meal.id}`}
                          type="text"
                          inputMode="decimal"
                          value={servings}
                          disabled={!!savingId}
                          onChange={(event) =>
                            setServings(event.target.value)
                          }
                          className="w-24 rounded-lg border border-[#DDD7C8] bg-white px-3 py-2 text-sm"
                        />

                        <button
                          type="button"
                          disabled={!!savingId}
                          onClick={() => updateMeal(meal.id)}
                          className="cursor-pointer rounded-lg bg-[#52633D] px-4 py-2 text-sm text-white disabled:opacity-50"
                        >
                          Save
                        </button>

                        <button
                          type="button"
                          disabled={!!savingId}
                          onClick={() => setEditingId(null)}
                          className="cursor-pointer text-sm text-[#777D70]"
                        >
                          Cancel
                        </button>
                      </div>
                    )}

                    {/* Custom delete confirmation */}

                    {deleteId === meal.id && (
                      <div className="mt-4 rounded-xl bg-red-50 p-4">
                        <p className="text-sm text-red-700">
                          Remove this meal from your history?
                        </p>

                        <div className="mt-3 flex gap-3">
                          <button
                            type="button"
                            disabled={!!savingId}
                            onClick={() => removeMeal(meal.id)}
                            className="cursor-pointer rounded-lg bg-red-700 px-4 py-2 text-sm text-white disabled:opacity-50"
                          >
                            Remove
                          </button>

                          <button
                            type="button"
                            disabled={!!savingId}
                            onClick={() => setDeleteId(null)}
                            className="cursor-pointer text-sm text-[#777D70]"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            </section>
          );
        })
      )}
    </div>
  );
}