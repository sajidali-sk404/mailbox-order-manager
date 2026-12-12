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

const MAILBOX_COLOR: Record<string, string> = {
  PENDING: "bg-gray-100 text-gray-600",
  ACTIVE: "bg-green-100 text-green-700",
  FAILED: "bg-red-100 text-red-700",
};

export default async function OrderDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await currentUser();
  const order = await orderRepository.findById(id);
  if (!order) {
    return <div className="max-w-2xl mx-auto px-4 py-8">Order not found.</div>;
  }
  if (user?.role !== "ADMIN" && order.userId !== user?.userId) {
    return <div className="max-w-2xl mx-auto px-4 py-8">Order not found.</div>;
  }
  const final = order.status === "ACTIVE" || order.status === "FAILED";

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {!final && <meta httpEquiv="refresh" content="3" />}
      <div className="flex justify-between items-end mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Order {id}</h1>
          <p className="text-gray-600">{order.domain} · {order.provider}</p>
        </div>
        <Link href="/dashboard" className="text-blue-600 hover:underline">Back</Link>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-4">
        <div className="lg:col-span-3 bg-white p-6 rounded-lg shadow border border-gray-200">
          <h2 className="text-lg font-semibold mb-4">Mailboxes</h2>
          <table className="w-full border-collapse">
            <thead>
              <tr className="border-b border-gray-200 text-left text-sm text-gray-500">
                <th className="pb-2">#</th>
                <th className="pb-2">Status</th>
              </tr>
            </thead>
            <tbody>
              {order.mailboxes.map((m) => (
                <tr key={m.id} className="border-b border-gray-100">
                  <td className="py-3 text-sm">{m.index}</td>
                  <td className="py-3 text-sm">
                    <span className={`px-2 py-0.5 rounded text-xs font-semibold ${MAILBOX_COLOR[m.status]}`}>
                      {m.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="lg:col-span-1 bg-white p-6 rounded-lg shadow border border-gray-200">
          <h2 className="text-lg font-semibold mb-4">Order status</h2>
          <span className={`inline-block px-3 py-1 rounded text-xs font-semibold ${STATUS_COLOR[order.status]}`}>
            {order.status}
          </span>
        </div>
      </div>

      <div className="mt-8 bg-white p-6 rounded-lg shadow border border-gray-200">
        <h2 className="text-lg font-semibold mb-4">Audit log</h2>
        <div className="space-y-3">
          {order.auditLogs.length === 0 ? (
            <p className="text-gray-500 text-sm">No audit events yet.</p>
          ) : (
            order.auditLogs.map((a) => (
              <div key={a.id} className="flex gap-3 text-sm">
                <span className="w-16 text-gray-500">{new Date(a.createdAt).toLocaleString()}</span>
                <span className="w-24 text-gray-600 truncate">{a.actor}</span>
                <span className="text-gray-800">{a.fromStatus ?? "—"} → {a.toStatus}</span>
                {a.note && <span className="ml-2 text-gray-500">— {a.note}</span>}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
