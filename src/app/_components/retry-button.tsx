"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function RetryButton({ orderId }: { orderId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const handleClick = async () => {
    setLoading(true);
    const res = await fetch(`/api/admin/orders/${orderId}/retry`, {
      method: "POST",
    });
    if (res.ok) {
      router.refresh();
    }
    setLoading(false);
  };

  return (
    <button
      onClick={handleClick}
      disabled={loading}
      className="text-xs px-3 py-1 bg-red-600 text-white rounded hover:bg-red-700 disabled:opacity-50"
    >
      {loading ? "Retrying..." : "Retry"}
    </button>
  );
}
