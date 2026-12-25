"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  ShoppingCart,
  LoaderCircle,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
} from "lucide-react";

import { createClient } from "@/lib/supabase/client";

type MissingIngredient = {
  ingredient_id: string | null;
  ingredient_name: string;
  amount_text: string | null;
};

type AddMissingIngredientsButtonProps = {
  userId: string;
  ingredients: MissingIngredient[];
};

export default function AddMissingIngredientsButton({
  userId,
  ingredients,
}: AddMissingIngredientsButtonProps) {
  const router = useRouter();

  const requestInProgress = useRef(false);

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  async function addMissingIngredients() {
    if (requestInProgress.current || !ingredients.length) {
      return;
    }

    requestInProgress.current = true;

    setLoading(true);
    setSuccess("");
    setError("");

    try {
      const supabase = createClient();

      const uniqueIngredients = Array.from(
        new Map(
          ingredients.map((ingredient) => [
            ingredient.ingredient_name
              .trim()
              .replace(/\s+/g, " ")
              .toLowerCase(),
            ingredient,
          ])
        ).values()
      );

      const rows = uniqueIngredients.map((ingredient) => ({
        user_id: userId,
        ingredient_id: ingredient.ingredient_id,
        name: ingredient.ingredient_name
          .trim()
          .replace(/\s+/g, " "),
        amount_text: ingredient.amount_text?.trim() || null,
        is_purchased: false,
      }));

      if (
        rows.some(
          (row) =>
            !row.name ||
            row.name.length > 100 ||
            (row.amount_text?.length ?? 0) > 100
        )
      ) {
        setError(
          "Some ingredients could not be added because their details are invalid."
        );
        return;
      }

      const { data, error: insertError } = await supabase
        .from("shopping_list_items")
        .upsert(rows, {
          onConflict: "user_id,normalized_name",
          ignoreDuplicates: true,
        })
        .select("id");

      if (insertError) throw insertError;

      const addedCount = data?.length ?? 0;
      const existingCount = rows.length - addedCount;

      if (addedCount === 0) {
        setSuccess(
          "All missing ingredients are already on your shopping list."
        );
      } else {
        setSuccess(
          `${addedCount} ${
            addedCount === 1 ? "ingredient" : "ingredients"
          } added to your shopping list.${
            existingCount > 0
              ? ` ${existingCount} already on the list.`
              : ""
          }`
        );
      }

      router.refresh();
    } catch (err) {
      console.error(err);

      setError(
        "Unable to add ingredients. Please try again."
      );
    } finally {
      requestInProgress.current = false;
      setLoading(false);
    }
  }

  if (!ingredients.length) return null;

  return (
    <div className="mt-4 space-y-3">
      <button
        type="button"
        disabled={loading}
        onClick={addMissingIngredients}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#52633D] px-4 py-3 text-sm font-medium text-white transition-colors hover:bg-[#34462E] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading ? (
          <LoaderCircle
            size={18}
            className="animate-spin"
          />
        ) : (
          <ShoppingCart size={18} />
        )}

        {loading
          ? "Adding ingredients..."
          : "Add missing ingredients to shopping list"}
      </button>

      {success && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-lg bg-[#E7EBDD] p-3 text-sm text-[#34462E]"
        >
          <CheckCircle2 size={18} className="shrink-0" />

          <p>{success}</p>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          <AlertCircle size={18} className="shrink-0" />

          <p>{error}</p>
        </div>
      )}

      <Link
        href="/shopping-list"
        className="inline-flex items-center gap-2 text-sm font-medium text-[#52633D] hover:underline"
      >
        View shopping list

        <ArrowRight size={15} />
      </Link>
    </div>
  );
}