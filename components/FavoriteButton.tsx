"use client";

// ☆ / ★ toggle for a restaurant (customers).
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function FavoriteButton({ restaurantId, initial }: { restaurantId: string; initial: boolean }) {
  const router = useRouter();
  const [favorite, setFavorite] = useState(initial);
  const [busy, setBusy] = useState(false);

  async function toggle() {
    setBusy(true);
    const next = !favorite;
    setFavorite(next); // show it right away; undo if the server says no
    const res = await fetch(`/api/favorites/${restaurantId}`, { method: next ? "PUT" : "DELETE" }).catch(() => null);
    if (!res?.ok) setFavorite(!next);
    setBusy(false);
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={busy}
      aria-pressed={favorite}
      className={`rounded-lg border px-3 py-1.5 text-sm font-semibold disabled:opacity-60 ${
        favorite ? "border-amber-300 bg-amber-50 text-amber-800" : "border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
      }`}
    >
      {favorite ? "★ Favorite" : "☆ Add to favorites"}
    </button>
  );
}
