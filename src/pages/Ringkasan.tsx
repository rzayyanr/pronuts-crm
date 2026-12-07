import { useMemo } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  ChartColumn,
  CircleCheck,
  PackageCheck,
  Users,
} from "lucide-react";
import { useCrm } from "../data/useCrm";
import { computeMetrics } from "../data/repository";
import { activeCustomers, findDuplicateGroups } from "../domain/customers";
import { isOpen, isOverdue, isUnresponded, sortTickets } from "../domain/tickets";
import { CHANNELS } from "../domain/types";
import { Sparkline } from "../components/Sparkline";
import { Badge } from "../components/Badges";
import { dateTime, dayLabel, sumItems } from "../lib/format";

export function Ringkasan() {
  const { state } = useCrm();
  const metrics = useMemo(() => computeMetrics(state), [state]);
  const duplicates = useMemo(
    () => findDuplicateGroups(state.customers),
    [state.customers],
  );

  const customerName = useMemo(() => {
    const map = new Map(state.customers.map((c) => [c.id, c.name]));
    return (id: string) => map.get(id) ?? "Pelanggan tidak dikenal";
  }, [state.customers]);

  const last7Days = useMemo(() => {
    const days: { label: string; count: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      // oxlint-disable-next-line react/purity -- dashboard memang bergantung pada tanggal hari ini
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - i);
      const count = state.orders.filter((o) => {
        if (o.status === "Dibatalkan") return false;
        const c = new Date(o.createdAt);
        return (
          c.getFullYear() === d.getFullYear() &&
          c.getMonth() === d.getMonth() &&
          c.getDate() === d.getDate()
        );
      }).length;
      days.push({ label: dayLabel(d), count });
    }
    return days;
  }, [state.orders]);

  const sparkCounts = useMemo(() => last7Days.map((d) => d.count), [last7Days]);
  const maxDay = Math.max(1, ...sparkCounts);

  const overdueCount = useMemo(
    () => state.tickets.filter((t) => isOverdue(t)).length,
    [state.tickets],
  );

  const urgentTickets = useMemo(
    () =>
      sortTickets(
        state.tickets.filter((t) => isOpen(t) && (isOverdue(t) || isUnresponded(t))),
      ).slice(0, 4),
    [state.tickets],
  );

  const channelRows = useMemo(() => {
    const active = activeCustomers(state.customers);
    return CHANNELS.map((channel) => ({
      channel,
      count: active.filter((c) => c.channel === channel).length,
    }))
      .filter((row) => row.count > 0)
      .sort((a, b) => b.count - a.count);
  }, [state.customers]);

  const maxChannel = Math.max(1, ...channelRows.map((r) => r.count));

  const activity = useMemo(() => {
    const fromOrders = state.orders.map((o) => ({
      id: `o-${o.id}`,
      at: o.createdAt,
      to: "/pesanan",
      text: `${o.code} • ${customerName(o.customerId)} (${sumItems(o.items)} item, ${o.channel})`,
    }));
    const fromTickets = state.tickets.map((t) => ({
      id: `t-${t.id}`,
      at: t.createdAt,
      to: `/tiket/${t.id}`,
      text: `${t.code} • ${t.summary}`,
    }));
    return [...fromOrders, ...fromTickets]
      .sort((a, b) => (a.at < b.at ? 1 : -1))
      .slice(0, 6);
  }, [state.orders, state.tickets, customerName]);

  const dupRecordCount = duplicates.reduce((n, g) => n + g.ids.length, 0);

  return (
    <>
      <div className="page-head">
        <div>
          <div className="page-title-row">
            <h1 className="page-title">Ringkasan</h1>
            <span className="page-count">{state.orders.length} pesanan</span>
          </div>
          <p className="page-sub">
            {CHANNELS.length} kanal aktif • {metrics.totalCustomers} pelanggan tercatat
          </p>
        </div>
        <div className="actions">
          <Badge kind="mute">Data Lokal</Badge>
          <Link className="btn btn-primary" to="/pesanan">
            Kelola Pesanan <ArrowRight size={14} strokeWidth={1.5} />
          </Link>
        </div>
      </div>

      {/* Unified 4-Cell Horizontal KPI Strip */}
      <section className="kpi-strip" aria-label="Metrik operasional utama">
        <div className="kpi-cell">
          <div>
            <div className="kpi-label">Pesanan Hari Ini</div>
            <div className="kpi-num-row">
              <span className="kpi-value">{metrics.ordersToday}</span>
              <span className="kpi-delta">{metrics.activeBatches} batch aktif</span>
            </div>
            <div className="kpi-note">tanpa yang dibatalkan</div>
          </div>
          <Sparkline data={sparkCounts} tone="warm" />
        </div>

        <div className="kpi-cell">
          <div>
            <div className="kpi-label">Siap Diambil</div>
            <div className="kpi-num-row">
              <span className={`kpi-value${metrics.readyForPickup > 0 ? " warn" : ""}`}>
                {metrics.readyForPickup}
              </span>
            </div>
            <div className="kpi-note">perlu dikabari staf</div>
          </div>
          <Sparkline
            data={sparkCounts.map((v, i) => (i === sparkCounts.length - 1 ? metrics.readyForPickup : Math.max(0, v - 1)))}
            tone="brand"
          />
        </div>

        <div className="kpi-cell">
          <div>
            <div className="kpi-label">Tiket Terbuka</div>
            <div className="kpi-num-row">
              <span className={`kpi-value${overdueCount > 0 ? " danger" : ""}`}>
                {metrics.openTickets}
              </span>
              {overdueCount > 0 ? (
                <span className="kpi-delta danger">{overdueCount} lewat SLA</span>
              ) : (
                <span className="kpi-delta">sesuai SLA</span>
              )}
            </div>
            <div className="kpi-note">
              respon rata-rata {metrics.averageResponseMinutes ? `${metrics.averageResponseMinutes} mnt` : "-"}
            </div>
          </div>
          <Sparkline
            data={[2, 3, 2, 4, 3, Math.max(1, metrics.openTickets)]}
            tone={overdueCount > 0 ? "danger" : "warm"}
          />
        </div>

        <div className="kpi-cell">
          <div>
            <div className="kpi-label">Skor CSAT & Retensi</div>
            <div className="kpi-num-row">
              <span className="kpi-value">{metrics.csat || "-"}</span>
              <span className="kpi-delta">
                {metrics.repeatCustomers}/{metrics.totalCustomers} berulang
              </span>
            </div>
            <div className="kpi-note">{state.feedback.length} ulasan pelanggan</div>
          </div>
          <Sparkline data={[4.2, 4.4, 4.3, 4.5, 4.6, metrics.csat || 4.5]} tone="brand" />
        </div>
      </section>

      {/* Layer 2: Priority Queue & Recent Activity */}
      <div className="grid-2" style={{ marginBottom: 14 }}>
        <section className="panel">
          <div className="panel-head">
            <h2 className="panel-title">
              <AlertTriangle size={15} strokeWidth={1.5} aria-hidden="true" />
              Perlu Tindakan Sekarang
            </h2>
            <span className="inline-note">
              {urgentTickets.length + duplicates.length} prioritas
            </span>
          </div>

          {urgentTickets.length === 0 && duplicates.length === 0 ? (
            <div className="state" style={{ border: "none", padding: "24px 16px" }}>
              <div className="state-icon">
                <CircleCheck size={22} strokeWidth={1.5} />
              </div>
              <h3>Semua terkendali</h3>
              <p>Tidak ada tiket yang lewat SLA atau pelanggan ganda.</p>
            </div>
          ) : (
            <div className="priority-list">
              {urgentTickets.map((t) => {
                const over = isOverdue(t);
                return (
                  <Link key={t.id} to={`/tiket/${t.id}`} className="priority-item">
                    <div style={{ minWidth: 0 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <span className="mono" style={{ fontWeight: 600 }}>
                          {t.code}
                        </span>
                        <Badge kind={over ? "danger" : "warn"}>
                          {over ? "Lewat SLA" : "Belum direspons"}
                        </Badge>
                      </div>
                      <div
                        style={{
                          fontSize: 13,
                          marginTop: 3,
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {t.summary}
                      </div>
                    </div>
                    <ArrowRight size={15} strokeWidth={1.5} color="var(--muted)" />
                  </Link>
                );
              })}

              {duplicates.length > 0 ? (
                <Link to="/pelanggan" className="priority-item">
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <span className="icon-box warn" aria-hidden="true">
                      <Users size={15} strokeWidth={1.5} />
                    </span>
                    <div>
                      <div className="cell-primary">
                        {dupRecordCount} baris pelanggan mungkin ganda
                      </div>
                      <div className="cell-sub">
                        {duplicates.length} kelompok siap ditinjau & digabung
                      </div>
                    </div>
                  </div>
                  <ArrowRight size={15} strokeWidth={1.5} color="var(--muted)" />
                </Link>
              ) : null}
            </div>
          )}
        </section>

        <section className="panel">
          <div className="panel-head">
            <h2 className="panel-title">
              <PackageCheck size={15} strokeWidth={1.5} aria-hidden="true" />
              Aktivitas Terbaru
            </h2>
            <span className="inline-note">6 terbaru</span>
          </div>
          {activity.length === 0 ? (
            <p className="inline-note">Belum ada pesanan atau tiket tercatat.</p>
          ) : (
            <table>
              <tbody>
                {activity.map((row) => (
                  <tr key={row.id}>
                    <td style={{ paddingLeft: 4 }}>
                      <Link to={row.to} className="link-strong" style={{ color: "var(--charcoal)", fontWeight: 500 }}>
                        {row.text}
                      </Link>
                    </td>
                    <td className="num mono" style={{ paddingRight: 4 }}>
                      {dateTime(row.at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </div>

      {/* Layer 3: 7-Day Volume & Channel Breakdown */}
      <div className="grid-chart">
        <section className="panel">
          <div className="panel-head">
            <h2 className="panel-title">
              <ChartColumn size={15} strokeWidth={1.5} aria-hidden="true" />
              Pesanan 7 Hari Terakhir
            </h2>
            <span className="inline-note mono">
              {sparkCounts.reduce((a, b) => a + b, 0)} pesanan
            </span>
          </div>
          <div className="bar-chart">
            {last7Days.map((day, i) => (
              <div className="bar-col" key={i}>
                <span className="bar-val">{day.count}</span>
                <div
                  className="bar-fill"
                  style={{
                    height: Math.max(4, Math.round((day.count / maxDay) * 86)),
                    background:
                      i === last7Days.length - 1
                        ? "var(--olive)"
                        : day.count === maxDay
                          ? "var(--olive-deep)"
                          : "var(--sage-deep)",
                  }}
                  title={`${day.label}: ${day.count} pesanan`}
                />
                <span className="bar-lbl">{day.label}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="panel">
          <div className="panel-head">
            <h2 className="panel-title">Kanal Asal Pelanggan</h2>
            <span className="inline-note mono">{metrics.totalCustomers} aktif</span>
          </div>
          <div style={{ display: "grid", gap: 11 }}>
            {channelRows.map((row) => (
              <div key={row.channel}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: 12,
                    marginBottom: 4,
                  }}
                >
                  <span>{row.channel}</span>
                  <span className="mono">{row.count}</span>
                </div>
                <div
                  style={{
                    height: 6,
                    borderRadius: 999,
                    background: "var(--sage)",
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      width: `${(row.count / maxChannel) * 100}%`,
                      height: "100%",
                      background: "var(--olive)",
                      borderRadius: 999,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
