
"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  User,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  LoaderCircle,
  type LucideIcon,
} from "lucide-react";

import { createClient } from "@/lib/supabase/client";

type FormErrors = {
  fullName?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
};

type RegisterInputProps = {
  id: string;
  label: string;
  type: string;
  value: string;
  placeholder: string;
  autoComplete: string;
  icon: LucideIcon;
  error?: string;
  disabled: boolean;
  onChange: (value: string) => void;
};

function RegisterInput({
  id,
  label,
  type,
  value,
  placeholder,
  autoComplete,
  icon: Icon,
  error,
  disabled,
  onChange,
}: RegisterInputProps) {
  const [showPassword, setShowPassword] = useState(false);

  const isPassword = type === "password";

  return (
    <div>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>

      <div className="relative">
        <Icon
          size={20}
          strokeWidth={1.7}
          aria-hidden="true"
          className="pointer-events-none absolute left-5
          top-1/2 -translate-y-1/2 text-[#52633D]"
        />

        <input
          id={id}
          type={
            isPassword && showPassword ? "text" : type
          }
          value={value}
          placeholder={placeholder}
          autoComplete={autoComplete}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
          required
          aria-invalid={!!error}
          aria-describedby={
            error ? `${id}-error` : undefined
          }
          className={`h-14 w-full rounded-xl border
            bg-transparent pl-14 text-[15px]
            text-[#252820] outline-none
            transition-colors
            placeholder:text-[#777D70]
            disabled:opacity-60
            ${isPassword ? "pr-14" : "pr-5"}
            ${
              error
                ? "border-red-400 focus:border-red-500"
                : "border-[#DDD7C8] focus:border-[#52633D] focus:ring-1 focus:ring-[#52633D]"
            }`}
        />

        {isPassword && (
          <button
            type="button"
            onClick={() =>
              setShowPassword((previous) => !previous)
            }
            disabled={disabled}
            aria-label={
              showPassword
                ? `Hide ${label.toLowerCase()}`
                : `Show ${label.toLowerCase()}`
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
        )}
      </div>

      {error && (
        <p
          id={`${id}-error`}
          className="mt-1.5 pl-1 text-xs text-red-600"
        >
          {error}
        </p>
      )}
    </div>
  );
}

export default function RegisterPage() {
  const router = useRouter();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] =
    useState("");

  const [fieldErrors, setFieldErrors] =
    useState<FormErrors>({});

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const [redirecting, setRedirecting] = useState(false);

  const disabled = loading || redirecting || !!success;

  function clearFieldError(field: keyof FormErrors) {
    setFieldErrors((previous) => ({
      ...previous,
      [field]: undefined,
    }));
  }

  function validateForm() {
    const errors: FormErrors = {};

    if (!fullName.trim()) {
      errors.fullName = "Please enter your full name.";
    }

    if (!email.trim()) {
      errors.email = "Please enter your email address.";
    } else if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ) {
      errors.email = "Please enter a valid email address.";
    }

    if (!password) {
      errors.password = "Please enter a password.";
    } else if (password.length < 8) {
      errors.password =
        "Password must contain at least 8 characters.";
    }

    if (!confirmPassword) {
      errors.confirmPassword =
        "Please confirm your password.";
    } else if (password !== confirmPassword) {
      errors.confirmPassword = "Passwords do not match.";
    }

    setFieldErrors(errors);

    return Object.keys(errors).length === 0;
  }

  async function handleRegister(
    e: FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    if (disabled) return;

    setError("");
    setSuccess("");

    if (!validateForm()) return;

    setLoading(true);

    try {
      const supabase = createClient();

      const { data, error: authError } =
        await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo:
              `${window.location.origin}/auth/confirm`,
            data: {
              full_name: fullName.trim(),
            },
          },
        });

      if (authError) {
        setError(authError.message);
        return;
      }

      setPassword("");
      setConfirmPassword("");

      if (data.session) {
        setRedirecting(true);

        router.replace("/dashboard");
        router.refresh();
      } else {
        setSuccess(
          "Check your email to confirm your account."
        );
      }
    } catch {
      setRedirecting(false);
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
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
          Create your account
        </h1>

        <p className="mt-4 text-sm text-[#777D70]
          sm:text-base">
          Join FridgeMate and start cooking smarter.
        </p>
      </div>

      {/* Registration form */}
      <form
        onSubmit={handleRegister}
        noValidate
        className="space-y-4"
      >
        <RegisterInput
          id="fullName"
          label="Full name"
          type="text"
          value={fullName}
          placeholder="Full name"
          autoComplete="name"
          icon={User}
          error={fieldErrors.fullName}
          disabled={disabled}
          onChange={(value) => {
            setFullName(value);
            clearFieldError("fullName");
            setError("");
          }}
        />

        <RegisterInput
          id="email"
          label="Email address"
          type="email"
          value={email}
          placeholder="Email address"
          autoComplete="email"
          icon={Mail}
          error={fieldErrors.email}
          disabled={disabled}
          onChange={(value) => {
            setEmail(value);
            clearFieldError("email");
            setError("");
          }}
        />

        <RegisterInput
          id="password"
          label="Password"
          type="password"
          value={password}
          placeholder="Password"
          autoComplete="new-password"
          icon={LockKeyhole}
          error={fieldErrors.password}
          disabled={disabled}
          onChange={(value) => {
            setPassword(value);
            clearFieldError("password");
            clearFieldError("confirmPassword");
            setError("");
          }}
        />

        <RegisterInput
          id="confirmPassword"
          label="Confirm password"
          type="password"
          value={confirmPassword}
          placeholder="Confirm password"
          autoComplete="new-password"
          icon={LockKeyhole}
          error={fieldErrors.confirmPassword}
          disabled={disabled}
          onChange={(value) => {
            setConfirmPassword(value);
            clearFieldError("confirmPassword");
            setError("");
          }}
        />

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

        {/* Success message */}
        {success && (
          <div
            role="status"
            className="rounded-xl border border-green-200
            bg-green-50 p-3 text-sm text-green-800"
          >
            {success}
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
          {(loading || redirecting) && (
            <LoaderCircle
              size={20}
              className="animate-spin"
              aria-hidden="true"
            />
          )}

          {redirecting
            ? "Redirecting..."
            : loading
              ? "Creating account..."
              : "Create account"}
        </button>
      </form>

      {/* Login link */}
      <p className="mt-8 text-center text-sm
        text-[#777D70]">
        Already have an account?{" "}

        <Link
          href="/login"
          className="ml-1 font-semibold
          text-[#52633D] underline-offset-4
          hover:underline"
        >
          Sign in
        </Link>
      </p>
    </main>
  );
}
