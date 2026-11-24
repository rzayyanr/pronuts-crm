import { useMemo } from "react";
import { Link } from "react-router-dom";
import { ChartColumn, CircleCheck, PackageCheck } from "lucide-react";
import { useCrm } from "../data/useCrm";
import { computeMetrics } from "../data/repository";
import { findDuplicateGroups } from "../domain/customers";
import { CHANNELS } from "../domain/types";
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

  const maxDay = Math.max(1, ...last7Days.map((d) => d.count));

  const channelRows = useMemo(() => {
    return CHANNELS.map((channel) => ({
      channel,
      count: state.customers.filter((c) => c.channel === channel).length,
    }))
      .filter((row) => row.count > 0)
      .sort((a, b) => b.count - a.count);
  }, [state.customers]);

  const maxChannel = Math.max(1, ...channelRows.map((r) => r.count));

  const activity = useMemo(() => {
    const fromOrders = state.orders.map((o) => ({
      at: o.createdAt,
      text: `Pesanan ${o.code} dari ${o.channel}: ${customerName(o.customerId)}, ${sumItems(o.items)} item`,
    }));
    const fromTickets = state.tickets.map((t) => ({
      at: t.createdAt,
      text: `Tiket ${t.code} (${t.urgency.toLowerCase()}): ${t.summary}`,
    }));
    return [...fromOrders, ...fromTickets]
      .sort((a, b) => (a.at < b.at ? 1 : -1))
      .slice(0, 6);
  }, [state.orders, state.tickets, customerName]);

  return (
    <>
      <div className="crumb">Ringkasan</div>
      <div className="page-head">
        <div>
          <h1 className="page-title">Ringkasan</h1>
          <p className="page-sub">
            Angka di bawah dihitung dari data yang tersimpan, bukan angka contoh
            yang ditulis tetap.
          </p>
        </div>
        <div className="actions">
          <span className="badge badge-mute">Data lokal</span>
        </div>
      </div>

      <div className="grid-kpi">
        <div className="kpi">
          <div className="kpi-label">Pesanan Hari Ini</div>
          <div className="kpi-value">{metrics.ordersToday}</div>
          <div className="kpi-note">tanpa status dibatalkan</div>
        </div>
        <div className="kpi">
          <div className="kpi-label">Batch Aktif</div>
          <div className="kpi-value">{metrics.activeBatches}</div>
          <div className="kpi-note">batch dengan pesanan diproses</div>
        </div>
        <div className="kpi">
          <div className="kpi-label">Siap Diambil</div>
          <div className="kpi-value">{metrics.readyForPickup}</div>
          <div className="kpi-note">perlu dikabari</div>
        </div>
        <div className="kpi">
          <div className="kpi-label">Tiket Terbuka</div>
          <div className="kpi-value">{metrics.openTickets}</div>
          <div className="kpi-note">belum berstatus selesai</div>
        </div>
        <div className="kpi">
          <div className="kpi-label">Rata-rata Respons</div>
          <div className="kpi-value">
            {metrics.averageResponseMinutes || "-"}
            {metrics.averageResponseMinutes ? " mnt" : ""}
          </div>
          <div className="kpi-note">dari tiket yang sudah direspons</div>
        </div>
        <div className="kpi">
          <div className="kpi-label">Skor CSAT</div>
          <div className="kpi-value">{metrics.csat || "-"}</div>
          <div className="kpi-note">
            {state.feedback.length} feedback pelanggan
          </div>
        </div>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1.4fr 1fr",
          gap: 12,
          marginBottom: 12,
        }}
      >
        <section className="panel">
          <div className="panel-head">
            <h2 className="panel-title">
              <ChartColumn size={14} strokeWidth={2} style={{ verticalAlign: "-2px" }} />{" "}
              Pesanan 7 Hari Terakhir
            </h2>
            <span className="inline-note">{state.orders.length} pesanan total</span>
          </div>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 12, padding: "0 4px" }}>
            {last7Days.map((day, i) => (
              <div
                key={i}
                style={{
                  flex: 1,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "flex-end",
                  gap: 4,
                }}
              >
                <span style={{ fontSize: 10, color: "var(--muted-soft)" }}>
                  {day.count}
                </span>
                <div
                  style={{
                    width: "100%",
                    height: Math.max(3, Math.round((day.count / maxDay) * 96)),
                    background:
                      day.count === maxDay ? "var(--olive)" : "var(--sage-deep)",
                    borderRadius: "6px 6px 0 0",
                  }}
                  title={`${day.count} pesanan`}
                />
              </div>
            ))}
          </div>
          <div style={{ display: "flex", gap: 12, marginTop: 6, padding: "0 4px" }}>
            {last7Days.map((day, i) => (
              <span
                key={i}
                style={{
                  flex: 1,
                  textAlign: "center",
                  fontSize: 10,
                  color: "var(--muted-soft)",
                }}
              >
                {day.label}
              </span>
            ))}
          </div>
        </section>

        <section className="panel">
          <div className="panel-head">
            <h2 className="panel-title">Kanal Asal Pelanggan</h2>
            <span className="inline-note">{metrics.totalCustomers} pelanggan</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {channelRows.map((row) => (
              <div key={row.channel}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: 11,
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
                    }}
                  />
                </div>
              </div>
            ))}
            {channelRows.length === 0 && (
              <p className="inline-note">Belum ada pelanggan tercatat.</p>
            )}
          </div>

          <div
            style={{
              borderTop: "1px solid var(--line)",
              marginTop: 12,
              paddingTop: 10,
              display: "grid",
              gap: 5,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11 }}>
              <span className="inline-note">Pelanggan berulang</span>
              <strong style={{ fontSize: 12 }}>
                {metrics.repeatCustomers} dari {metrics.totalCustomers}
              </strong>
            </div>
            {duplicates.length > 0 ? (
              <Link
                to="/pelanggan"
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  color: "var(--warn-ink)",
                }}
              >
                {duplicates.reduce((n, g) => n + g.ids.length, 0)} baris mungkin ganda,
                periksa di Pelanggan
              </Link>
            ) : (
              <Link className="link-strong" to="/pelanggan" style={{ fontSize: 11 }}>
                Buka database pelanggan
              </Link>
            )}
          </div>
        </section>
      </div>

      <section className="panel">
        <div className="panel-head">
          <h2 className="panel-title">Aktivitas Terbaru</h2>
        </div>
        {activity.length === 0 ? (
          <div className="state" style={{ border: "none", padding: 24 }}>
            <div className="state-icon">
              <CircleCheck size={26} strokeWidth={1.8} />
            </div>
            <h3>Belum ada aktivitas</h3>
            <p>Pesanan dan tiket yang masuk akan muncul di sini.</p>
          </div>
        ) : (
          <table>
            <tbody>
              {activity.map((row, i) => (
                <tr key={i}>
                  <td style={{ width: 24, color: "var(--muted-soft)" }}>
                    <PackageCheck size={14} strokeWidth={1.8} />
                  </td>
                  <td>{row.text}</td>
                  <td className="num mono" style={{ textAlign: "right" }}>
                    {dateTime(row.at)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </>
  );
}
