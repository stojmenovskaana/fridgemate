
"use client";

import { useState } from "react";
import { LogOut, LoaderCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function LogoutButton() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogout() {
    if (loading) return;

    setLoading(true);
    setError("");

    try {
      const supabase = createClient();

      const { error: authError } =
        await supabase.auth.signOut({
          scope: "local",
        });

      if (authError) {
        setError("Unable to sign out. Please try again.");
        setLoading(false);
        return;
      }

      window.location.replace("/login");
    } catch {
      setError("Something went wrong. Please try again.");
      setLoading(false);
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={handleLogout}
        disabled={loading}
        className="flex cursor-pointer items-center
        justify-center gap-2 rounded-xl
        border border-[#DDD7C8] px-5 py-3
        text-sm font-medium text-[#52633D]
        transition-colors hover:bg-[#E7EBDD]
        disabled:cursor-not-allowed
        disabled:opacity-60"
      >
        {loading ? (
          <LoaderCircle
            size={18}
            className="animate-spin"
            aria-hidden="true"
          />
        ) : (
          <LogOut size={18} aria-hidden="true" />
        )}

        {loading ? "Signing out..." : "Sign out"}
      </button>

      {error && (
        <p role="alert" className="mt-2 text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
