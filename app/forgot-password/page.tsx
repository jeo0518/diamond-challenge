import type { Metadata } from "next";
import Link from "next/link";
import { ForgotPasswordForm } from "@/components/account/PasswordForms";

export const metadata: Metadata = { title: "Forgot password — GroupGrub" };

export default function ForgotPasswordPage() {
  return (
    <div className="mx-auto max-w-sm space-y-4 rounded-xl border border-gray-100 bg-white p-6 shadow-sm">
      <h1 className="text-2xl font-bold">Forgot your password?</h1>
      <p className="text-sm text-gray-600">Works for both customer and restaurant owner accounts.</p>
      <ForgotPasswordForm />
      <p className="text-center text-sm text-gray-600">
        Remembered it? <Link href="/login" className="font-medium text-orange-700 hover:underline">Customer login</Link> ·{" "}
        <Link href="/owner/login" className="font-medium text-orange-700 hover:underline">Owner login</Link>
      </p>
    </div>
  );
}
