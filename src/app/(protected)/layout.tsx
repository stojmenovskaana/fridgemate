
import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { DM_Sans } from "next/font/google";

import { createClient } from "@/lib/supabase/server";

import Navbar from "@/components/layout/navbar";
import Footer from "@/components/layout/footer";

const dmSans = DM_Sans({
  subsets: ["latin"],
  display: "swap",
});

export default async function ProtectedLayout({
  children,
}: {
  children: ReactNode;
}) {
  const supabase = await createClient();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    redirect("/login");
  }

  const name = user.user_metadata?.full_name;

  const fullName =
    typeof name === "string" && name.trim()
      ? name.trim()
      : "Chef";

  return (
    <div
      className={`${dmSans.className}
      flex min-h-dvh flex-col
      bg-[#FAFAF7] text-[#252820]`}
    >
      <Navbar
        fullName={fullName}
        email={user.email ?? ""}
      />

      <div className="flex-1">
        {children}
      </div>

      <Footer />
    </div>
  );
}
