"use client";

// Forms for "Forgot password?" and "Choose a new password".
import { useState } from "react";
import Link from "next/link";
import { useHydrated } from "@/components/useHydrated";

const input = "w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-200";
const button = "w-full rounded-lg bg-orange-600 px-4 py-2.5 font-semibold text-white hover:bg-orange-700 disabled:opacity-60";

async function post(url: string, body: unknown) {
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
  const data = await res?.json().catch(() => ({}));
  return { ok: Boolean(res?.ok), data: data ?? {} };
}

export function ForgotPasswordForm() {
  const hydrated = useHydrated();
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { ok, data } = await post("/api/password/forgot", { email: new FormData(e.currentTarget).get("email") });
    setBusy(false);
    if (!ok) return setError(data.error ?? "Something went wrong. Please try again.");
    setSent(true);
  }

  if (sent) {
    return (
      <div role="status" className="space-y-2 rounded-lg bg-green-50 p-4 text-sm text-green-900">
        <p className="font-semibold">Check your email.</p>
        <p>If an account uses that address, we sent a link to choose a new password. It works for 1 hour. Check your spam folder too.</p>
      </div>
    );
  }
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <label className="block">
        <span className="mb-1 block text-sm font-medium">Your account&apos;s email</span>
        <input name="email" type="email" required autoComplete="email" className={input} />
      </label>
      {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      <button disabled={busy || !hydrated} className={button}>{busy ? "Sending…" : "Email me a reset link"}</button>
    </form>
  );
}

export function ResetPasswordForm({ token }: { token: string }) {
  const hydrated = useHydrated();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [doneRole, setDoneRole] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const password = String(form.get("password") ?? "");
    if (password !== String(form.get("confirm") ?? "")) return setError("The two passwords don't match.");
    setBusy(true);
    setError(null);
    const { ok, data } = await post("/api/password/reset", { token, password });
    setBusy(false);
    if (!ok) return setError(data.error ?? "Something went wrong. Please try again.");
    setDoneRole(data.role);
  }

  if (doneRole) {
    return (
      <div role="status" className="space-y-3 rounded-lg bg-green-50 p-4 text-sm text-green-900">
        <p className="font-semibold">Your password was changed.</p>
        <Link href={doneRole === "OWNER" ? "/owner/login" : "/login"} className="inline-block rounded-lg bg-orange-600 px-4 py-2 font-semibold text-white hover:bg-orange-700">
          Log in
        </Link>
      </div>
    );
  }
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <label className="block">
        <span className="mb-1 block text-sm font-medium">New password</span>
        <input name="password" type="password" required minLength={8} autoComplete="new-password" className={input} />
        <span className="mt-1 block text-xs text-gray-500">At least 8 characters.</span>
      </label>
      <label className="block">
        <span className="mb-1 block text-sm font-medium">Type it again</span>
        <input name="confirm" type="password" required minLength={8} autoComplete="new-password" className={input} />
      </label>
      {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      <button disabled={busy || !hydrated} className={button}>{busy ? "Saving…" : "Save new password"}</button>
    </form>
  );
}
