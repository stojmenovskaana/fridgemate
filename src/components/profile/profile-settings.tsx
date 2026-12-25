"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  UserRound,
  Leaf,
  Bookmark,
  CalendarDays,
  LoaderCircle,
  CheckCircle2,
} from "lucide-react";

import { createClient } from "@/lib/supabase/client";
import ChangePasswordForm from "@/components/profile/change-password-form";

type Diet = "none" | "vegetarian" | "vegan" | "pescatarian";

type Preferences = {
  dietary_preference: Diet;
  allergies: string[];
  disliked_ingredients: string[];
};

type ProfileSettingsProps = {
  userId: string;
  fullName: string;
  email: string;
  initialPreferences: Preferences | null;
  preferencesError: boolean;
};

const diets = [
  {
    value: "none",
    label: "No preference",
  },
  {
    value: "vegetarian",
    label: "Vegetarian",
  },
  {
    value: "vegan",
    label: "Vegan",
  },
  {
    value: "pescatarian",
    label: "Pescatarian",
  },
] as const;

const inputClass =
  "mt-2 w-full rounded-xl border border-[#DDD7C8] bg-white px-4 py-3 text-sm text-[#34462E] outline-none transition-colors focus:border-[#52633D]";

const buttonClass =
  "inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#52633D] px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-[#34462E] disabled:cursor-not-allowed disabled:opacity-50";

function parseIngredients(value: string): string[] {
  const items = value
    .split(/[,;\n]/)
    .map((item) => item.trim())
    .filter(Boolean);

  return Array.from(
    new Map(
      items.map((item) => [item.toLowerCase(), item])
    ).values()
  );
}

function Feedback({
  error,
  success,
}: {
  error: string;
  success: string;
}) {
  return (
    <>
      {error && (
        <p
          role="alert"
          className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          {error}
        </p>
      )}

      {success && (
        <p
          role="status"
          className="mt-4 flex items-center gap-2 rounded-xl bg-[#E7EBDD] p-3 text-sm text-[#34462E]"
        >
          <CheckCircle2 size={17} />
          {success}
        </p>
      )}
    </>
  );
}

export default function ProfileSettings({
  userId,
  fullName,
  email,
  initialPreferences,
  preferencesError,
}: ProfileSettingsProps) {
  const router = useRouter();

  const [name, setName] = useState(fullName);

  const [diet, setDiet] = useState<Diet>(
    initialPreferences?.dietary_preference ?? "none"
  );

  const [allergies, setAllergies] = useState(
    initialPreferences?.allergies.join(", ") ?? ""
  );

  const [disliked, setDisliked] = useState(
    initialPreferences?.disliked_ingredients.join(", ") ?? ""
  );

  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPreferences, setSavingPreferences] = useState(false);

  const [profileError, setProfileError] = useState("");
  const [profileSuccess, setProfileSuccess] = useState("");

  const [foodError, setFoodError] = useState("");
  const [foodSuccess, setFoodSuccess] = useState("");

  const initial =
    name.trim().charAt(0).toUpperCase() ||
    email.charAt(0).toUpperCase() ||
    "U";

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (savingProfile) return;

    setProfileError("");
    setProfileSuccess("");

    const cleanName = name.trim().replace(/\s+/g, " ");

    if (cleanName.length < 2 || cleanName.length > 100) {
      setProfileError("Please enter a valid full name.");
      return;
    }

    setSavingProfile(true);

    try {
      const supabase = createClient();

      const { error } = await supabase.auth.updateUser({
        data: {
          full_name: cleanName,
        },
      });

      if (error) throw error;

      setName(cleanName);
      setProfileSuccess("Your personal information has been updated.");

      router.refresh();
    } catch (err) {
      console.error(err);
      setProfileError("Unable to update your profile. Please try again.");
    } finally {
      setSavingProfile(false);
    }
  }

  async function savePreferences(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (savingPreferences || preferencesError) return;

    setFoodError("");
    setFoodSuccess("");

    const allergyList = parseIngredients(allergies);
    const dislikedList = parseIngredients(disliked);

    if (
      allergyList.length > 30 ||
      dislikedList.length > 30 ||
      [...allergyList, ...dislikedList].some(
        (item) => item.length > 80
      )
    ) {
      setFoodError(
        "Please enter up to 30 ingredients per list, using short ingredient names."
      );
      return;
    }

    setSavingPreferences(true);

    try {
      const supabase = createClient();

      const { error } = await supabase
        .from("user_preferences")
        .upsert(
          {
            user_id: userId,
            dietary_preference: diet,
            allergies: allergyList,
            disliked_ingredients: dislikedList,
          },
          {
            onConflict: "user_id",
          }
        );

      if (error) throw error;

      setAllergies(allergyList.join(", "));
      setDisliked(dislikedList.join(", "));

      setFoodSuccess("Your food preferences have been saved.");
    } catch (err) {
      console.error(err);
      setFoodError("Unable to save your preferences. Please try again.");
    } finally {
      setSavingPreferences(false);
    }
  }

  return (
    <div>
      {/* Page heading */}

      <div>
        <h1 className="text-3xl font-semibold tracking-tight text-[#2A3312] sm:text-4xl">
          My profile
        </h1>

        <p className="mt-2 text-sm text-[#777D70] sm:text-base">
          Manage your personal information and food preferences.
        </p>
      </div>

      {/* User overview */}

      <div className="mt-7 flex flex-wrap items-center gap-5 rounded-2xl border border-[#E2E4DC] bg-white p-6">
        <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-[#E7EBDD] text-3xl font-semibold text-[#52633D]">
          {initial}
        </div>

        <div className="min-w-0 flex-1">
          <h2 className="break-words text-xl font-semibold text-[#34462E]">
            {fullName || "Your profile"}
          </h2>

          <p className="mt-1 break-all text-sm text-[#777D70]">
            {email}
          </p>
        </div>
      </div>

      <div className="mt-7 grid items-start gap-6 lg:grid-cols-[0.9fr_1.1fr]">

        <div className="space-y-6">
        {/* Personal information */}

        <section className="rounded-2xl border border-[#E2E4DC] bg-white p-6">

          <div className="flex items-center gap-3">
            <UserRound size={23} className="text-[#52633D]" />

            <h2 className="text-xl font-semibold text-[#2A3312]">
              Personal information
            </h2>
          </div>

          <form
            noValidate
            onSubmit={saveProfile}
            className="mt-6"
          >
            <label
              htmlFor="profile-name"
              className="text-sm font-medium text-[#34462E]"
            >
              Full name
            </label>

            <input
              id="profile-name"
              type="text"
              autoComplete="name"
              maxLength={100}
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                setProfileSuccess("");
                setProfileError("");
              }}
              className={inputClass}
            />

            <label
              htmlFor="profile-email"
              className="mt-5 block text-sm font-medium text-[#34462E]"
            >
              Email address
            </label>

            <input
              id="profile-email"
              type="email"
              readOnly
              value={email}
              className={`${inputClass} bg-[#F7F7F3] text-[#777D70]`}
            />

            <Feedback
              error={profileError}
              success={profileSuccess}
            />

            <button
              type="submit"
              disabled={savingProfile}
              className={`${buttonClass} mt-6`}
            >
              {savingProfile && (
                <LoaderCircle
                  size={17}
                  className="animate-spin"
                />
              )}

              {savingProfile ? "Saving..." : "Save changes"}
            </button>
          </form>
        </section>

          <ChangePasswordForm
            userId={userId}
            email={email}
          />
        </div>

        {/* Food preferences */}

        <section className="rounded-2xl border border-[#E2E4DC] bg-white p-6">

          <div className="flex items-center gap-3">
            <Leaf size={23} className="text-[#52633D]" />

            <h2 className="text-xl font-semibold text-[#2A3312]">
              Food preferences
            </h2>
          </div>

          <form
            noValidate
            onSubmit={savePreferences}
            className="mt-6"
          >

            <p className="text-sm font-medium text-[#34462E]">
              Dietary preference
            </p>

            <div className="mt-3 grid grid-cols-2 gap-3">
              {diets.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  aria-pressed={diet === item.value}
                  onClick={() => {
                    setDiet(item.value);
                    setFoodSuccess("");
                  }}
                  className={`cursor-pointer rounded-xl border px-4 py-3 text-sm font-medium transition-colors ${
                    diet === item.value
                      ? "border-[#52633D] bg-[#E7EBDD] text-[#34462E]"
                      : "border-[#DDD7C8] bg-white text-[#777D70] hover:bg-[#F1F3EC]"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <label
              htmlFor="profile-allergies"
              className="mt-6 block text-sm font-medium text-[#34462E]"
            >
              Allergies and intolerances
            </label>

            <textarea
              id="profile-allergies"
              value={allergies}
              onChange={(event) => {
                setAllergies(event.target.value);
                setFoodSuccess("");
              }}
              placeholder="e.g. peanuts, milk, shellfish"
              rows={3}
              className={`${inputClass} resize-none`}
            />

            <p className="mt-1 text-xs text-[#777D70]">
              Separate ingredients with commas.
            </p>

            <label
              htmlFor="profile-disliked"
              className="mt-6 block text-sm font-medium text-[#34462E]"
            >
              Ingredients to avoid
            </label>

            <textarea
              id="profile-disliked"
              value={disliked}
              onChange={(event) => {
                setDisliked(event.target.value);
                setFoodSuccess("");
              }}
              placeholder="e.g. mushrooms, olives, onions"
              rows={3}
              className={`${inputClass} resize-none`}
            />

            <p className="mt-1 text-xs text-[#777D70]">
              Ingredients you do not enjoy or prefer to avoid.
            </p>

            <p className="mt-5 rounded-lg bg-[#F1F3EC] p-3 text-xs leading-relaxed text-[#777D70]">
              Your preferences are applied to AI recipes and homepage recommendations.
              The full recipe catalog is not filtered.
              Ingredient matching cannot guarantee allergy safety.
              Always check recipe ingredients and food labels.
            </p>

            <Feedback
              error={
                preferencesError
                  ? "Unable to load your saved preferences."
                  : foodError
              }
              success={foodSuccess}
            />

            <button
              type="submit"
              disabled={savingPreferences || preferencesError}
              className={`${buttonClass} mt-6`}
            >
              {savingPreferences && (
                <LoaderCircle
                  size={17}
                  className="animate-spin"
                />
              )}

              {savingPreferences
                ? "Saving..."
                : "Save preferences"}
            </button>
          </form>
        </section>
      </div>

      {/* Quick access */}

      <div className="mt-7 grid gap-4 sm:grid-cols-2">
        <Link
          href="/recipes?tab=saved"
          className="flex items-center gap-4 rounded-xl border border-[#E2E4DC] bg-white p-5 transition-colors hover:border-[#87936D]"
        >
          <Bookmark size={23} className="text-[#52633D]" />

          <div>
            <p className="font-semibold text-[#34462E]">
              Saved recipes
            </p>

            <p className="mt-1 text-xs text-[#777D70]">
              View your favorite recipes
            </p>
          </div>
        </Link>

        <Link
          href="/meal-history"
          className="flex items-center gap-4 rounded-xl border border-[#E2E4DC] bg-white p-5 transition-colors hover:border-[#87936D]"
        >
          <CalendarDays size={23} className="text-[#52633D]" />

          <div>
            <p className="font-semibold text-[#34462E]">
              Meal history
            </p>

            <p className="mt-1 text-xs text-[#777D70]">
              View your previously logged meals
            </p>
          </div>
        </Link>
      </div>
    </div>
  );
}