import Link from "next/link";
import { currentUser } from "@/server/http/session";
import { orderRepository } from "@/server/repositories/order.repository";
import RetryButton from "@/app/_components/retry-button";

type OrderStatusColor = {
  PENDING: string;
  PROVISIONING: string;
  ACTIVE: string;
  FAILED: string;
};

const STATUS_COLOR: OrderStatusColor = {
  PENDING: "bg-yellow-100 text-yellow-800",
  PROVISIONING: "bg-blue-100 text-blue-800",
  ACTIVE: "bg-green-100 text-green-800",
  FAILED: "bg-red-100 text-red-800",
};

export default async function Admin({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; provider?: string; cursor?: string }>;
}) {
  const user = await currentUser();
  if (!user || user.role !== "ADMIN") {
    return <div className="max-w-4xl mx-auto px-4 py-8">Access denied.</div>;
  }

  const { status, provider, cursor } = await searchParams;

  const validStatus = ["PENDING", "PROVISIONING", "ACTIVE", "FAILED"].includes(
    status ?? "",
  )
    ? (status as unknown as import("@prisma/client").OrderStatus)
    : undefined;
  const validProvider = ["google", "microsoft"].includes(provider ?? "")
    ? (provider as unknown as import("@prisma/client").Provider)
    : undefined;

  const orders = await orderRepository.listAdmin({
    status: validStatus,
    provider: validProvider,
    cursor,
    take: 20,
  });
  const nextCursor =
    orders.length === 20 ? orders[orders.length - 1]?.id : null;

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">All orders</h1>
      <div className="flex gap-4 mb-6">
        <Link
          href="?status="
          className="px-3 py-1.5 rounded-md border border-gray-300 text-sm hover:bg-gray-100"
        >
          Clear
        </Link>
      </div>
      <table className="w-full border border-gray-200 rounded-lg bg-white">
        <thead className="bg-gray-50">
          <tr>
            <th className="px-4 py-2 text-left text-sm font-medium text-gray-600 border-b">Domain</th>
            <th className="px-4 py-2 text-left text-sm font-medium text-gray-600 border-b">Provider</th>
            <th className="px-4 py-2 text-left text-sm font-medium text-gray-600 border-b">Count</th>
            <th className="px-4 py-2 text-left text-sm font-medium text-gray-600 border-b">Status</th>
            <th className="px-4 py-2 text-left text-sm font-medium text-gray-600 border-b">Customer</th>
            <th className="px-4 py-2 text-left text-sm font-medium text-gray-600 border-b">Action</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((o) => (
            <tr key={o.id} className="border-b last:border-0">
              <td className="px-4 py-3">{o.domain}</td>
              <td className="px-4 py-3">{o.provider}</td>
              <td className="px-4 py-3">{o.mailboxCount}</td>
              <td className="px-4 py-3">
                <span className={`px-2 py-1 rounded text-xs font-semibold ${STATUS_COLOR[o.status as keyof OrderStatusColor]}`}>
                  {o.status}
                </span>
              </td>
              <td className="px-4 py-3 text-sm text-gray-600">
                {o.user?.email ?? o.userId}
              </td>
              <td className="px-4 py-3">
                {o.status === "FAILED" ? (
                  <RetryButton orderId={o.id} />
                ) : (
                  <Link
                    href={`/dashboard/orders/${o.id}`}
                    className="text-xs text-blue-600 hover:underline"
                  >
                    View
                  </Link>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {nextCursor && (
        <div className="mt-6">
          <Link
            href={`?${new URLSearchParams({ status: status || "", provider: provider || "", cursor: nextCursor }).toString()}`}
            className="px-4 py-2 text-sm text-gray-600 hover:text-gray-900 underline"
          >
            Load more
          </Link>
        </div>
      )}
    </div>
  );
}
