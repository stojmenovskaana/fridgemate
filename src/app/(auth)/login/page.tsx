
"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  LoaderCircle,
} from "lucide-react";

import { createClient } from "@/lib/supabase/client";

type FormErrors = {
  email?: string;
  password?: string;
};

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [fieldErrors, setFieldErrors] =
    useState<FormErrors>({});

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [redirecting, setRedirecting] = useState(false);

  const disabled = loading || redirecting;

  function clearFieldError(field: keyof FormErrors) {
    setFieldErrors((previous) => ({
      ...previous,
      [field]: undefined,
    }));
  }

  function validateForm() {
    const errors: FormErrors = {};

    if (!email.trim()) {
      errors.email = "Please enter your email address.";
    } else if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ) {
      errors.email = "Please enter a valid email address.";
    }

    if (!password) {
      errors.password = "Please enter your password.";
    }

    setFieldErrors(errors);

    return Object.keys(errors).length === 0;
  }

  async function handleLogin(
    e: FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    if (disabled) return;

    setError("");

    if (!validateForm()) return;

    setLoading(true);

    try {
      const supabase = createClient();

      const { data, error: authError } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

      if (authError) {
        if (authError.code === "invalid_credentials") {
          setError("Incorrect email or password.");
        } else if (
          authError.code === "email_not_confirmed"
        ) {
          setError(
            "Please confirm your email before signing in."
          );
        } else {
          setError(
            "Unable to sign in. Please try again."
          );
        }

        return;
      }

      if (data.session) {
        setRedirecting(true);
        setPassword("");

        router.replace("/dashboard");
        router.refresh();
      } else {
        setError("Unable to establish a session.");
      }
    } catch {
      setRedirecting(false);
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function inputStyle(hasError: boolean) {
    return `h-14 w-full rounded-xl border
      bg-transparent pl-14 pr-14 text-[15px]
      text-[#252820] outline-none
      transition-colors
      placeholder:text-[#777D70]
      disabled:opacity-60
      ${
        hasError
          ? "border-red-400 focus:border-red-500"
          : "border-[#DDD7C8] focus:border-[#52633D] focus:ring-1 focus:ring-[#52633D]"
      }`;
  }

  return (
    <main className="w-full max-w-[520px]">
      {/* Heading */}
      <div className="mb-10 text-center">
        <h1
          className="text-4xl font-semibold
          leading-tight tracking-[-0.04em]
          text-[#2A3312] sm:text-5xl"
          style={{
            fontFamily: "var(--font-auth-heading)",
          }}
        >
          Welcome back
        </h1>

        <p className="mt-4 text-sm text-[#777D70]
          sm:text-base">
          Sign in and let&apos;s get cooking.
        </p>
      </div>

      {/* Login form */}
      <form
        onSubmit={handleLogin}
        noValidate
        className="space-y-4"
      >
        {/* Email */}
        <div>
          <label htmlFor="email" className="sr-only">
            Email address
          </label>

          <div className="relative">
            <Mail
              size={20}
              strokeWidth={1.7}
              aria-hidden="true"
              className="pointer-events-none absolute
              left-5 top-1/2 -translate-y-1/2
              text-[#52633D]"
            />

            <input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="Email address"
              value={email}
              disabled={disabled}
              required
              aria-invalid={!!fieldErrors.email}
              aria-describedby={
                fieldErrors.email
                  ? "email-error"
                  : undefined
              }
              onChange={(e) => {
                setEmail(e.target.value);
                clearFieldError("email");
                setError("");
              }}
              className={inputStyle(!!fieldErrors.email)}
            />
          </div>

          {fieldErrors.email && (
            <p
              id="email-error"
              className="mt-1.5 pl-1 text-xs text-red-600"
            >
              {fieldErrors.email}
            </p>
          )}
        </div>

        {/* Password */}
        <div>
          <label htmlFor="password" className="sr-only">
            Password
          </label>

          <div className="relative">
            <LockKeyhole
              size={20}
              strokeWidth={1.7}
              aria-hidden="true"
              className="pointer-events-none absolute
              left-5 top-1/2 -translate-y-1/2
              text-[#52633D]"
            />

            <input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Password"
              value={password}
              disabled={disabled}
              required
              aria-invalid={!!fieldErrors.password}
              aria-describedby={
                fieldErrors.password
                  ? "password-error"
                  : undefined
              }
              onChange={(e) => {
                setPassword(e.target.value);
                clearFieldError("password");
                setError("");
              }}
              className={inputStyle(!!fieldErrors.password)}
            />

            <button
              type="button"
              disabled={disabled}
              onClick={() =>
                setShowPassword((previous) => !previous)
              }
              aria-label={
                showPassword
                  ? "Hide password"
                  : "Show password"
              }
              className="absolute right-4 top-1/2
              -translate-y-1/2 cursor-pointer
              rounded-md p-1 text-[#777D70]
              hover:text-[#52633D]
              focus-visible:outline-2
              focus-visible:outline-[#52633D]"
            >
              {showPassword ? (
                <EyeOff size={20} strokeWidth={1.7} />
              ) : (
                <Eye size={20} strokeWidth={1.7} />
              )}
            </button>
          </div>

          {fieldErrors.password && (
            <p
              id="password-error"
              className="mt-1.5 pl-1 text-xs text-red-600"
            >
              {fieldErrors.password}
            </p>
          )}
        </div>

        {/* Error message */}
        {error && (
          <div
            role="alert"
            className="rounded-xl border border-red-200
            bg-red-50 p-3 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        {/* Submit button */}
        <button
          type="submit"
          disabled={disabled}
          className="mt-5 flex h-14 w-full
          cursor-pointer items-center justify-center
          gap-2 rounded-xl bg-[#52633D]
          text-base font-semibold text-white
          transition-colors hover:bg-[#435332]
          focus-visible:outline-2
          focus-visible:outline-offset-2
          focus-visible:outline-[#52633D]
          disabled:cursor-not-allowed
          disabled:opacity-60"
        >
          {disabled && (
            <LoaderCircle
              size={20}
              className="animate-spin"
              aria-hidden="true"
            />
          )}

          {redirecting
            ? "Redirecting..."
            : loading
              ? "Signing in..."
              : "Sign in"}
        </button>
      </form>

      {/* Register link */}
      <p className="mt-8 text-center text-sm
        text-[#777D70]">
        Don&apos;t have an account?{" "}

        <Link
          href="/register"
          className="ml-1 font-semibold
          text-[#52633D] underline-offset-4
          hover:underline"
        >
          Create account
        </Link>
      </p>
    </main>
  );
}
