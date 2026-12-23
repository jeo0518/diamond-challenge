"use client";

// /account: change name & phone, login email, and password.
import { useState } from "react";
import { Card, Field, SaveButton, SaveStatus, inputClass, useSave } from "@/components/owner/ui";

export function ProfileSection({ name, phone }: { name: string; phone: string | null }) {
  const { save, state } = useSave();
  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    await save("/api/account/profile", "PUT", { name: f.get("name"), phone: String(f.get("phone") ?? "") || undefined });
  }
  return (
    <Card title="Your details">
      <form onSubmit={onSubmit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name">
            <input name="name" defaultValue={name} required maxLength={100} autoComplete="name" className={inputClass} />
          </Field>
          <Field label="Phone (optional)" hint="Restaurants see it on your group orders.">
            <input name="phone" defaultValue={phone ?? ""} type="tel" maxLength={30} autoComplete="tel" className={inputClass} />
          </Field>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <SaveButton saving={state.status === "saving"} />
          <SaveStatus state={state} />
        </div>
      </form>
    </Card>
  );
}

export function EmailSection({ email }: { email: string }) {
  const { save, state } = useSave();
  const [key, setKey] = useState(0); // resets the form after a successful change
  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (await save("/api/account/email", "PUT", { email: f.get("email"), currentPassword: f.get("currentPassword") })) setKey(key + 1);
  }
  return (
    <Card title="Login email">
      <form key={key} onSubmit={onSubmit} className="space-y-4">
        <p className="text-sm text-gray-600">You log in with <b>{email}</b>.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="New email">
            <input name="email" type="email" required autoComplete="email" className={inputClass} />
          </Field>
          <Field label="Current password">
            <input name="currentPassword" type="password" required autoComplete="current-password" className={inputClass} />
          </Field>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <SaveButton saving={state.status === "saving"}>Change email</SaveButton>
          <SaveStatus state={state} />
        </div>
      </form>
    </Card>
  );
}

export function PasswordSection() {
  const { save, state, setError } = useSave();
  const [key, setKey] = useState(0);
  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (f.get("newPassword") !== f.get("confirm")) return setError("The two new passwords don't match.");
    if (await save("/api/account/password", "PUT", { currentPassword: f.get("currentPassword"), newPassword: f.get("newPassword") })) setKey(key + 1);
  }
  return (
    <Card title="Password">
      <form key={key} onSubmit={onSubmit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Current password">
            <input name="currentPassword" type="password" required autoComplete="current-password" className={inputClass} />
          </Field>
          <Field label="New password" hint="At least 8 characters.">
            <input name="newPassword" type="password" required minLength={8} autoComplete="new-password" className={inputClass} />
          </Field>
          <Field label="New password again">
            <input name="confirm" type="password" required minLength={8} autoComplete="new-password" className={inputClass} />
          </Field>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <SaveButton saving={state.status === "saving"}>Change password</SaveButton>
          <SaveStatus state={state} />
        </div>
      </form>
    </Card>
  );
}
