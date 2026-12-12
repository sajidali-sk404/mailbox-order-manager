"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function NewOrder() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [idempotencyKey] = useState(() => crypto.randomUUID());

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const form = e.currentTarget as HTMLFormElement;
    const domain = (form.elements.namedItem("domain") as HTMLInputElement).value;
    const provider = (form.elements.namedItem("provider") as HTMLSelectElement).value;
    const mailboxCount = Number((form.elements.namedItem("mailboxCount") as HTMLInputElement).value);
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": idempotencyKey,
        },
        body: JSON.stringify({ domain, provider, mailboxCount }),
      });
      if (!res.ok) {
        const err = await res.json();
        setError(err.error?.message || "Failed to create order");
        return;
      }
      const order = await res.json();
      router.replace(`/dashboard/orders/${order.id}`);
      router.refresh();
    } catch {
      setError("Unexpected error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-8">
      <div className="bg-white p-8 rounded-lg shadow border border-gray-200">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">New order</h1>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <p className="text-sm text-red-600 bg-red-50 p-3 rounded">{error}</p>
          )}
          <div>
            <label className="block text-sm font-medium text-gray-700">Domain</label>
            <input
              name="domain"
              type="text"
              placeholder="acme.com"
              required
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Provider</label>
            <select
              name="provider"
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2"
            >
              <option value="google">Google</option>
              <option value="microsoft">Microsoft</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Mailbox count</label>
            <input
              name="mailboxCount"
              type="number"
              min="1"
              max="50"
              value="5"
              required
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2"
            />
          </div>
          <p className="text-xs text-gray-500">
            Idempotency key: {idempotencyKey} (same key + user = same order)
          </p>
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2 px-4 bg-blue-600 text-white rounded-md disabled:opacity-50"
          >
            {loading ? "Creating..." : "Create order"}
          </button>
        </form>
        <p className="mt-4 text-sm text-gray-600">
          <Link href="/dashboard" className="text-blue-600 hover:underline">
            Back to orders
          </Link>
        </p>
      </div>
    </div>
  );
}
