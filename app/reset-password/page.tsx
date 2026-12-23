import type { Metadata } from "next";
import Link from "next/link";
import { findValidToken } from "@/lib/passwordReset";
import { ResetPasswordForm } from "@/components/account/PasswordForms";

export const metadata: Metadata = { title: "Choose a new password — GroupGrub", robots: { index: false } };

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  const record = token ? await findValidToken(token) : null;

  return (
    <div className="mx-auto max-w-sm space-y-4 rounded-xl border border-gray-100 bg-white p-6 shadow-sm">
      <h1 className="text-2xl font-bold">Choose a new password</h1>
      {record && token ? (
        <>
          <p className="text-sm text-gray-600">For {record.user.email}</p>
          <ResetPasswordForm token={token} />
        </>
      ) : (
        <div className="space-y-3 text-sm">
          <p className="rounded-lg bg-red-50 px-3 py-2 text-red-700">This reset link is invalid, already used, or expired (links last 1 hour).</p>
          <Link href="/forgot-password" className="font-medium text-orange-700 hover:underline">Send me a new link</Link>
        </div>
      )}
    </div>
  );
}
