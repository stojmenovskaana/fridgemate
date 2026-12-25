import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

import ShoppingListManager from "@/components/shopping/shopping-list-manager";

export default async function ShoppingListPage() {
  const supabase = await createClient();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    redirect("/login");
  }

  const [shoppingResult, ingredientsResult] =
    await Promise.all([
      supabase
        .from("shopping_list_items")
        .select(
          "id, ingredient_id, name, amount_text, is_purchased, created_at"
        )
        .eq("user_id", user.id)
        .order("created_at", { ascending: false }),

      supabase
        .from("ingredients")
        .select("id, name")
        .order("name"),
    ]);

  return (
    <main className="mx-auto w-full max-w-[1280px] px-4 py-7 sm:px-6 sm:py-9 lg:px-10">
      <ShoppingListManager
        key={user.id}
        userId={user.id}
        initialItems={shoppingResult.data ?? []}
        ingredients={ingredientsResult.data ?? []}
        initialError={
          !!shoppingResult.error ||
          !!ingredientsResult.error
        }
      />
    </main>
  );
}