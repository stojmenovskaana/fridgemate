
import Image from "next/image";
import { DM_Sans, Playfair_Display } from "next/font/google";
import type { ReactNode } from "react";

const dmSans = DM_Sans({
  subsets: ["latin"],
  display: "swap",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-auth-heading",
  display: "swap",
});

function BotanicalBranch({
  className,
}: {
  className: string;
}) {
  return (
    <svg
      viewBox="0 0 280 320"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M-20 0 Q100 80 220 300"
        stroke="#87936D"
        strokeWidth="1.5"
        strokeLinecap="round"
      />

      <g
        fill="#A8B596"
        fillOpacity="0.25"
        stroke="#87936D"
        strokeWidth="1"
      >
        <path d="M35 44 Q25 95 65 125 Q75 80 35 44Z" />

        <path d="M55 65 Q105 25 155 48 Q110 85 55 65Z" />

        <path d="M91 108 Q65 165 112 200 Q130 150 91 108Z" />

        <path d="M115 143 Q160 95 210 115 Q170 158 115 143Z" />

        <path d="M151 193 Q130 245 175 275 Q190 227 151 193Z" />

        <path d="M174 230 Q215 185 260 205 Q235 245 174 230Z" />
      </g>
    </svg>
  );
}

export default function AuthLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div
      className={`${dmSans.className} ${playfair.variable}
        grid min-h-dvh bg-[#FAF7F2]
        lg:grid-cols-[41%_59%]`}
    >
      {/* Branding panel */}
      <aside
        className="relative flex flex-col items-center
        justify-center overflow-hidden bg-[#F5F1E9]
        px-8 py-12 lg:min-h-dvh lg:py-16"
      >
        {/* Top-left botanical decoration */}
        <BotanicalBranch
          className="pointer-events-none absolute
          -left-8 -top-12 hidden w-[280px]
          opacity-50 lg:block"
        />

        {/* Bottom-right botanical decoration */}
        <BotanicalBranch
          className="pointer-events-none absolute
          -bottom-12 -right-8 hidden w-[280px]
          rotate-180 opacity-50 lg:block"
        />

        {/* Logo and slogan */}
        <div
          className="relative z-10 flex w-full
          flex-col items-center"
        >
          <Image
            src="/images/fridgemate-logo.png"
            alt="FridgeMate"
            width={1050}
            height={250}
            className="h-auto w-full max-w-[240px]
            lg:max-w-[370px]"
            priority
          />

          <p
            className="mt-5 text-center text-base
            font-normal tracking-wide
            text-[#68755A] lg:text-lg"
          >
            Cook with what you have.
          </p>
        </div>
      </aside>

      {/* Authentication form */}
      <div
        className="flex items-center justify-center
        px-6 py-10 sm:px-12 lg:px-16 lg:py-16"
      >
        {children}
      </div>
    </div>
  );
}
