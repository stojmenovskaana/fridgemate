
"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  Search,
  ScanLine,
  Plus,
  Check,
  X,
  Trash2,
  Refrigerator,
  LoaderCircle,
  ArrowRight,
  Pencil,
  CalendarDays,
} from "lucide-react";

import { createClient } from "@/lib/supabase/client";
import FridgeScanner from "./fridge-scanner";

type Category = {
  id: string;
  name: string;
  slug: string;
};

type Ingredient = {
  id: string;
  category_id: string;
  name: string;
};

type FridgeItem = {
  id: string;
  ingredient_id: string | null;
  custom_name: string | null;
  quantity: number | null;
  unit: string | null;
  expiration_date: string | null;
};

type FridgeManagerProps = {
  userId: string;
  categories: Category[];
  ingredients: Ingredient[];
  initialItems: FridgeItem[];
  mode: "scan" | "manual";
};

type EditDraft = {
  id: string;
  quantity: string;
  unit: string;
  expirationDate: string;
};

type EditErrors = {
  quantity?: string;
  unit?: string;
  expirationDate?: string;
};

const fridgeItemFields =
  "id, ingredient_id, custom_name, quantity, unit, expiration_date";

const units = [
  "g",
  "kg",
  "ml",
  "l",
  "pcs",
  "tsp",
  "tbsp",
  "cup",
];

const inputClass =
  "w-full min-w-0 rounded-lg border bg-white px-3 py-2.5 text-sm outline-none transition-colors";

const primary =
  "flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#52633D] px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-[#435332] disabled:cursor-not-allowed disabled:opacity-50";

const filterClass = (active: boolean) =>
  `cursor-pointer rounded-full px-4 py-2 text-sm transition-colors ${
    active
      ? "bg-[#52633D] text-white"
      : "bg-[#EEEFE6] text-[#52633D] hover:bg-[#E7EBDD]"
  }`;

const normalize = (name: string) =>
  name.trim().toLowerCase();

export default function FridgeManager({
  userId,
  categories,
  ingredients,
  initialItems,
  mode,
}: FridgeManagerProps) {
  const router = useRouter();

  const [items, setItems] = useState(initialItems);
  const [search, setSearch] = useState("");

  const [activeCategory, setActiveCategory] =
    useState("all");

  const [selected, setSelected] =
    useState<string[]>([]);

  const [customName, setCustomName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [editDraft, setEditDraft] =
    useState<EditDraft | null>(null);

  const [editErrors, setEditErrors] =
    useState<EditErrors>({});

  const existingIds = new Set(
    items.map((item) => item.ingredient_id)
  );

  const filteredIngredients = ingredients.filter(
    (ingredient) =>
      (
        activeCategory === "all" ||
        ingredient.category_id === activeCategory
      ) &&
      normalize(ingredient.name).includes(
        normalize(search)
      )
  );

  function getIngredientName(item: FridgeItem) {
    return (
      item.custom_name ||
      ingredients.find(
        (ingredient) =>
          ingredient.id === item.ingredient_id
      )?.name ||
      "Unknown ingredient"
    );
  }

  function clearMessages() {
    setError("");
    setSuccess("");
  }

  function toggleIngredient(id: string) {
    if (loading || existingIds.has(id)) return;

    clearMessages();

    setSelected((previous) =>
      previous.includes(id)
        ? previous.filter((item) => item !== id)
        : [...previous, id]
    );
  }

  // Shared insertion for manual, custom
  // and AI-detected ingredients.

  async function insertIngredients(
    names: string[]
  ): Promise<number> {
    if (loading) {
      throw new Error(
        "Please wait for the current operation to finish."
      );
    }

    const knownNames = new Set(
      items.map((item) =>
        normalize(getIngredientName(item))
      )
    );

    const rows: {
      user_id: string;
      ingredient_id: string | null;
      custom_name: string | null;
    }[] = [];

    for (const rawName of names) {
      const name = rawName.trim();
      const key = normalize(name);

      if (
        !name ||
        name.length > 80 ||
        knownNames.has(key)
      ) {
        continue;
      }

      const catalogIngredient = ingredients.find(
        (ingredient) =>
          normalize(ingredient.name) === key
      );

      if (
        catalogIngredient &&
        existingIds.has(catalogIngredient.id)
      ) {
        continue;
      }

      rows.push({
        user_id: userId,
        ingredient_id: catalogIngredient?.id ?? null,
        custom_name: catalogIngredient ? null : name,
      });

      knownNames.add(key);
    }

    if (!rows.length) return 0;

    setLoading(true);
    clearMessages();

    try {
      const supabase = createClient();

      const { data, error: insertError } =
        await supabase
          .from("fridge_items")
          .insert(rows)
          .select(fridgeItemFields);

      if (insertError) throw insertError;

      const added: FridgeItem[] = data ?? [];

      setItems((previous) => [
        ...added,
        ...previous,
      ]);

      setSelected((previous) =>
        previous.filter(
          (id) =>
            !added.some(
              (item) => item.ingredient_id === id
            )
        )
      );

      router.refresh();

      return added.length;
    } catch (err) {
      console.error(err);

      throw new Error(
        "Unable to save ingredients. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  // Save manually selected ingredients

  async function saveIngredients() {
    if (loading || !selected.length) return;

    clearMessages();

    try {
      const names = ingredients
        .filter((ingredient) =>
          selected.includes(ingredient.id)
        )
        .map((ingredient) => ingredient.name);

      const count = await insertIngredients(names);

      setSelected([]);

      setSuccess(
        count
          ? `${count} ingredients added to your fridge.`
          : "These ingredients are already in your fridge."
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save ingredients."
      );
    }
  }

  // Add custom ingredient

  async function addCustomIngredient(
    e: FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    if (loading) return;

    clearMessages();

    const name = customName.trim();

    if (!name || name.length > 80) {
      setError(
        "Please enter an ingredient name of up to 80 characters."
      );
      return;
    }

    try {
      const count = await insertIngredients([name]);

      if (!count) {
        setError(
          "This ingredient is already in your fridge."
        );
        return;
      }

      setCustomName("");
      setSuccess(`${name} added to your fridge.`);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to add ingredient."
      );
    }
  }

  // Open edit form

  function startEditing(item: FridgeItem) {
    if (loading) return;

    clearMessages();
    setEditErrors({});

    setEditDraft({
      id: item.id,
      quantity:
        item.quantity === null
          ? ""
          : String(item.quantity),
      unit: item.unit ?? "",
      expirationDate: item.expiration_date ?? "",
    });
  }

  // Close edit form

  function cancelEditing() {
    setEditDraft(null);
    setEditErrors({});
  }

  // Update individual form fields

  function updateEditField(
    field: "quantity" | "unit" | "expirationDate",
    value: string
  ) {
    setEditDraft((previous) =>
      previous
        ? {
            ...previous,
            [field]: value,
          }
        : previous
    );

    setEditErrors((previous) => ({
      ...previous,
      [field]: undefined,
      ...(field === "quantity"
        ? { unit: undefined }
        : {}),
    }));
  }

  // Update ingredient details

  async function updateIngredient(
    e: FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    if (loading || !editDraft) return;

    clearMessages();
    setEditErrors({});

    const validationErrors: EditErrors = {};

    const quantityInput =
      e.currentTarget.elements.namedItem("quantity");

    const expirationInput =
      e.currentTarget.elements.namedItem(
        "expirationDate"
      );

    const quantity =
      editDraft.quantity.trim() === ""
        ? null
        : Number(editDraft.quantity);

    // Quantity validation

    if (
      quantityInput instanceof HTMLInputElement &&
      quantityInput.validity.badInput
    ) {
      validationErrors.quantity =
        "Please enter a valid number.";
    } else if (
      quantity !== null &&
      (
        !Number.isFinite(quantity) ||
        quantity <= 0
      )
    ) {
      validationErrors.quantity =
        "Quantity must be greater than zero.";
    }

    // Unit validation

    if (
      !validationErrors.quantity &&
      quantity !== null &&
      !units.includes(editDraft.unit)
    ) {
      validationErrors.unit =
        "Please select a measurement unit.";
    }

    // Expiration date validation

    if (
      expirationInput instanceof HTMLInputElement &&
      expirationInput.validity.badInput
    ) {
      validationErrors.expirationDate =
        "Please enter a valid date.";
    }

    if (Object.keys(validationErrors).length) {
      setEditErrors(validationErrors);
      return;
    }

    setLoading(true);

    try {
      const supabase = createClient();

      const { data, error: updateError } =
        await supabase
          .from("fridge_items")
          .update({
            quantity,
            unit:
              quantity === null
                ? null
                : editDraft.unit,
            expiration_date:
              editDraft.expirationDate || null,
          })
          .eq("id", editDraft.id)
          .eq("user_id", userId)
          .select(fridgeItemFields)
          .single();

      if (updateError) throw updateError;

      setItems((previous) =>
        previous.map((item) =>
          item.id === data.id ? data : item
        )
      );

      cancelEditing();

      setSuccess(
        "Ingredient updated successfully."
      );

      router.refresh();
    } catch (err) {
      console.error(err);
      setError("Unable to update ingredient.");
    } finally {
      setLoading(false);
    }
  }

  // Remove ingredient

  async function removeIngredient(id: string) {
    if (loading) return;

    setLoading(true);
    clearMessages();

    try {
      const supabase = createClient();

      const { data, error: deleteError } =
        await supabase
          .from("fridge_items")
          .delete()
          .eq("id", id)
          .eq("user_id", userId)
          .select("id");

      if (deleteError) throw deleteError;

      if (!data?.length) {
        throw new Error(
          "Ingredient was not deleted."
        );
      }

      setItems((previous) =>
        previous.filter((item) => item.id !== id)
      );

      if (editDraft?.id === id) {
        cancelEditing();
      }

      setSuccess("Ingredient removed.");

      router.refresh();
    } catch (err) {
      console.error(err);
      setError("Unable to remove ingredient.");
    } finally {
      setLoading(false);
    }
  }

  function formatExpirationDate(date: string) {
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      timeZone: "UTC",
    }).format(new Date(`${date}T00:00:00Z`));
  }

  function fieldClass(message?: string) {
    return `${inputClass} mt-1.5 ${
      message
        ? "border-red-400 focus:border-red-500"
        : "border-[#DDD7C8] focus:border-[#52633D]"
    }`;
  }

  return (
    <div>
      {/* Page heading */}

      <div className="mb-7">
        <h1 className="text-3xl font-semibold tracking-tight text-[#2A3312] sm:text-4xl">
          My Fridge
        </h1>

        <p className="mt-3 text-sm text-[#777D70] sm:text-base">
          Everything you have, all in one place.
        </p>
      </div>

      {/* Main actions */}

      <section className="rounded-2xl bg-[#34462E] p-6 text-white sm:p-8">
        <h2 className="text-2xl font-semibold">
          Fill your fridge
        </h2>

        <p className="mt-3 text-sm text-[#DDE5D5]">
          Scan your fridge or choose ingredients manually.
        </p>

        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
          <Link
            href="/my-fridge?mode=scan"
            className={`flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-medium transition-colors ${
              mode === "scan"
                ? "bg-white text-[#34462E]"
                : "border border-[#A8B596] hover:bg-white/10"
            }`}
          >
            <ScanLine size={20} />
            Scan fridge
          </Link>

          <Link
            href="/my-fridge?mode=manual"
            className={`flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-medium transition-colors ${
              mode === "manual"
                ? "bg-white text-[#34462E]"
                : "border border-[#A8B596] hover:bg-white/10"
            }`}
          >
            <Plus size={20} />
            Choose ingredients
          </Link>
        </div>
      </section>

      {/* Feedback messages */}

      {error && (
        <p
          role="alert"
          className="mt-5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          {error}
        </p>
      )}

      {success && (
        <p
          role="status"
          className="mt-5 rounded-lg border border-[#C8D3BD] bg-[#E7EBDD] p-3 text-sm text-[#34462E]"
        >
          {success}
        </p>
      )}

      <div className="mt-9 grid gap-8 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">

        {/* AI Scanner or manual ingredient selection */}

        {mode === "scan" ? (
          <FridgeScanner
            existingNames={items.map(getIngredientName)}
            disabled={loading}
            onSave={insertIngredients}
          />
        ) : (
          <section className="min-w-0">
            <h2 className="text-xl font-semibold text-[#2A3312] sm:text-2xl">
              Choose ingredients
            </h2>

            {/* Search */}

            <div className="mt-5 flex items-center gap-3 rounded-xl border border-[#DDD7C8] bg-white px-4 py-3">
              <Search
                size={20}
                className="shrink-0 text-[#777D70]"
              />

              <input
                type="search"
                value={search}
                aria-label="Search ingredients"
                placeholder="Search ingredients..."
                onChange={(e) =>
                  setSearch(e.target.value)
                }
                className="min-w-0 flex-1 bg-transparent text-sm outline-none"
              />
            </div>

            {/* Category filters */}

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                aria-pressed={activeCategory === "all"}
                onClick={() => setActiveCategory("all")}
                className={filterClass(
                  activeCategory === "all"
                )}
              >
                All
              </button>

              {categories.map((category) => (
                <button
                  key={category.id}
                  type="button"
                  aria-pressed={
                    activeCategory === category.id
                  }
                  onClick={() =>
                    setActiveCategory(category.id)
                  }
                  className={filterClass(
                    activeCategory === category.id
                  )}
                >
                  {category.name}
                </button>
              ))}
            </div>

            <p className="mt-5 text-xs text-[#777D70]">
              {filteredIngredients.length} ingredients
            </p>

            {/* Ingredients grid */}

            <div className="mt-3 grid max-h-[380px] grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3">
              {filteredIngredients.map((ingredient) => {
                const isSelected = selected.includes(
                  ingredient.id
                );

                const alreadyAdded = existingIds.has(
                  ingredient.id
                );

                return (
                  <button
                    key={ingredient.id}
                    type="button"
                    disabled={loading || alreadyAdded}
                    aria-pressed={
                      isSelected || alreadyAdded
                    }
                    onClick={() =>
                      toggleIngredient(ingredient.id)
                    }
                    className={`flex min-h-12 items-center justify-between gap-2 rounded-lg border px-3 py-3 text-left text-sm transition-colors ${
                      isSelected || alreadyAdded
                        ? "border-[#87936D] bg-[#E7EBDD] text-[#34462E]"
                        : "border-[#E2E4DC] bg-white text-[#454B3E] hover:border-[#87936D]"
                    } ${
                      alreadyAdded
                        ? "opacity-50"
                        : "cursor-pointer"
                    }`}
                  >
                    <span className="min-w-0 break-words">
                      {ingredient.name}
                    </span>

                    {isSelected || alreadyAdded ? (
                      <Check
                        size={16}
                        className="shrink-0 text-[#52633D]"
                      />
                    ) : (
                      <Plus
                        size={16}
                        className="shrink-0 text-[#87936D]"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {!filteredIngredients.length && (
              <p className="py-6 text-sm text-[#777D70]">
                No matching ingredients found.
              </p>
            )}

            {/* Selected ingredients */}

            <div className="mt-6 border-t border-[#E2E4DC] pt-5">
              <p className="text-sm font-medium">
                Selected ingredients ({selected.length})
              </p>

              <div className="mt-3 flex flex-wrap gap-2">
                {selected.map((id) => (
                  <button
                    key={id}
                    type="button"
                    disabled={loading}
                    onClick={() =>
                      toggleIngredient(id)
                    }
                    className="flex cursor-pointer items-center gap-2 rounded-full bg-[#E7EBDD] px-3 py-2 text-xs text-[#52633D]"
                  >
                    {
                      ingredients.find(
                        (ingredient) =>
                          ingredient.id === id
                      )?.name
                    }

                    <X size={14} />
                  </button>
                ))}
              </div>

              <button
                type="button"
                disabled={loading || !selected.length}
                onClick={saveIngredients}
                className={`${primary} mt-4 w-full`}
              >
                {loading ? (
                  <LoaderCircle
                    size={18}
                    className="animate-spin"
                  />
                ) : (
                  <Plus size={18} />
                )}

                Add {selected.length} ingredients
              </button>
            </div>

            {/* Custom ingredients */}

            <div className="mt-7 border-t border-[#E2E4DC] pt-5">
              <h3 className="font-medium">
                Can&apos;t find an ingredient?
              </h3>

              <p className="mt-2 text-sm text-[#777D70]">
                Add your own ingredient manually.
              </p>

              <form
                noValidate
                onSubmit={addCustomIngredient}
                className="mt-3 flex gap-2"
              >
                <input
                  type="text"
                  value={customName}
                  maxLength={80}
                  disabled={loading}
                  aria-label="Custom ingredient name"
                  placeholder="Ingredient name"
                  onChange={(e) =>
                    setCustomName(e.target.value)
                  }
                  className="min-w-0 flex-1 rounded-xl border border-[#DDD7C8] bg-white px-4 py-3 text-sm outline-none focus:border-[#52633D]"
                />

                <button
                  type="submit"
                  disabled={loading || !customName.trim()}
                  className="flex cursor-pointer items-center gap-2 rounded-xl bg-[#E7EBDD] px-4 py-3 text-sm font-medium text-[#34462E] disabled:opacity-50"
                >
                  <Plus size={18} />
                  Add
                </button>
              </form>
            </div>
          </section>
        )}

        {/* Personal fridge inventory */}

        <section className="min-w-0 self-start rounded-2xl border border-[#E2E4DC] bg-white p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <Refrigerator
              size={24}
              className="text-[#52633D]"
            />

            <h2 className="text-xl font-semibold">
              Your ingredients
            </h2>
          </div>

          <p className="mt-2 text-sm text-[#777D70]">
            {items.length} ingredients in your fridge
          </p>

          {!items.length ? (
            <div className="py-12 text-center">
              <Refrigerator
                size={40}
                strokeWidth={1.3}
                className="mx-auto text-[#A8B596]"
              />

              <p className="mt-4 font-medium">
                Your fridge is empty
              </p>

              <p className="mt-2 text-sm text-[#777D70]">
                Add ingredients to get started.
              </p>
            </div>
          ) : (
            <div className="mt-5 max-h-[520px] divide-y divide-[#E2E4DC] overflow-y-auto">
              {items.map((item) => (
                <div key={item.id} className="py-4">

                  {/* Ingredient details */}

                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="break-words text-sm font-medium text-[#34462E]">
                        {getIngredientName(item)}
                      </p>

                      <p className="mt-1 text-xs text-[#777D70]">
                        {item.quantity !== null
                          ? `${item.quantity} ${item.unit ?? ""}`
                          : "Quantity not specified"}
                      </p>

                      {item.expiration_date && (
                        <div className="mt-1.5 flex items-center gap-1.5 text-xs text-[#777D70]">
                          <CalendarDays size={13} />

                          <span>
                            Expires{" "}
                            {formatExpirationDate(
                              item.expiration_date
                            )}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Edit and delete actions */}

                    <div className="flex shrink-0 gap-1">
                      <button
                        type="button"
                        disabled={loading}
                        aria-label={`Edit ${getIngredientName(item)}`}
                        onClick={() =>
                          editDraft?.id === item.id
                            ? cancelEditing()
                            : startEditing(item)
                        }
                        className="cursor-pointer rounded-lg p-2 text-[#777D70] hover:bg-[#E7EBDD] hover:text-[#52633D] disabled:opacity-50"
                      >
                        <Pencil size={16} />
                      </button>

                      <button
                        type="button"
                        disabled={loading}
                        aria-label={`Remove ${getIngredientName(item)}`}
                        onClick={() =>
                          removeIngredient(item.id)
                        }
                        className="cursor-pointer rounded-lg p-2 text-[#777D70] hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  </div>

                  {/* Edit ingredient form */}

                  {editDraft?.id === item.id && (
                    <form
                      noValidate
                      onSubmit={updateIngredient}
                      className="mt-4 rounded-xl bg-[#F0F2E9] p-4"
                    >
                      <h3 className="text-sm font-medium text-[#34462E]">
                        Edit ingredient
                      </h3>

                      <div className="mt-4 grid grid-cols-2 gap-3">

                        {/* Quantity */}

                        <label className="min-w-0 text-xs text-[#777D70]">
                          Quantity

                          <input
                            type="number"
                            name="quantity"
                            min="0"
                            step="any"
                            disabled={loading}
                            placeholder="e.g. 500"
                            value={editDraft.quantity}
                            aria-invalid={
                              !!editErrors.quantity
                            }
                            aria-describedby={
                              editErrors.quantity
                                ? "quantity-error"
                                : undefined
                            }
                            onChange={(e) =>
                              updateEditField(
                                "quantity",
                                e.target.value
                              )
                            }
                            className={fieldClass(
                              editErrors.quantity
                            )}
                          />

                          {editErrors.quantity && (
                            <span
                              id="quantity-error"
                              role="alert"
                              className="mt-1.5 block text-xs leading-relaxed text-red-600"
                            >
                              {editErrors.quantity}
                            </span>
                          )}
                        </label>

                        {/* Unit */}

                        <label className="min-w-0 text-xs text-[#777D70]">
                          Unit

                          <select
                            value={editDraft.unit}
                            disabled={loading}
                            aria-invalid={
                              !!editErrors.unit
                            }
                            aria-describedby={
                              editErrors.unit
                                ? "unit-error"
                                : undefined
                            }
                            onChange={(e) =>
                              updateEditField(
                                "unit",
                                e.target.value
                              )
                            }
                            className={fieldClass(
                              editErrors.unit
                            )}
                          >
                            <option value="">
                              Select unit
                            </option>

                            {units.map((unit) => (
                              <option
                                key={unit}
                                value={unit}
                              >
                                {unit}
                              </option>
                            ))}
                          </select>

                          {editErrors.unit && (
                            <span
                              id="unit-error"
                              role="alert"
                              className="mt-1.5 block text-xs leading-relaxed text-red-600"
                            >
                              {editErrors.unit}
                            </span>
                          )}
                        </label>
                      </div>

                      {/* Expiration date */}

                      <label className="mt-4 block text-xs text-[#777D70]">
                        Expiration date (optional)

                        <input
                          type="date"
                          name="expirationDate"
                          disabled={loading}
                          value={editDraft.expirationDate}
                          aria-invalid={
                            !!editErrors.expirationDate
                          }
                          aria-describedby={
                            editErrors.expirationDate
                              ? "expiration-error"
                              : undefined
                          }
                          onChange={(e) =>
                            updateEditField(
                              "expirationDate",
                              e.target.value
                            )
                          }
                          className={fieldClass(
                            editErrors.expirationDate
                          )}
                        />

                        {editErrors.expirationDate && (
                          <span
                            id="expiration-error"
                            role="alert"
                            className="mt-1.5 block text-xs leading-relaxed text-red-600"
                          >
                            {editErrors.expirationDate}
                          </span>
                        )}
                      </label>

                      {editDraft.expirationDate && (
                        <button
                          type="button"
                          disabled={loading}
                          onClick={() =>
                            updateEditField(
                              "expirationDate",
                              ""
                            )
                          }
                          className="mt-2 cursor-pointer text-xs text-[#777D70] underline"
                        >
                          Clear expiration date
                        </button>
                      )}

                      {/* Form actions */}

                      <div className="mt-4 flex gap-2">
                        <button
                          type="button"
                          disabled={loading}
                          onClick={cancelEditing}
                          className="flex-1 cursor-pointer rounded-lg border border-[#C8D3BD] px-3 py-2.5 text-sm text-[#52633D]"
                        >
                          Cancel
                        </button>

                        <button
                          type="submit"
                          disabled={loading}
                          className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#52633D] px-3 py-2.5 text-sm font-medium text-white hover:bg-[#435332] disabled:opacity-50"
                        >
                          {loading && (
                            <LoaderCircle
                              size={15}
                              className="animate-spin"
                            />
                          )}

                          Save
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Discover recipes */}

          <Link
            href="/recipes"
            className="mt-5 flex items-center justify-center gap-2 rounded-xl border border-[#52633D] px-4 py-3 text-sm font-medium text-[#52633D] transition-colors hover:bg-[#E7EBDD]"
          >
            Discover recipes
            <ArrowRight size={17} />
          </Link>
        </section>
      </div>
    </div>
  );
}
