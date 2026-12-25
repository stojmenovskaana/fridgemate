"use client";

import { Refrigerator } from "lucide-react";

import { useState, useRef } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  ArrowLeft,
  ShoppingBasket,
  Plus,
  Check,
  Trash2,
  LoaderCircle,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

import { createClient } from "@/lib/supabase/client";

type ShoppingItem = {
  id: string;
  ingredient_id: string | null;
  name: string;
  amount_text: string | null;
  is_purchased: boolean;
  created_at: string;
};

type Ingredient = {
  id: string;
  name: string;
};

type ShoppingListManagerProps = {
  userId: string;
  initialItems: ShoppingItem[];
  ingredients: Ingredient[];
  initialError: boolean;
};

const itemFields =
  "id, ingredient_id, name, amount_text, is_purchased, created_at";

const inputClass =
  "w-full rounded-xl border border-[#DDD7C8] bg-white px-4 py-3 text-sm text-[#2A3312] outline-none transition-colors placeholder:text-[#999D94] focus:border-[#52633D]";

function normalize(value: string) {
  return value.trim().replace(/\s+/g, " ").toLowerCase();
}

export default function ShoppingListManager({
  userId,
  initialItems,
  ingredients,
  initialError,
}: ShoppingListManagerProps) {
  const router = useRouter();
  const requestInProgress = useRef(false);

  const [items, setItems] =
    useState<ShoppingItem[]>(initialItems);

  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");

  const [busy, setBusy] = useState<string | null>(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [nameError, setNameError] = useState("");
  const [amountError, setAmountError] = useState("");

  const pendingItems = items.filter(
    (item) => !item.is_purchased
  );

  const purchasedItems = items.filter(
    (item) => item.is_purchased
  );

  const progress = items.length
    ? Math.round(
        (purchasedItems.length / items.length) * 100
      )
    : 0;

  const disabled = busy !== null || initialError;

  function clearMessages() {
    setError("");
    setSuccess("");
  }

  function startRequest(action: string) {
    if (requestInProgress.current || initialError) {
      return false;
    }

    requestInProgress.current = true;
    setBusy(action);
    clearMessages();

    return true;
  }

  function finishRequest() {
    requestInProgress.current = false;
    setBusy(null);
  }

  // Add an ingredient

  async function addItem(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (disabled) return;

    clearMessages();
    setNameError("");
    setAmountError("");

    const cleanName = name.trim().replace(/\s+/g, " ");
    const cleanAmount = amount.trim();

    let valid = true;

    if (!cleanName) {
      setNameError("Please enter an ingredient name.");
      valid = false;
    } else if (cleanName.length > 80) {
      setNameError(
        "Ingredient name must be up to 80 characters."
      );
      valid = false;
    }

    if (cleanAmount.length > 100) {
      setAmountError(
        "Amount must be up to 100 characters."
      );
      valid = false;
    }

    if (!valid) return;

    const alreadyExists = items.some(
      (item) => normalize(item.name) === normalize(cleanName)
    );

    if (alreadyExists) {
      setNameError(
        "This ingredient is already on your shopping list."
      );
      return;
    }

    const catalogIngredient = ingredients.find(
      (ingredient) =>
        normalize(ingredient.name) === normalize(cleanName)
    );

    if (!startRequest("add")) return;

    try {
      const supabase = createClient();

      const { data, error: insertError } = await supabase
        .from("shopping_list_items")
        .insert({
          user_id: userId,
          ingredient_id: catalogIngredient?.id ?? null,
          name: catalogIngredient?.name ?? cleanName,
          amount_text: cleanAmount || null,
          is_purchased: false,
        })
        .select(itemFields)
        .single();

      if (insertError?.code === "23505") {
        setNameError(
          "This ingredient is already on your shopping list."
        );
        router.refresh();
        return;
      }

      if (insertError || !data) {
        throw insertError ?? new Error("Item was not added.");
      }

      setItems((previous) => [data, ...previous]);

      setName("");
      setAmount("");

      setSuccess(
        `${data.name} added to your shopping list.`
      );

      router.refresh();
    } catch (err) {
      console.error(err);
      setError("Unable to add ingredient. Please try again.");
    } finally {
      finishRequest();
    }
  }

  // Mark as purchased or move back to To buy

  async function togglePurchased(item: ShoppingItem) {
    if (!startRequest(`toggle-${item.id}`)) return;

    try {
      const supabase = createClient();

      const { data, error: updateError } = await supabase
        .from("shopping_list_items")
        .update({
          is_purchased: !item.is_purchased,
        })
        .eq("id", item.id)
        .eq("user_id", userId)
        .select(itemFields)
        .single();

      if (updateError || !data) {
        throw updateError ?? new Error("Item was not updated.");
      }

      setItems((previous) =>
        previous.map((current) =>
          current.id === item.id ? data : current
        )
      );

      router.refresh();
    } catch (err) {
      console.error(err);
      setError("Unable to update ingredient. Please try again.");
    } finally {
      finishRequest();
    }
  }

  // Remove an ingredient

  async function removeItem(id: string) {
    if (!startRequest(`remove-${id}`)) return;

    try {
      const supabase = createClient();

      const { data, error: deleteError } = await supabase
        .from("shopping_list_items")
        .delete()
        .eq("id", id)
        .eq("user_id", userId)
        .select("id");

      if (deleteError || !data?.length) {
        throw deleteError ?? new Error("Item was not removed.");
      }

      setItems((previous) =>
        previous.filter((item) => item.id !== id)
      );

      setSuccess("Ingredient removed from your shopping list.");

      router.refresh();
    } catch (err) {
      console.error(err);
      setError("Unable to remove ingredient. Please try again.");
    } finally {
      finishRequest();
    }
  }

  
  // Move purchased ingredients to My Fridge

  async function movePurchasedItems() {
    if (!purchasedItems.length) return;

    if (!startRequest("move")) return;

    try {
      const supabase = createClient();

      const { data, error: moveError } = await supabase.rpc(
        "move_purchased_shopping_items",
        {
          p_item_ids: purchasedItems.map((item) => item.id),
          p_unit_options: [
            "g",
            "kg",
            "ml",
            "l",
            "pcs",
            "tsp",
            "tbsp",
            "cup",
          ],
        }
      );

      if (moveError) throw moveError;

      if (!data || !Array.isArray(data.moved_ids)) {
        throw new Error("Invalid transfer result.");
      }

      const movedIds = new Set<string>(data.moved_ids);

      const movedCount = movedIds.size;
      const skippedCount = Number(data.skipped_count ?? 0);
      const unparsedCount = Number(data.unparsed_count ?? 0);

      setItems((previous) =>
        previous.filter((item) => !movedIds.has(item.id))
      );

      const messages: string[] = [];

      if (movedCount > 0) {
        messages.push(
          movedCount +
            (movedCount === 1
              ? " ingredient moved to My Fridge."
              : " ingredients moved to My Fridge.")
        );
      }

      if (skippedCount > 0) {
        messages.push(
          skippedCount +
            " already in your fridge and kept on the shopping list."
        );
      }

      if (unparsedCount > 0) {
        messages.push(
          unparsedCount +
            " moved without a quantity. You can edit them in My Fridge."
        );
      }

      if (!messages.length) {
        messages.push(
          "No ingredients were moved. Please refresh your shopping list."
        );
      }

      setSuccess(messages.join(" "));

      router.refresh();
    } catch (err) {
      console.error(err);

      setError(
        "Unable to move purchased ingredients. Please try again."
      );
    } finally {
      finishRequest();
    }
  }

  // Render individual shopping item

  function renderItem(item: ShoppingItem) {
    return (
      <li
        key={item.id}
        className={`flex items-center gap-3 rounded-xl border px-4 py-4 sm:gap-4 ${
          item.is_purchased
            ? "border-[#E2E4DC] bg-[#F1F3EC]"
            : "border-[#E2E4DC] bg-white"
        }`}
      >
        <button
          type="button"
          disabled={disabled}
          aria-pressed={item.is_purchased}
          aria-label={
            item.is_purchased
              ? `Mark ${item.name} as not purchased`
              : `Mark ${item.name} as purchased`
          }
          onClick={() => togglePurchased(item)}
          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border transition-colors disabled:opacity-60 ${
            item.is_purchased
              ? "border-[#52633D] bg-[#52633D] text-white"
              : "border-[#ACB59D] bg-white hover:bg-[#E7EBDD]"
          }`}
        >
          {busy === `toggle-${item.id}` ? (
            <LoaderCircle
              size={15}
              className="animate-spin"
            />
          ) : item.is_purchased ? (
            <Check size={16} />
          ) : null}
        </button>

        <div className="min-w-0 flex-1">
          <p
            className={`break-words font-medium ${
              item.is_purchased
                ? "text-[#777D70] line-through"
                : "text-[#2A3312]"
            }`}
          >
            {item.name}
          </p>

          {item.amount_text && (
            <p className="mt-1 break-words text-sm text-[#777D70]">
              {item.amount_text}
            </p>
          )}
        </div>

        <button
          type="button"
          disabled={disabled}
          onClick={() => removeItem(item.id)}
          aria-label={`Remove ${item.name}`}
          title="Remove ingredient"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#777D70] transition-colors hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
        >
          {busy === `remove-${item.id}` ? (
            <LoaderCircle
              size={18}
              className="animate-spin"
            />
          ) : (
            <Trash2 size={18} />
          )}
        </button>
      </li>
    );
  }

  return (
    <div className="mx-auto max-w-4xl">
      {/* Page header */}

      <Link
        href="/my-fridge"
        className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-[#52633D] hover:text-[#34462E]"
      >
        <ArrowLeft size={17} />
        Back to My Fridge
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-[#2A3312] sm:text-4xl">
            Shopping list
          </h1>

          <p className="mt-2 text-sm text-[#777D70] sm:text-base">
            Keep track of everything you need to buy.
          </p>
        </div>

        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E7EBDD] text-[#52633D]">
          <ShoppingBasket size={27} strokeWidth={1.7} />
        </div>
      </div>

      {initialError ? (
        <div
          role="alert"
          className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          Unable to load your shopping list. Please reload the page.
        </div>
      ) : (
        <>
          {/* Shopping progress */}

          <section className="mt-7 rounded-2xl border border-[#E2E4DC] bg-[#F1F3EC] p-5 sm:p-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="font-semibold text-[#34462E]">
                  Shopping progress
                </h2>

                <p className="mt-1 text-sm text-[#777D70]">
                  {purchasedItems.length} of {items.length} items purchased
                </p>
              </div>

              <span className="text-xl font-semibold text-[#52633D]">
                {progress}%
              </span>
            </div>

            <div
              role="progressbar"
              aria-label="Shopping progress"
              aria-valuenow={progress}
              aria-valuemin={0}
              aria-valuemax={100}
              className="mt-4 h-2 overflow-hidden rounded-full bg-[#DCE2D2]"
            >
              <div
                className="h-full rounded-full bg-[#52633D] transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </section>

          {/* Add ingredient form */}

          <section className="mt-6 rounded-2xl border border-[#E2E4DC] bg-white p-5 sm:p-6">
            <h2 className="text-lg font-semibold text-[#2A3312]">
              Add ingredient
            </h2>

            <form
              noValidate
              onSubmit={addItem}
              className="mt-4 grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-start"
            >
              <div>
                <label
                  htmlFor="shopping-name"
                  className="mb-2 block text-sm font-medium text-[#34462E]"
                >
                  Ingredient
                </label>

                <input
                  id="shopping-name"
                  value={name}
                  disabled={disabled}
                  placeholder="e.g. Tomatoes"
                  aria-invalid={!!nameError}
                  aria-describedby={
                    nameError ? "shopping-name-error" : undefined
                  }
                  onChange={(e) => {
                    setName(e.target.value);
                    setNameError("");
                  }}
                  className={`${inputClass} ${
                    nameError ? "border-red-400" : ""
                  }`}
                />

                {nameError && (
                  <p
                    id="shopping-name-error"
                    role="alert"
                    className="mt-2 text-xs text-red-600"
                  >
                    {nameError}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="shopping-amount"
                  className="mb-2 block text-sm font-medium text-[#34462E]"
                >
                  Amount (optional)
                </label>

                <input
                  id="shopping-amount"
                  value={amount}
                  disabled={disabled}
                  placeholder="e.g. 200 g"
                  aria-invalid={!!amountError}
                  aria-describedby={
                    amountError ? "shopping-amount-error" : undefined
                  }
                  onChange={(e) => {
                    setAmount(e.target.value);
                    setAmountError("");
                  }}
                  className={`${inputClass} ${
                    amountError ? "border-red-400" : ""
                  }`}
                />

                {amountError && (
                  <p
                    id="shopping-amount-error"
                    role="alert"
                    className="mt-2 text-xs text-red-600"
                  >
                    {amountError}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={disabled}
                className="flex items-center justify-center gap-2 rounded-xl bg-[#52633D] px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-[#34462E] disabled:opacity-60 sm:mt-7"
              >
                {busy === "add" ? (
                  <LoaderCircle
                    size={18}
                    className="animate-spin"
                  />
                ) : (
                  <Plus size={18} />
                )}

                Add item
              </button>
            </form>
          </section>

          {/* Feedback messages */}

          {error && (
            <div
              role="alert"
              className="mt-4 flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
            >
              <AlertCircle size={19} className="shrink-0" />
              {error}
            </div>
          )}

          {success && (
            <div
              role="status"
              className="mt-4 flex items-center gap-3 rounded-xl border border-[#DCE2D2] bg-[#E7EBDD] p-4 text-sm text-[#34462E]"
            >
              <CheckCircle2 size={19} className="shrink-0" />
              {success}
            </div>
          )}

          {/* To buy */}

          <section className="mt-8">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-xl font-semibold text-[#2A3312]">
                To buy
              </h2>

              <span className="text-sm text-[#777D70]">
                {pendingItems.length} items
              </span>
            </div>

            {pendingItems.length ? (
              <ul className="space-y-3">
                {pendingItems.map(renderItem)}
              </ul>
            ) : (
              <div className="rounded-xl border border-dashed border-[#D5D9CD] p-7 text-center">
                <ShoppingBasket
                  size={30}
                  strokeWidth={1.5}
                  className="mx-auto text-[#87936D]"
                />

                <p className="mt-3 text-sm text-[#777D70]">
                  {items.length
                    ? "Everything on your list has been purchased."
                    : "Your shopping list is empty."}
                </p>
              </div>
            )}
          </section>

          {/* Purchased ingredients */}

          {purchasedItems.length > 0 && (
            <section className="mt-8">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-xl font-semibold text-[#2A3312]">
                  Purchased
                </h2>

                <span className="text-sm text-[#777D70]">
                  {purchasedItems.length} items
                </span>
              </div>

              <ul className="space-y-3">
                {purchasedItems.map(renderItem)}
              </ul>

              <div className="mt-5 rounded-xl border border-[#DCE2D2] bg-[#F1F3EC] p-4 sm:p-5">
                <button
                  type="button"
                  disabled={disabled}
                  onClick={movePurchasedItems}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#52633D] px-5 py-3.5 text-sm font-medium text-white transition-colors hover:bg-[#34462E] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {busy === "move" ? (
                    <LoaderCircle
                      size={19}
                      className="animate-spin"
                    />
                  ) : (
                    <Refrigerator size={19} />
                  )}

                  {busy === "move"
                    ? "Moving ingredients..."
                    : "Move " +
                      purchasedItems.length +
                      (purchasedItems.length === 1
                        ? " item"
                        : " items") +
                      " to My Fridge"}
                </button>

                <p className="mt-3 text-center text-xs leading-relaxed text-[#777D70]">
                  Purchased ingredients will be moved to
                  your fridge. Existing ingredients will
                  remain on your shopping list.
                </p>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}