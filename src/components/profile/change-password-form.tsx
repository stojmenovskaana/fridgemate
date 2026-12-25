"use client";

import { useState } from "react";
import type { FormEvent } from "react";

import {
  LockKeyhole,
  LoaderCircle,
  CheckCircle2,
} from "lucide-react";

import { createClient } from "@/lib/supabase/client";

const inputClass =
  "mt-2 w-full rounded-xl border border-[#DDD7C8] bg-white px-4 py-3 text-sm text-[#34462E] outline-none focus:border-[#52633D]";

export default function ChangePasswordForm({
  userId,
  email,
}: {
  userId: string;
  email: string;
}) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function changePassword(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (saving) return;

    setError("");
    setSuccess("");

    if (!currentPassword) {
      setError("Please enter your current password.");
      return;
    }

    if (newPassword.length < 8) {
      setError("Your new password must contain at least 8 characters.");
      return;
    }

    if (newPassword === currentPassword) {
      setError("Please choose a different password.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSaving(true);

    try {
      const supabase = createClient();

      const { data, error: signInError } =
        await supabase.auth.signInWithPassword({
          email,
          password: currentPassword,
        });

      if (
        signInError ||
        !data.user ||
        data.user.id !== userId
      ) {
        setError("Your current password could not be verified.");
        return;
      }

      const attributes = {
        password: newPassword,
        current_password: currentPassword,
      };

      const { error: updateError } =
        await supabase.auth.updateUser(attributes);

      if (updateError) {
        setError(
          "Unable to change your password. Please check the password requirements and try again."
        );
        return;
      }

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");

      setSuccess("Your password has been changed successfully.");
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="rounded-2xl border border-[#E2E4DC] bg-white p-6">

      <div className="flex items-center gap-3">
        <LockKeyhole
          size={23}
          className="text-[#52633D]"
        />

        <h2 className="text-xl font-semibold text-[#2A3312]">
          Account settings
        </h2>
      </div>

      <p className="mt-3 text-sm text-[#777D70]">
        Keep your account secure by managing your password.
      </p>

      <form
        noValidate
        onSubmit={changePassword}
        className="mt-6"
      >
        <label
          htmlFor="current-password"
          className="text-sm font-medium text-[#34462E]"
        >
          Current password
        </label>

        <input
          id="current-password"
          type="password"
          autoComplete="current-password"
          value={currentPassword}
          disabled={saving}
          onChange={(event) => {
            setCurrentPassword(event.target.value);
            setError("");
            setSuccess("");
          }}
          className={inputClass}
        />

        <label
          htmlFor="new-password"
          className="mt-5 block text-sm font-medium text-[#34462E]"
        >
          New password
        </label>

        <input
          id="new-password"
          type="password"
          autoComplete="new-password"
          value={newPassword}
          disabled={saving}
          onChange={(event) => {
            setNewPassword(event.target.value);
            setError("");
            setSuccess("");
          }}
          className={inputClass}
        />

        <p className="mt-1 text-xs text-[#777D70]">
          At least 8 characters.
        </p>

        <label
          htmlFor="confirm-new-password"
          className="mt-5 block text-sm font-medium text-[#34462E]"
        >
          Confirm new password
        </label>

        <input
          id="confirm-new-password"
          type="password"
          autoComplete="new-password"
          value={confirmPassword}
          disabled={saving}
          onChange={(event) => {
            setConfirmPassword(event.target.value);
            setError("");
            setSuccess("");
          }}
          className={inputClass}
        />

        {error && (
          <p
            role="alert"
            className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
          >
            {error}
          </p>
        )}

        {success && (
          <p
            role="status"
            className="mt-4 flex items-center gap-2 rounded-xl bg-[#E7EBDD] p-3 text-sm text-[#34462E]"
          >
            <CheckCircle2 size={18} />
            {success}
          </p>
        )}

        <button
          type="submit"
          disabled={saving}
          className="mt-6 inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#52633D] px-5 py-3 text-sm font-medium text-white hover:bg-[#34462E] disabled:opacity-50"
        >
          {saving && (
            <LoaderCircle
              size={17}
              className="animate-spin"
            />
          )}

          {saving ? "Updating..." : "Change password"}
        </button>
      </form>
    </section>
  );
}