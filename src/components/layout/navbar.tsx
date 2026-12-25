
"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChevronDown,
  Menu,
  X,
  UserRound,
} from "lucide-react";

import LogoutButton from "@/components/auth/logout-button";

const navigation = [
  {
    label: "Home",
    href: "/dashboard",
    enabled: true,
  },
  {
    label: "My Fridge",
    href: "/my-fridge",
    enabled: true,
  },
  {
    label: "Recipes",
    href: "/recipes",
    enabled: true,
  },
  {
    label: "Nutrition",
    href: "/nutrition",
    enabled: true,
  },
  {
    label: "Meal History",
    href: "/meal-history",
    enabled: true,
  },
];

type NavbarProps = {
  fullName: string;
  email: string;
};

export default function Navbar({
  fullName,
  email,
}: NavbarProps) {
  const pathname = usePathname();

  const [mobileMenuOpen, setMobileMenuOpen] =
    useState(false);

  const initial =
    fullName.trim().charAt(0).toUpperCase() ||
    email.charAt(0).toUpperCase() ||
    "U";

  function renderNavigation() {
    return navigation.map((item) => {
      const isActive =
        pathname === item.href ||
        pathname.startsWith(`${item.href}/`);

      const className = `rounded-lg px-4 py-2.5
        text-sm font-medium whitespace-nowrap
        transition-colors ${
          isActive
            ? "bg-[#E7EBDD] text-[#34462E]"
            : "text-[#454B3E] hover:bg-[#F0F1E9]"
        }`;

      if (!item.enabled) {
        return (
          <span
            key={item.href}
            aria-disabled="true"
            title="Coming soon"
            className={`${className} cursor-default`}
          >
            {item.label}
          </span>
        );
      }

      return (
        <Link
          key={item.href}
          href={item.href}
          className={className}
          aria-current={isActive ? "page" : undefined}
          onClick={() => setMobileMenuOpen(false)}
        >
          {item.label}
        </Link>
      );
    });
  }

  return (
    <header
      className="relative z-50 border-b
      border-[#E2E4DC] bg-[#FAFAF7]"
    >
      <div
        className="mx-auto flex h-20 max-w-[1280px]
        items-center justify-between gap-6
        px-6 lg:px-10"
      >
        {/* Logo */}
        <Link
          href="/dashboard"
          className="shrink-0"
          aria-label="FridgeMate home"
        >
          <Image
            src="/images/fridgemate-logo.png"
            alt="FridgeMate"
            width={220}
            height={53}
            className="h-auto w-40 lg:w-48"
            priority
          />
        </Link>

        {/* Desktop navigation */}
        <nav
          aria-label="Main navigation"
          className="hidden items-center gap-1 lg:flex"
        >
          {renderNavigation()}
        </nav>

        <div className="flex items-center gap-4">
          {/* Profile dropdown */}
          <details className="group relative">
            <summary
              className="flex cursor-pointer list-none
              items-center gap-2 rounded-lg p-1
              [&::-webkit-details-marker]:hidden"
              aria-label="Account menu"
            >
              <span
                className="flex h-10 w-10 items-center
                justify-center rounded-full
                bg-[#E7EBDD] text-sm font-semibold
                text-[#34462E]"
              >
                {initial}
              </span>

              <ChevronDown
                size={16}
                className="text-[#52633D]
                transition-transform
                group-open:rotate-180"
              />
            </summary>

            <div
              className="absolute right-0 top-full
              mt-3 w-64 rounded-xl border
              border-[#E2E4DC] bg-white p-3
              shadow-lg"
            >
              <div className="px-3 py-3">
                <p
                  className="truncate text-sm
                  font-semibold text-[#252820]"
                >
                  {fullName}
                </p>

                <p
                  className="mt-1 truncate text-xs
                  text-[#777D70]"
                >
                  {email}
                </p>
              </div>

              <div className="my-2 border-t border-[#E2E4DC]" />

              <Link
                href="/profile"
                aria-current={pathname === "/profile" ? "page" : undefined}
                onClick={(event) => {
                  const menu = event.currentTarget.closest("details");
                  if (menu) menu.open = false;
                }}
                className="flex items-center gap-3 rounded-lg
                px-3 py-3 text-sm text-[#52633D]
                transition-colors hover:bg-[#E7EBDD]"
              >
                <UserRound size={17} />
                My profile
              </Link>

              <div className="mt-2">
                <LogoutButton />
              </div>
            </div>
          </details>

          {/* Mobile menu button */}
          <button
            type="button"
            onClick={() =>
              setMobileMenuOpen((previous) => !previous)
            }
            aria-label={
              mobileMenuOpen
                ? "Close navigation"
                : "Open navigation"
            }
            aria-expanded={mobileMenuOpen}
            className="rounded-lg p-2
            text-[#34462E] hover:bg-[#E7EBDD]
            lg:hidden"
          >
            {mobileMenuOpen ? (
              <X size={24} />
            ) : (
              <Menu size={24} />
            )}
          </button>
        </div>
      </div>

      {/* Mobile navigation */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="flex flex-col gap-1 border-t
          border-[#E2E4DC] px-6 py-4 lg:hidden"
        >
          {renderNavigation()}
        </nav>
      )}
    </header>
  );
}
