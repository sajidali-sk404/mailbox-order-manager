import Link from "next/link";
import { currentUser } from "@/server/http/session";
import { orderRepository } from "@/server/repositories/order.repository";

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

export default async function Dashboard() {
  const user = await currentUser();
  if (!user || user.role !== "CUSTOMER") {
    return <div className="max-w-4xl mx-auto px-4 py-8">Access denied.</div>;
  }

  const orders = await orderRepository.listCustomer(user.userId);

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="flex justify-between items-end mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Your orders</h1>
        <Link href="/dashboard/orders/new" className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700">
          New order
        </Link>
      </div>
      {orders.length === 0 ? (
        <p className="text-gray-600">No orders yet.</p>
      ) : (
        <table className="w-full border border-gray-200 rounded-lg bg-white">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-2 text-left text-sm font-medium text-gray-600 border-b">Domain</th>
              <th className="px-4 py-2 text-left text-sm font-medium text-gray-600 border-b">Provider</th>
              <th className="px-4 py-2 text-left text-sm font-medium text-gray-600 border-b">Count</th>
              <th className="px-4 py-2 text-left text-sm font-medium text-gray-600 border-b">Status</th>
              <th className="px-4 py-2 text-left text-sm font-medium text-gray-600 border-b">Created</th>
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
                  <span className={`px-2 py-1 rounded text-xs font-semibold ${STATUS_COLOR[o.status]}`}>
                    {o.status}
                  </span>
                </td>
                <td className="px-4 py-3 text-sm text-gray-600">
                  {new Date(o.createdAt).toLocaleString()}
                </td>
                <td className="px-4 py-3">
                  <Link href={`/dashboard/orders/${o.id}`} className="text-blue-600 hover:underline">
                    View
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
