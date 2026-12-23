"use client";

// Buttons on /owner/payments.
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Toggle } from "@/components/owner/ui";

export function ConnectStripeButton({ label }: { label: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function connect() {
    setBusy(true);
    setError(null);
    const res = await fetch("/api/owner/stripe/connect", { method: "POST" }).catch(() => null);
    const data = await res?.json().catch(() => ({}));
    if (!res?.ok || !data?.url) {
      setBusy(false);
      return setError(data?.error ?? "Couldn't reach Stripe.");
    }
    window.location.href = data.url; // Stripe's own secure sign-up form
  }
  return (
    <div className="space-y-2">
      <button onClick={connect} disabled={busy} className="rounded-lg bg-indigo-600 px-5 py-2.5 font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">
        {busy ? "Opening Stripe…" : label}
      </button>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    </div>
  );
}

export function OnlinePaymentToggle({ initial }: { initial: boolean }) {
  const router = useRouter();
  const [on, setOn] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  async function change(value: boolean) {
    setOn(value);
    setError(null);
    const res = await fetch("/api/owner/stripe", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ acceptsOnlinePayment: value }),
    }).catch(() => null);
    if (!res?.ok) {
      setOn(!value);
      setError((await res?.json().catch(() => null))?.error ?? "Couldn't save.");
    }
    router.refresh();
  }
  return (
    <div className="space-y-1">
      <Toggle checked={on} onChange={change} label="Take card payments online for new orders" />
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    </div>
  );
}
