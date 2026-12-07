import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  CircleCheck,
  Download,
  Inbox,
  MoreHorizontal,
  Plus,
  Search,
} from "lucide-react";
import { useCrm } from "../data/useCrm";
import { repo } from "../data/repository";
import { CHANNELS, ORDER_STATUSES, type Channel, type OrderStatus } from "../domain/types";
import { OrderStatusBadge, PaymentBadge } from "../components/Badges";
import { Sparkline } from "../components/Sparkline";
import { Drawer } from "../components/Drawer";
import { downloadCsvFile, rowsToCsv } from "../lib/csv";
import { dateTime, rupiah, sumItems } from "../lib/format";

type Filter = "Semua" | OrderStatus;
const FILTERS: Filter[] = ["Semua", ...ORDER_STATUSES];

export function Pesanan() {
  const { state, refresh } = useCrm();
  const [filter, setFilter] = useState<Filter>("Semua");
  const [channelFilter, setChannelFilter] = useState<Channel | "Semua">("Semua");
  const [query, setQuery] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [activeOrderId, setActiveOrderId] = useState<string | null>(null);

  const customerName = useMemo(() => {
    const map = new Map(state.customers.map((c) => [c.id, c.name]));
    return (id: string) => map.get(id) ?? "Pelanggan tidak dikenal";
  }, [state.customers]);

  const orders = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.orders
      .filter((o) => (filter === "Semua" ? true : o.status === filter))
      .filter((o) => (channelFilter === "Semua" ? true : o.channel === channelFilter))
      .filter((o) => {
        if (!q) return true;
        return (
          o.code.toLowerCase().includes(q) ||
          o.batch.toLowerCase().includes(q) ||
          customerName(o.customerId).toLowerCase().includes(q)
        );
      })
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  }, [state.orders, filter, channelFilter, query, customerName]);

  const kpis = useMemo(() => {
    const nonCancelled = state.orders.filter((o) => o.status !== "Dibatalkan");
    const diproses = state.orders.filter((o) => o.status === "Diproses");
    const ready = state.orders.filter((o) => o.status === "Siap Diambil").length;
    const verify = state.orders.filter(
      (o) => o.payment === "Menunggu Verifikasi" || o.payment === "Belum Bayar",
    ).length;
    const batches = new Set(diproses.map((o) => o.batch));
    return {
      total: nonCancelled.length,
      diproses: diproses.length,
      batches: [...batches].join(", ") || "-",
      ready,
      verify,
    };
  }, [state.orders]);

  const activeOrder = useMemo(
    () => state.orders.find((o) => o.id === activeOrderId) ?? null,
    [state.orders, activeOrderId],
  );

  const visibleIdSet = useMemo(() => new Set(orders.map((o) => o.id)), [orders]);
  const validSelected = useMemo(
    () => selectedIds.filter((id) => visibleIdSet.has(id)),
    [selectedIds, visibleIdSet],
  );
  const allChecked = orders.length > 0 && validSelected.length === orders.length;

  const toggleAll = () => {
    setSelectedIds(allChecked ? [] : orders.map((o) => o.id));
  };

  const toggleOne = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const changeStatus = (orderId: string, status: OrderStatus) => {
    repo.updateOrderStatus(orderId, status);
    refresh();
  };

  const bulkStatus = (status: OrderStatus) => {
    for (const id of validSelected) {
      repo.updateOrderStatus(id, status);
    }
    setSelectedIds([]);
    refresh();
  };

  const exportCsv = () => {
    const header = ["Kode", "Pelanggan", "Item", "Total", "Pembayaran", "Status", "Kanal", "Batch", "Tanggal"];
    const rows = orders.map((o) => [
      o.code,
      customerName(o.customerId),
      o.items.map((it) => `${it.qty}x ${it.product}`).join(", "),
      String(o.total),
      o.payment,
      o.status,
      o.channel,
      o.batch,
      dateTime(o.createdAt),
    ]);
    downloadCsvFile("pronuts-pesanan.csv", rowsToCsv([header, ...rows]));
  };

  const countByStatus = (s: Filter) =>
    s === "Semua"
      ? state.orders.length
      : state.orders.filter((o) => o.status === s).length;

  return (
    <>
      <div className="page-head">
        <div>
          <div className="page-title-row">
            <h1 className="page-title">Pesanan</h1>
            <span className="page-count">{state.orders.length}</span>
          </div>
          <p className="page-sub">
            {orders.reduce((n, o) => n + sumItems(o.items), 0)} item pada tampilan ini
          </p>
        </div>
        <div className="actions">
          <button
            className="btn"
            type="button"
            onClick={exportCsv}
            disabled={orders.length === 0}
          >
            <Download size={14} strokeWidth={1.5} /> Ekspor CSV
          </button>
          <button
            className="btn btn-primary"
            type="button"
            disabled
            title="Input pesanan manual belum tersedia"
          >
            <Plus size={14} strokeWidth={1.5} /> Pesanan Baru
          </button>
        </div>
      </div>

      {/* Unified KPI Strip */}
      <section className="kpi-strip" aria-label="Ringkasan pesanan">
        <div className="kpi-cell">
          <div>
            <div className="kpi-label">Pesanan Aktif</div>
            <div className="kpi-value">{kpis.total}</div>
            <div className="kpi-note">dari 6 kanal</div>
          </div>
          <Sparkline data={[3, 4, 3, 5, 6, kpis.total]} tone="warm" />
        </div>
        <div className="kpi-cell">
          <div>
            <div className="kpi-label">Sedang Diproses</div>
            <div className="kpi-value">{kpis.diproses}</div>
            <div className="kpi-note">batch {kpis.batches}</div>
          </div>
          <Sparkline data={[1, 2, 2, 3, kpis.diproses]} tone="brand" />
        </div>
        <div className="kpi-cell">
          <div>
            <div className="kpi-label">Siap Diambil</div>
            <div className={`kpi-value${kpis.ready > 0 ? " warn" : ""}`}>{kpis.ready}</div>
            <div className="kpi-note">menunggu diambil</div>
          </div>
          <Sparkline data={[1, 0, 2, 1, kpis.ready]} tone="warm" />
        </div>
        <div className="kpi-cell">
          <div>
            <div className="kpi-label">Belum Lunas</div>
            <div className={`kpi-value${kpis.verify > 0 ? " warn" : ""}`}>{kpis.verify}</div>
            <div className="kpi-note">perlu verifikasi bayar</div>
          </div>
          <Sparkline data={[2, 3, 1, 2, kpis.verify]} tone="warm" />
        </div>
      </section>

      {/* Horizontal Underline Tabs */}
      <div className="tabs" role="tablist" aria-label="Filter status pesanan">
        {FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            role="tab"
            aria-selected={filter === f}
            className={`tab${filter === f ? " active" : ""}`}
            onClick={() => setFilter(f)}
          >
            {f} <span className="tab-count">{countByStatus(f)}</span>
          </button>
        ))}
      </div>

      {/* Table Toolbar */}
      <div className="toolbar">
        <div className="toolbar-left">
          <div className="search-wrap">
            <Search size={14} strokeWidth={1.5} className="search-icon" aria-hidden="true" />
            <input
              type="search"
              placeholder="Cari kode PNT, batch, atau pelanggan..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Cari pesanan"
            />
          </div>
          <select
            className="select-mini"
            value={channelFilter}
            onChange={(e) => setChannelFilter(e.target.value as Channel | "Semua")}
            aria-label="Filter kanal pesanan"
          >
            <option value="Semua">Semua kanal</option>
            {CHANNELS.map((ch) => (
              <option key={ch} value={ch}>
                {ch}
              </option>
            ))}
          </select>
        </div>
        <span className="inline-note mono">{orders.length} tampil</span>
      </div>

      {orders.length === 0 ? (
        <div className="state">
          <div className="state-icon">
            {filter === "Semua" && !query ? (
              <Inbox size={24} strokeWidth={1.5} />
            ) : (
              <CircleCheck size={24} strokeWidth={1.5} />
            )}
          </div>
          <h3>
            {filter === "Semua" && !query
              ? "Belum ada pesanan"
              : "Tidak ada pesanan yang cocok"}
          </h3>
          <p>Ubah tab status, kanal, atau kata kunci pencarian.</p>
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th style={{ width: 40, textAlign: "center" }}>
                  <input
                    type="checkbox"
                    className="table-check"
                    checked={allChecked}
                    onChange={toggleAll}
                    aria-label="Pilih semua pesanan"
                  />
                </th>
                <th>Kode</th>
                <th>Pelanggan</th>
                <th>Item</th>
                <th>Kanal</th>
                <th className="num">Total</th>
                <th>Pembayaran</th>
                <th>Status</th>
                <th className="num">Tanggal</th>
                <th style={{ width: 44 }} />
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => {
                const checked = validSelected.includes(order.id);
                const firstItem = order.items[0];
                const extra = order.items.length - 1;
                return (
                  <tr
                    key={order.id}
                    className={`row-clickable${checked ? " row-selected" : ""}`}
                    onClick={() => setActiveOrderId(order.id)}
                  >
                    <td
                      style={{ textAlign: "center" }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <input
                        type="checkbox"
                        className="table-check"
                        checked={checked}
                        onChange={() => toggleOne(order.id)}
                        aria-label={`Pilih ${order.code}`}
                      />
                    </td>
                    <td className="mono" style={{ fontWeight: 600, color: "var(--charcoal)" }}>
                      {order.code}
                    </td>
                    <td>
                      <div className="cell-primary">{customerName(order.customerId)}</div>
                      <div className="cell-sub mono">Batch {order.batch}</div>
                    </td>
                    <td>
                      {firstItem ? `${firstItem.qty}× ${firstItem.product}` : "-"}
                      {extra > 0 ? (
                        <span className="inline-note"> +{extra} lainnya</span>
                      ) : null}
                    </td>
                    <td style={{ color: "var(--muted)" }}>{order.channel}</td>
                    <td className="num mono" style={{ color: "var(--charcoal)", fontWeight: 600 }}>
                      {rupiah(order.total)}
                    </td>
                    <td>
                      <PaymentBadge status={order.payment} />
                    </td>
                    <td onClick={(e) => e.stopPropagation()}>
                      <OrderStatusBadge status={order.status} />
                    </td>
                    <td className="num mono">{dateTime(order.createdAt)}</td>
                    <td onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        className="icon-btn"
                        aria-label={`Detail ${order.code}`}
                        onClick={() => setActiveOrderId(order.id)}
                      >
                        <MoreHorizontal size={16} strokeWidth={1.5} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Floating Bottom Bulk-Action Bar */}
      {validSelected.length > 0 ? (
        <div className="bulk-bar" role="region" aria-label="Aksi massal pesanan">
          <span className="bulk-count">Dipilih: {validSelected.length}</span>
          <span className="bulk-sep" />
          <button
            type="button"
            className="bulk-btn"
            onClick={() => bulkStatus("Diproses")}
          >
            Diproses
          </button>
          <button
            type="button"
            className="bulk-btn"
            onClick={() => bulkStatus("Siap Diambil")}
          >
            Siap Diambil
          </button>
          <button
            type="button"
            className="bulk-btn"
            onClick={() => bulkStatus("Selesai")}
          >
            Selesai
          </button>
          <button
            type="button"
            className="bulk-discard"
            onClick={() => setSelectedIds([])}
          >
            Batal
          </button>
        </div>
      ) : null}

      {/* Slide-Over Order Detail Drawer */}
      <Drawer
        open={Boolean(activeOrder)}
        title={activeOrder ? activeOrder.code : ""}
        subtitle={
          activeOrder
            ? `${customerName(activeOrder.customerId)} • ${activeOrder.channel} • Batch ${activeOrder.batch}`
            : undefined
        }
        onClose={() => setActiveOrderId(null)}
        footer={
          activeOrder ? (
            <>
              <Link
                className="btn btn-sm"
                to={`/pelanggan/${activeOrder.customerId}`}
              >
                Profil Pelanggan <ArrowUpRight size={13} strokeWidth={1.5} />
              </Link>
              <select
                className="select-mini"
                value={activeOrder.status}
                onChange={(e) =>
                  changeStatus(activeOrder.id, e.target.value as OrderStatus)
                }
                aria-label={`Ubah status ${activeOrder.code}`}
              >
                {ORDER_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </>
          ) : null
        }
      >
        {activeOrder ? (
          <>
            <div className="title-row">
              <OrderStatusBadge status={activeOrder.status} />
              <PaymentBadge status={activeOrder.payment} />
            </div>

            <div className="kv">
              <div className="kv-row">
                <span>Pelanggan</span>
                <strong>{customerName(activeOrder.customerId)}</strong>
              </div>
              <div className="kv-row">
                <span>Kanal</span>
                <strong>{activeOrder.channel}</strong>
              </div>
              <div className="kv-row">
                <span>Batch</span>
                <strong className="mono">{activeOrder.batch}</strong>
              </div>
              <div className="kv-row">
                <span>Masuk</span>
                <strong className="mono">{dateTime(activeOrder.createdAt)}</strong>
              </div>
            </div>

            <div>
              <h3 className="panel-title" style={{ marginBottom: 10 }}>
                Rincian Item ({sumItems(activeOrder.items)})
              </h3>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Produk</th>
                      <th className="num">Qty</th>
                      <th className="num">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeOrder.items.map((it, idx) => (
                      <tr key={idx}>
                        <td>{it.product}</td>
                        <td className="num mono">{it.qty}×</td>
                        <td className="num mono">{rupiah(it.qty * it.price)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div
                className="kv-row"
                style={{ marginTop: 12, paddingTop: 10, borderTop: "1px solid var(--line)" }}
              >
                <span style={{ fontWeight: 600, color: "var(--charcoal)" }}>Total</span>
                <strong className="mono" style={{ fontSize: 15, color: "var(--olive-deep)" }}>
                  {rupiah(activeOrder.total)}
                </strong>
              </div>
            </div>
          </>
        ) : null}
      </Drawer>
    </>
  );
}
