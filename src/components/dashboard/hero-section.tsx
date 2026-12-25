
import Link from "next/link";
import {
  Search,
  ArrowRight,
  ScanLine,
  Plus,
} from "lucide-react";

type HeroSectionProps = {
  firstName: string;
};

export default function HeroSection({
  firstName,
}: HeroSectionProps) {
  return (
    <section
      className="rounded-2xl bg-[#34462E]
      px-6 py-7 text-white sm:p-9"
    >
      {/* Welcome message */}
      <p className="text-base text-[#C8D3BD]">
        Welcome back, {firstName}
      </p>

      <h1
        className="mt-4 text-3xl font-semibold
        tracking-tight sm:text-4xl"
      >
        What are we cooking today?
      </h1>

      <p
        className="mt-4 text-sm leading-relaxed
        text-[#DDE5D5] sm:text-base"
      >
        Find your next meal with ingredients
        you already have.
      </p>

      {/* Search bar */}
      <form
        action="/recipes"
        method="get"
        className="relative mt-6 flex min-h-16
        items-center gap-3 rounded-xl
        bg-white px-4 py-3"
      >
        <Search
          size={21}
          strokeWidth={1.8}
          className="shrink-0 text-[#777D70]"
          aria-hidden="true"
        />

        <label htmlFor="recipe-search" className="sr-only">
          Search recipes or ingredients
        </label>

        <input
          id="recipe-search"
          name="q"
          type="search"
          placeholder="Search recipes or ingredients..."
          autoComplete="off"
          required
          maxLength={150}
          className="min-w-0 flex-1 bg-transparent
          text-sm text-[#252820] outline-none
          placeholder:text-[#777D70] sm:text-base"
        />

        <button
          type="submit"
          aria-label="Search recipes"
          className="flex h-10 w-10 shrink-0
          cursor-pointer items-center justify-center
          rounded-lg bg-[#E7EBDD] text-[#34462E]
          transition-colors hover:bg-[#D5DEC7]
          focus-visible:outline-2
          focus-visible:outline-[#52633D]"
        >
          <ArrowRight size={20} />
        </button>
      </form>

      {/* Main actions */}
      <div
        className="mt-4 flex flex-col gap-3
        sm:flex-row"
      >
        <Link
          href="/my-fridge?mode=scan"
          className="flex min-h-14 items-center
          justify-center gap-3 rounded-xl
          bg-white px-5 py-3 text-sm
          font-medium text-[#34462E]
          transition-colors hover:bg-[#E7EBDD]
          sm:text-base"
        >
          <ScanLine size={21} strokeWidth={1.8} />
          Scan fridge
        </Link>

        <Link
          href="/my-fridge?mode=manual"
          className="flex min-h-14 items-center
          justify-center gap-3 rounded-xl
          border border-[#A8B596] px-5 py-3
          text-sm font-medium text-white
          transition-colors hover:bg-white/10
          sm:text-base"
        >
          <Plus size={21} strokeWidth={1.8} />
          Choose ingredients
        </Link>
      </div>
    </section>
  );
}
