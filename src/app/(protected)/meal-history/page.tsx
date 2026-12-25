import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";
import MealHistory from "@/components/meals/meal-history";

export default async function MealHistoryPage() {
  const supabase = await createClient();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    redirect("/login");
  }

  return (
    <main className="mx-auto w-full max-w-[1280px] px-4 py-7 sm:px-6 sm:py-9 lg:px-10">
      <MealHistory userId={user.id} />
    </main>
  );
}