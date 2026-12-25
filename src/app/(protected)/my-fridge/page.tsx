
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";
import FridgeManager from "@/components/fridge/fridge-manager";

type MyFridgePageProps = {
  searchParams: Promise<{
    mode?: string | string[];
  }>;
};

export default async function MyFridgePage({
  searchParams,
}: MyFridgePageProps) {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/login");
  }

  const params = await searchParams;

  const [
    categoriesResult,
    ingredientsResult,
    fridgeResult,
  ] = await Promise.all([
    supabase
      .from("ingredient_categories")
      .select("id, name, slug")
      .order("name"),

    supabase
      .from("ingredients")
      .select("id, category_id, name")
      .order("name"),

    supabase
      .from("fridge_items")
      .select(`
        id,
        ingredient_id,
        custom_name,
        quantity,
        unit,
        expiration_date
      `)
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
  ]);

  const databaseError =
    categoriesResult.error ||
    ingredientsResult.error ||
    fridgeResult.error;

  if (databaseError) {
    console.error(
      "Unable to load fridge:",
      databaseError.message
    );

    return (
      <main className="mx-auto max-w-[1280px] px-6 py-10">
        <h1 className="text-3xl font-semibold">
          My Fridge
        </h1>

        <p
          role="alert"
          className="mt-5 rounded-xl border
          border-red-200 bg-red-50 p-4 text-red-700"
        >
          Unable to load your fridge.
          Please refresh and try again.
        </p>
      </main>
    );
  }

  return (
    <main
      className="mx-auto w-full max-w-[1280px]
      px-4 py-7 sm:px-6 sm:py-9 lg:px-10"
    >
      <FridgeManager
        key={user.id}
        userId={user.id}
        categories={categoriesResult.data ?? []}
        ingredients={ingredientsResult.data ?? []}
        initialItems={fridgeResult.data ?? []}
        mode={params.mode === "scan" ? "scan" : "manual"}
      />
    </main>
  );
}
