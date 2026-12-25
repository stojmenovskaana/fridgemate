import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";
import ProfileSettings from "@/components/profile/profile-settings";

export default async function ProfilePage() {
  const supabase = await createClient();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    redirect("/login");
  }

  const { data: preferences, error: preferencesError } =
    await supabase
      .from("user_preferences")
      .select("dietary_preference, allergies, disliked_ingredients")
      .eq("user_id", user.id)
      .maybeSingle();

  const fullName =
    typeof user.user_metadata?.full_name === "string"
      ? user.user_metadata.full_name
      : "";

  if (preferencesError) {
    console.error(
      "Unable to load user preferences:",
      preferencesError.message
    );
  }

  return (
    <main className="mx-auto w-full max-w-[1280px] px-4 py-7 sm:px-6 sm:py-9 lg:px-10">
      <ProfileSettings
        userId={user.id}
        fullName={fullName}
        email={user.email ?? ""}
        initialPreferences={preferences}
        preferencesError={!!preferencesError}
      />
    </main>
  );
}