"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

import {
  Flame,
  Beef,
  Wheat,
  Droplets,
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  ArrowRight,
  LoaderCircle,
} from "lucide-react";

import { createClient } from "@/lib/supabase/client";

type Nutrient = "calories" | "protein" | "carbs" | "fats";

type MealRow = {
  meal_date: string;
  servings: number | string;
  calories_per_serving: number | string | null;
  protein_per_serving: number | string | null;
  carbs_per_serving: number | string | null;
  fats_per_serving: number | string | null;
};

type DailyTotals = {
  mealCount: number;
  totals: Record<Nutrient, number>;
  known: Record<Nutrient, number>;
};

const nutrients = [
  {
    key: "calories",
    label: "Calories",
    unit: "kcal",
    icon: Flame,
  },
  {
    key: "protein",
    label: "Protein",
    unit: "g",
    icon: Beef,
  },
  {
    key: "carbs",
    label: "Carbs",
    unit: "g",
    icon: Wheat,
  },
  {
    key: "fats",
    label: "Fats",
    unit: "g",
    icon: Droplets,
  },
] as const;

function getLocalDate(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function shiftDate(date: string, days: number) {
  const result = new Date(`${date}T12:00:00`);
  result.setDate(result.getDate() + days);

  return getLocalDate(result);
}

function formatDate(date: string) {
  return new Date(`${date}T12:00:00`).toLocaleDateString(
    "en-US",
    {
      month: "short",
      day: "numeric",
    }
  );
}

function formatNumber(value: number) {
  return Number(value.toFixed(1)).toLocaleString("en-US");
}

function emptyDay(): DailyTotals {
  return {
    mealCount: 0,
    totals: {
      calories: 0,
      protein: 0,
      carbs: 0,
      fats: 0,
    },
    known: {
      calories: 0,
      protein: 0,
      carbs: 0,
      fats: 0,
    },
  };
}

function readNumber(value: number | string | null) {
  if (value === null || String(value).trim() === "") {
    return null;
  }

  const number = Number(value);

  return Number.isFinite(number) && number >= 0
    ? number
    : null;
}

function aggregateMeals(meals: MealRow[]) {
  const result = new Map<string, DailyTotals>();

  for (const meal of meals) {
    const day = result.get(meal.meal_date) ?? emptyDay();

    day.mealCount++;

    const servings = readNumber(meal.servings);

    if (servings !== null && servings > 0) {
      const values: Record<Nutrient, number | null> = {
        calories: readNumber(meal.calories_per_serving),
        protein: readNumber(meal.protein_per_serving),
        carbs: readNumber(meal.carbs_per_serving),
        fats: readNumber(meal.fats_per_serving),
      };

      for (const nutrient of nutrients) {
        const value = values[nutrient.key];

        if (value !== null) {
          day.totals[nutrient.key] += value * servings;
          day.known[nutrient.key]++;
        }
      }
    }

    result.set(meal.meal_date, day);
  }

  return result;
}

function getTotal(
  day: DailyTotals,
  nutrient: Nutrient
): number | null {
  return day.known[nutrient] === 0
    ? null
    : day.totals[nutrient];
}

const cardClass =
  "rounded-2xl border border-[#E2E4DC] bg-white p-5 sm:p-7";

export default function NutritionOverview({
  userId,
}: {
  userId: string;
}) {
  const [date, setDate] = useState("");
  const [today, setToday] = useState("");
  const [period, setPeriod] = useState<7 | 30>(7);
  const [metric, setMetric] = useState<Nutrient>("calories");

  const [meals, setMeals] = useState<MealRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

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

    async function loadNutrition() {
      try {
        const supabase = createClient();
        const startDate = shiftDate(date, -29);

        const allMeals: MealRow[] = [];
        const batchSize = 500;

        for (let offset = 0; ; offset += batchSize) {
          const { data, error } = await supabase
            .from("meal_logs")
            .select(`
              id,
              meal_date,
              servings,
              calories_per_serving,
              protein_per_serving,
              carbs_per_serving,
              fats_per_serving
            `)
            .eq("user_id", userId)
            .gte("meal_date", startDate)
            .lte("meal_date", date)
            .order("meal_date")
            .order("id")
            .range(offset, offset + batchSize - 1);

          if (error) throw error;
          if (cancelled) return;

          const batch = (data ?? []) as MealRow[];

          allMeals.push(...batch);

          if (batch.length < batchSize) break;
        }

        if (!cancelled) {
          setMeals(allMeals);
          setError("");
          setLoading(false);
        }
      } catch (err) {
        console.error("Unable to load nutrition:", err);

        if (!cancelled) {
          setMeals([]);
          setError("Unable to load nutrition data. Please try again.");
          setLoading(false);
        }
      }
    }

    void loadNutrition();

    return () => {
      cancelled = true;
    };
  }, [date, userId, retry]);

  const days = useMemo(() => aggregateMeals(meals), [meals]);

  const selectedDay = days.get(date) ?? emptyDay();

  const hasIncompleteNutrition =
    selectedDay.mealCount > 0 &&
    nutrients.some(
      (item) =>
        selectedDay.known[item.key] < selectedDay.mealCount
    );

  const selectedMetric = nutrients.find(
    (item) => item.key === metric
  )!;

  const chartDays = date
    ? Array.from({ length: period }, (_, index) => {
        const dayDate = shiftDate(
          date,
          index - period + 1
        );

        const day = days.get(dayDate) ?? emptyDay();

        return {
          date: dayDate,
          value: getTotal(day, metric),
          mealCount: day.mealCount,
          complete:
            day.mealCount > 0 &&
            day.known[metric] === day.mealCount,
        };
      })
    : [];

  const maxValue = Math.max(
    1,
    ...chartDays.map((day) => day.value ?? 0)
  );

  const trackedDays = chartDays.filter(
    (day) => day.mealCount > 0
  ).length;

  const totalMeals = chartDays.reduce(
    (sum, day) => sum + day.mealCount,
    0
  );

  const completeDays = chartDays.filter(
    (day) => day.complete && day.value !== null
  );

  const average =
    completeDays.length === 0
      ? null
      : completeDays.reduce(
          (sum, day) => sum + (day.value ?? 0),
          0
        ) / completeDays.length;

  function changeDate(nextDate: string) {
    if (
      !nextDate ||
      nextDate > today ||
      nextDate === date ||
      !/^\d{4}-\d{2}-\d{2}$/.test(nextDate)
    ) {
      return;
    }

    setLoading(true);
    setMeals([]);
    setError("");
    setDate(nextDate);
  }

  return (
    <div className="space-y-7">
      {/* Page heading */}

      <div>
        <h1 className="text-3xl font-semibold tracking-tight text-[#2A3312] sm:text-4xl">
          Nutrition overview
        </h1>

        <p className="mt-2 text-sm text-[#777D70] sm:text-base">
          Track your daily nutrition and eating patterns.
        </p>
      </div>

      {/* Date navigation */}

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          aria-label="Previous day"
          disabled={!date}
          onClick={() => changeDate(shiftDate(date, -1))}
          className="cursor-pointer rounded-lg border border-[#DDD7C8] bg-white p-3 text-[#52633D] disabled:opacity-40"
        >
          <ChevronLeft size={20} />
        </button>

        <input
          type="date"
          aria-label="Nutrition date"
          value={date}
          max={today}
          onChange={(event) =>
            changeDate(event.target.value)
          }
          className="rounded-lg border border-[#DDD7C8] bg-white px-4 py-2.5 text-sm text-[#34462E] outline-none focus:border-[#52633D]"
        />

        <button
          type="button"
          aria-label="Next day"
          disabled={!date || date >= today}
          onClick={() => changeDate(shiftDate(date, 1))}
          className="cursor-pointer rounded-lg border border-[#DDD7C8] bg-white p-3 text-[#52633D] disabled:opacity-40"
        >
          <ChevronRight size={20} />
        </button>

        {date && date !== today && (
          <button
            type="button"
            onClick={() => changeDate(today)}
            className="cursor-pointer text-sm font-medium text-[#52633D] underline"
          >
            Today
          </button>
        )}
      </div>

      {/* Error state */}

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {error}

          <button
            type="button"
            onClick={() => {
              setLoading(true);
              setError("");
              setRetry((previous) => previous + 1);
            }}
            className="cursor-pointer font-medium underline"
          >
            Try again
          </button>
        </div>
      )}

      {/* Daily nutrition */}

      <section>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-semibold text-[#34462E]">
            {date === today ? "Today's nutrition" : "Daily nutrition"}
          </h2>

          {!loading && !error && (
            <span className="text-sm text-[#777D70]">
              {selectedDay.mealCount}{" "}
              {selectedDay.mealCount === 1 ? "meal" : "meals"} logged
            </span>
          )}
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-5">
          {nutrients.map((nutrient) => {
            const Icon = nutrient.icon;
            const value = getTotal(selectedDay, nutrient.key);

            const incomplete =
              selectedDay.mealCount > 0 &&
              selectedDay.known[nutrient.key] <
                selectedDay.mealCount;

            return (
              <div
                key={nutrient.key}
                className="rounded-2xl border border-[#E2E4DC] bg-[#F1F3EC] p-5 sm:p-6"
              >
                <Icon
                  size={25}
                  strokeWidth={1.7}
                  className="text-[#52633D]"
                />

                <p className="mt-4 text-sm text-[#777D70]">
                  {nutrient.label}
                </p>

                <p className="mt-2 text-xl font-semibold tracking-tight text-[#34462E] sm:text-3xl">
                  {loading || error || value === null
                    ? "—"
                    : formatNumber(value)}

                  <span className="ml-1 text-sm font-medium text-[#777D70]">
                    {nutrient.unit}
                  </span>
                </p>

                {!loading && !error && incomplete && (
                  <p className="mt-2 text-xs text-[#777D70]">
                    Incomplete data
                  </p>
                )}
              </div>
            );
          })}
        </div>

        {!loading && !error && selectedDay.mealCount === 0 && (
          <p className="mt-3 text-sm text-[#777D70]">
            No meals have been logged for this date.
          </p>
        )}

        {!loading && !error && hasIncompleteNutrition && (
          <p className="mt-3 text-sm text-[#777D70]">
            Some logged meals have missing nutrition values.
            Displayed totals may be incomplete.
          </p>
        )}
      </section>

      {/* Nutrition trends */}

      <section className={cardClass}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-[#2A3312]">
              Nutrition trends
            </h2>

            <p className="mt-2 text-sm text-[#777D70]">
              {date
                ? `Last ${period} days ending ${formatDate(date)}`
                : "Your logged nutrition over time"}
            </p>
          </div>

          <div className="flex rounded-xl bg-[#F1F3EC] p-1">
            {([7, 30] as const).map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={period === value}
                onClick={() => setPeriod(value)}
                className={`cursor-pointer rounded-lg px-4 py-2 text-sm font-medium ${
                  period === value
                    ? "bg-[#52633D] text-white"
                    : "text-[#52633D]"
                }`}
              >
                {value} days
              </button>
            ))}
          </div>
        </div>

        {/* Nutrient selector */}

        <div className="mt-6 flex flex-wrap gap-2">
          {nutrients.map((nutrient) => (
            <button
              key={nutrient.key}
              type="button"
              aria-pressed={metric === nutrient.key}
              onClick={() => setMetric(nutrient.key)}
              className={`cursor-pointer rounded-full px-4 py-2 text-sm font-medium ${
                metric === nutrient.key
                  ? "bg-[#52633D] text-white"
                  : "bg-[#E7EBDD] text-[#52633D]"
              }`}
            >
              {nutrient.label}
            </button>
          ))}
        </div>

        {/* Chart */}

        {loading ? (
          <div className="flex h-64 items-center justify-center text-[#52633D]">
            <LoaderCircle size={30} className="animate-spin" />
          </div>
        ) : error ? (
          <div className="flex h-64 items-center justify-center text-sm text-[#777D70]">
            Nutrition data is unavailable.
          </div>
        ) : (
          <>
            <div className="mt-7 overflow-x-auto pb-3">
              <div
                className={`grid items-end gap-3 ${
                  period === 30
                    ? "min-w-[850px]"
                    : "min-w-[320px]"
                }`}
                style={{
                  gridTemplateColumns: `repeat(${period}, minmax(0, 1fr))`,
                }}
              >
                {chartDays.map((day) => {
                  const height =
                    day.value === null
                      ? 0
                      : (day.value / maxValue) * 100;

                  const description =
                    day.value === null
                      ? "No nutrition data"
                      : `${formatNumber(day.value)} ${selectedMetric.unit}${
                          day.complete ? "" : " (partial)"
                        }`;

                  return (
                    <div
                      key={day.date}
                      role="img"
                      aria-label={`${formatDate(day.date)}: ${description}`}
                      title={`${formatDate(day.date)}: ${description}`}
                      className="min-w-0 text-center"
                    >
                      <div className="mb-2 truncate text-xs font-medium text-[#52633D]">
                        {period === 7 && (
                          day.value === null
                            ? "—"
                            : `${formatNumber(day.value)}${
                                day.complete ? "" : "*"
                              }`
                        )}
                      </div>

                      <div className="flex h-48 items-end justify-center border-b border-[#E2E4DC] sm:h-56">
                        {day.value === null ? (
                          <div className="mb-1 h-2 w-full max-w-12 rounded border border-dashed border-[#DDD7C8]" />
                        ) : (
                          <div
                            className={`w-full max-w-12 rounded-t-md transition-all ${
                              !day.complete
                                ? "bg-[#B58C51]"
                                : day.date === date
                                  ? "bg-[#34462E]"
                                  : "bg-[#87936D]"
                            }`}
                            style={{
                              height: `${height}%`,
                              minHeight: day.value === 0 ? 2 : 0,
                            }}
                          />
                        )}
                      </div>

                      <p className="mt-3 whitespace-nowrap text-[10px] text-[#777D70] sm:text-xs">
                        {formatDate(day.date)}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            <p className="mt-3 text-xs text-[#777D70]">
              Values in {selectedMetric.unit}.
              Dashed marks indicate missing data.
              Brown bars indicate partial totals.
            </p>
          </>
        )}
      </section>

      {/* Period summary */}

      <section className={cardClass}>
        <h2 className="text-xl font-semibold text-[#2A3312]">
          {period}-day summary
        </h2>

        <div className="mt-5 grid gap-5 sm:grid-cols-3">
          <div>
            <p className="text-sm text-[#777D70]">
              Daily average — {selectedMetric.label}
            </p>

            <p className="mt-2 text-2xl font-semibold text-[#34462E]">
              {loading || error || average === null
                ? "—"
                : `${formatNumber(average)} ${selectedMetric.unit}`}
            </p>

            {!loading && !error && (
              <p className="mt-1 text-xs text-[#777D70]">
                Based on {completeDays.length} days with complete
                logged values.
              </p>
            )}
          </div>

          <div>
            <p className="text-sm text-[#777D70]">
              Meals logged
            </p>

            <p className="mt-2 text-2xl font-semibold text-[#34462E]">
              {loading || error ? "—" : totalMeals}
            </p>
          </div>

          <div>
            <p className="text-sm text-[#777D70]">
              Days tracked
            </p>

            <p className="mt-2 text-2xl font-semibold text-[#34462E]">
              {loading || error
                ? "—"
                : `${trackedDays}/${period}`}
            </p>
          </div>
        </div>
      </section>

      {/* Meal history shortcut */}

      <Link
        href="/meal-history"
        className="flex items-center gap-4 rounded-2xl border border-[#E2E4DC] bg-white p-5 transition-colors hover:border-[#87936D]"
      >
        <div className="rounded-xl bg-[#E7EBDD] p-3 text-[#52633D]">
          <CalendarDays size={23} />
        </div>

        <div className="flex-1">
          <p className="font-semibold text-[#34462E]">
            Meal history
          </p>

          <p className="mt-1 text-sm text-[#777D70]">
            View and manage your logged meals.
          </p>
        </div>

        <ArrowRight size={20} className="text-[#52633D]" />
      </Link>
    </div>
  );
}