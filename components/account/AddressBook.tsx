"use client";

// Saved delivery addresses on /account (customers).
import { Card, Field, SaveButton, SaveStatus, inputClass, useSave } from "@/components/owner/ui";
import { useState } from "react";

type Address = { id: string; label: string; address: string; zip: string | null };

export default function AddressBook({ addresses, max }: { addresses: Address[]; max: number }) {
  const { save, state } = useSave();
  const [key, setKey] = useState(0);

  async function add(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (await save("/api/addresses", "POST", { label: f.get("label"), address: f.get("address"), zip: String(f.get("zip") ?? "") || undefined })) setKey(key + 1);
  }

  return (
    <Card title="Saved delivery addresses">
      {addresses.length === 0 ? (
        <p className="text-sm text-gray-500">None yet. Save places you order to often, like your school.</p>
      ) : (
        <ul className="divide-y divide-gray-100" data-testid="address-list">
          {addresses.map((a) => (
            <li key={a.id} className="flex items-start justify-between gap-3 py-2 text-sm">
              <div className="min-w-0">
                <p className="font-medium">{a.label}</p>
                <p className="text-gray-600">{a.address}{a.zip ? ` · ${a.zip}` : ""}</p>
              </div>
              <button
                onClick={() => confirm(`Delete "${a.label}"?`) && save(`/api/addresses/${a.id}`, "DELETE")}
                className="shrink-0 text-xs text-red-600 hover:underline"
              >
                Delete
              </button>
            </li>
          ))}
        </ul>
      )}
      {addresses.length < max && (
        <form key={key} onSubmit={add} className="space-y-3 border-t border-gray-100 pt-3">
          <div className="grid gap-3 sm:grid-cols-[140px_1fr_110px]">
            <Field label="Name">
              <input name="label" required maxLength={40} placeholder="School" className={inputClass} />
            </Field>
            <Field label="Address">
              <input name="address" required maxLength={200} placeholder="1 School Rd, band room door" className={inputClass} />
            </Field>
            <Field label="ZIP">
              <input name="zip" maxLength={10} inputMode="numeric" placeholder="78701" className={inputClass} />
            </Field>
          </div>
          <SaveButton saving={state.status === "saving"}>Save address</SaveButton>
        </form>
      )}
      <SaveStatus state={state} />
    </Card>
  );
}
