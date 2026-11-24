import { useMemo, useState } from "react";
import { CircleCheck, Inbox, Plus } from "lucide-react";
import { useCrm } from "../data/useCrm";
import { repo } from "../data/repository";
import { ORDER_STATUSES, type OrderStatus } from "../domain/types";
import { OrderStatusBadge, PaymentBadge } from "../components/Badges";
import { dateTime, rupiah, sumItems } from "../lib/format";

type Filter = "Semua" | OrderStatus;
const FILTERS: Filter[] = ["Semua", ...ORDER_STATUSES];

export function Pesanan() {
  const { state, refresh } = useCrm();
  const [filter, setFilter] = useState<Filter>("Semua");
  const [query, setQuery] = useState("");

  const customerName = useMemo(() => {
    const map = new Map(state.customers.map((c) => [c.id, c.name]));
    return (id: string) => map.get(id) ?? "Pelanggan tidak dikenal";
  }, [state.customers]);

  const orders = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.orders
      .filter((o) => (filter === "Semua" ? true : o.status === filter))
      .filter((o) => {
        if (!q) return true;
        return (
          o.code.toLowerCase().includes(q) ||
          customerName(o.customerId).toLowerCase().includes(q)
        );
      })
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  }, [state.orders, filter, query, customerName]);

  const changeStatus = (orderId: string, status: OrderStatus) => {
    repo.updateOrderStatus(orderId, status);
    refresh();
  };

  const countByStatus = (s: Filter) =>
    s === "Semua"
      ? state.orders.length
      : state.orders.filter((o) => o.status === s).length;

  return (
    <>
      <div className="crumb">Pesanan</div>
      <div className="page-head">
        <div>
          <h1 className="page-title">Pesanan</h1>
          <p className="page-sub">
            Semua pesanan dari enam kanal, dalam satu daftar. Ubah status langsung
            dari kolom aksi.
          </p>
        </div>
        <div className="actions">
          <button className="btn" type="button" disabled title="Belum dikerjakan">
            Ekspor
          </button>
          <button className="btn btn-primary" type="button" disabled title="Belum dikerjakan">
            <Plus size={14} strokeWidth={2} /> Pesanan Baru
          </button>
        </div>
      </div>

      <section className="panel">
        <div className="panel-head">
          <h2 className="panel-title">Semua Pesanan</h2>
          <span className="inline-note">{orders.length} pesanan ditampilkan</span>
        </div>

        <div className="pills">
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              className={`pill${filter === f ? " active" : ""}`}
              onClick={() => setFilter(f)}
            >
              {f} ({countByStatus(f)})
            </button>
          ))}
        </div>

        <div className="field" style={{ maxWidth: 320, marginBottom: 12 }}>
          <input
            type="search"
            placeholder="Cari kode pesanan atau nama pelanggan"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        {orders.length === 0 ? (
          <div className="state">
            <div className="state-icon">
              {filter === "Semua" && !query ? (
                <Inbox size={26} strokeWidth={1.8} />
              ) : (
                <CircleCheck size={26} strokeWidth={1.8} />
              )}
            </div>
            <h3>
              {filter === "Semua" && !query
                ? "Belum ada pesanan"
                : "Tidak ada pesanan yang cocok"}
            </h3>
            <p>
              {filter === "Semua" && !query
                ? "Pesanan dari Instagram, WhatsApp, Google Form, booth, konsinyasi, dan marketplace akan muncul di sini."
                : "Coba ubah filter status atau kata kunci pencarian."}
            </p>
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table>
              <thead>
                <tr>
                  <th>Pelanggan</th>
                  <th>Item</th>
                  <th>Total</th>
                  <th>Pembayaran</th>
                  <th>Status</th>
                  <th>Kanal</th>
                  <th>Batch</th>
                  <th>Tanggal</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order.id}>
                    <td>
                      <strong style={{ fontSize: 12 }}>
                        {customerName(order.customerId)}
                      </strong>
                      <div className="mono" style={{ fontSize: 10 }}>
                        {order.code}
                      </div>
                    </td>
                    <td>
                      {order.items
                        .map((it) => `${it.qty}x ${it.product}`)
                        .join(", ")}
                    </td>
                    <td className="num">{rupiah(order.total)}</td>
                    <td>
                      <PaymentBadge status={order.payment} />
                    </td>
                    <td>
                      <OrderStatusBadge status={order.status} />
                    </td>
                    <td>{order.channel}</td>
                    <td className="mono">{order.batch}</td>
                    <td className="num mono">{dateTime(order.createdAt)}</td>
                    <td>
                      <select
                        className="select-mini"
                        value={order.status}
                        onChange={(e) =>
                          changeStatus(order.id, e.target.value as OrderStatus)
                        }
                        aria-label={`Ubah status ${order.code}`}
                      >
                        {ORDER_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <p className="hint" style={{ marginTop: 14 }}>
        Total item pada baris ini:{" "}
        {orders.reduce((n, o) => n + sumItems(o.items), 0)} item. Mengubah status
        langsung tersimpan dan angka di Ringkasan ikut berubah.
      </p>
    </>
  );
}
