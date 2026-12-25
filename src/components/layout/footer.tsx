
import Image from "next/image";
import Link from "next/link";

const footerLinks = [
  "About",
  "Help & Support",
  "Privacy",
];

export default function Footer() {
  return (
    <footer
      className="border-t border-[#E2E4DC]
      bg-[#EEEFE6]"
    >
      <div
        className="mx-auto max-w-[1280px]
        px-6 py-8 lg:px-10"
      >
        <div
          className="flex flex-col gap-6
          sm:flex-row sm:items-center
          sm:justify-between"
        >
          {/* Brand */}
          <div>
            <Link href="/dashboard">
              <Image
                src="/images/fridgemate-logo.png"
                alt="FridgeMate"
                width={220}
                height={53}
                className="h-auto w-36"
              />
            </Link>

            <p className="mt-3 text-sm text-[#777D70]">
              Cook with what you have.
            </p>
          </div>

          {/* Footer navigation */}
          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center
            gap-x-6 gap-y-3"
          >
            {footerLinks.map((label) => (
              <span
                key={label}
                aria-disabled="true"
                title="Coming soon"
                className="text-sm text-[#52633D]"
              >
                {label}
              </span>
            ))}
          </nav>
        </div>

        <div
          className="mt-7 border-t border-[#DCDDD3]
          pt-5"
        >
          <p className="text-xs text-[#777D70]">
            © {new Date().getFullYear()} FridgeMate.
            All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
