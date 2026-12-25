"use client";

import Link from "next/link";

import { useEffect, useState } from "react";

import {
  Refrigerator,
  Bookmark,
  ChartNoAxesColumn,
} from "lucide-react";

import { createClient } from "@/lib/supabase/client";

type DailyOverviewProps = {
  userId: string;
  ingredientCount: number | null;
  savedRecipeCount: number | null;
};

type NutritionState = {
  calories: number | null;
  mealCount: number;
  missingCount: number;
  loading: boolean;
  error: boolean;
};

function getLocalDate() {
  const date = new Date();

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export default function DailyOverview({
  userId,
  ingredientCount,
  savedRecipeCount,
}: DailyOverviewProps) {
  const [nutrition, setNutrition] = useState<NutritionState>({
    calories: null,
    mealCount: 0,
    missingCount: 0,
    loading: true,
    error: false,
  });

  useEffect(() => {
    let disposed = false;
    let requestId = 0;

    async function loadNutrition() {
      const currentRequest = ++requestId;

      try {
        const supabase = createClient();

        const { data, error } = await supabase
          .from("meal_logs")
          .select("servings, calories_per_serving")
          .eq("user_id", userId)
          .eq("meal_date", getLocalDate());

        if (error) {
          throw error;
        }

        let totalCalories = 0;
        let missingCount = 0;

        const meals = data ?? [];

        for (const meal of meals) {
          const servings = Number(meal.servings);

          const calories =
            meal.calories_per_serving === null
              ? null
              : Number(meal.calories_per_serving);

          if (
            calories === null ||
            !Number.isFinite(calories) ||
            calories < 0 ||
            !Number.isFinite(servings) ||
            servings <= 0
          ) {
            missingCount++;
            continue;
          }

          totalCalories += calories * servings;
        }

        if (!disposed && currentRequest === requestId) {
          setNutrition({
            calories:
              meals.length > 0 &&
              missingCount === meals.length
                ? null
                : Math.round(totalCalories),
            mealCount: meals.length,
            missingCount,
            loading: false,
            error: false,
          });
        }
      } catch (err) {
        console.error("Unable to load daily nutrition:", err);

        if (!disposed && currentRequest === requestId) {
          setNutrition({
            calories: null,
            mealCount: 0,
            missingCount: 0,
            loading: false,
            error: true,
          });
        }
      }
    }

    void loadNutrition();

    window.addEventListener("focus", loadNutrition);

    return () => {
      disposed = true;

      window.removeEventListener("focus", loadNutrition);
    };
  }, [userId]);

  const nutritionNote = nutrition.loading
    ? "Loading..."
    : nutrition.error
      ? "Unable to load nutrition."
      : nutrition.missingCount > 0
        ? "Some meals have incomplete nutrition data."
        : `${nutrition.mealCount} ${
            nutrition.mealCount === 1 ? "meal" : "meals"
          } logged today`;

  const overviewItems = [
    {
      label: "My fridge",
      value:
        ingredientCount === null
          ? "— ingredients"
          : `${ingredientCount} ingredients`,
      icon: Refrigerator,
      note: null,
    },
    {
      label: "Saved recipes",
      value:
        savedRecipeCount === null
          ? "— recipes"
          : `${savedRecipeCount} recipes`,
      icon: Bookmark,
      note: null,
    },
    {
      label: "Today's nutrition",
      value:
        nutrition.calories === null
          ? "— kcal"
          : `${nutrition.calories.toLocaleString("en-US")} kcal`,
      icon: ChartNoAxesColumn,
      note: nutritionNote,
    },
  ];

  return (
    <section
      aria-labelledby="daily-overview-heading"
      className="mt-9 border-t border-[#E2E4DC]
      pt-8 pb-5 sm:mt-10 sm:pt-10 sm:pb-8"
    >
      <h2
        id="daily-overview-heading"
        className="text-xl font-semibold
        tracking-tight text-[#2A3312]
        sm:text-2xl"
      >
        Your daily overview
      </h2>

      <div
        className="mt-6 grid grid-cols-1
        gap-6 sm:mt-8 sm:grid-cols-3 sm:gap-8"
      >
        {overviewItems.map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.label}
              className="flex items-center gap-4
              sm:flex-col sm:items-start sm:gap-0"
            >
              <Icon
                size={25}
                strokeWidth={1.8}
                className="shrink-0 text-[#52633D]"
                aria-hidden="true"
              />

              <div>
                <p
                  className="text-sm text-[#777D70]
                  sm:mt-3 sm:text-base"
                >
                  {item.label}
                </p>

                <p
                  className="mt-1 text-xl font-semibold
                  tracking-tight text-[#34462E]
                  sm:mt-3 sm:text-2xl"
                >
                  {item.value}
                </p>

                {item.label === "Today's nutrition" && (
                  <Link
                    href="/meal-history"
                    className="mt-2 inline-block text-xs font-medium text-[#52633D] underline hover:text-[#34462E]"
                  >
                    View meal history
                  </Link>
                )}

                {item.note && (
                  <p className="mt-2 text-xs text-[#777D70]">
                    {item.note}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}