// /account — settings for any logged-in user (customer or restaurant owner).
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { EmailSection, PasswordSection, ProfileSection } from "@/components/account/AccountForms";
import AddressBook from "@/components/account/AddressBook";
import { MAX_SAVED_ADDRESSES } from "@/lib/validation/address";

export const metadata: Metadata = { title: "Account — GroupGrub" };

export default async function AccountPage() {
  const me = await getCurrentUser();
  if (!me) redirect("/login?callbackUrl=%2Faccount");
  const user = await prisma.user.findUniqueOrThrow({ where: { id: me.id }, select: { name: true, phone: true, email: true, role: true } });

  const addresses =
    user.role === "CUSTOMER"
      ? await prisma.savedAddress.findMany({ where: { userId: me.id }, orderBy: { createdAt: "asc" }, select: { id: true, label: true, address: true, zip: true } })
      : [];

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Account</h1>
        <p className="text-sm text-gray-500">{user.role === "OWNER" ? "Restaurant owner account" : "Customer account"}</p>
      </div>
      <ProfileSection name={user.name} phone={user.phone} />
      {user.role === "CUSTOMER" && <AddressBook addresses={addresses} max={MAX_SAVED_ADDRESSES} />}
      <EmailSection email={user.email} />
      <PasswordSection />
    </div>
  );
}
