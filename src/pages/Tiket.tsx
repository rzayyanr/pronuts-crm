import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { CircleCheck, Inbox, Plus } from "lucide-react";
import { useCrm } from "../data/useCrm";
import { repo } from "../data/repository";
import { TICKET_STATUSES, type TicketStatus, type Urgency } from "../domain/types";
import { TicketStatusBadge, UrgencyBadge } from "../components/Badges";
import {
  ageMinutes,
  formatAge,
  isOverdue,
  isUnresponded,
  sortTickets,
  summarizeTickets,
} from "../domain/tickets";
import { dateTime } from "../lib/format";

type StatusFilter = "Semua" | TicketStatus;
type UrgencyFilter = "Semua" | Urgency;

const STATUS_FILTERS: StatusFilter[] = ["Semua", ...TICKET_STATUSES];
const URGENCY_FILTERS: UrgencyFilter[] = ["Semua", "Tinggi", "Sedang", "Rendah"];

export function Tiket() {
  const { state, refresh } = useCrm();
  const [filter, setFilter] = useState<StatusFilter>("Semua");
  const [urgency, setUrgency] = useState<UrgencyFilter>("Semua");
  const [query, setQuery] = useState("");

  const summary = useMemo(() => summarizeTickets(state.tickets), [state.tickets]);
  const customerName = useMemo(() => {
    const map = new Map(state.customers.map((c) => [c.id, c.name]));
    return (id: string) => map.get(id) ?? "Pelanggan tidak dikenal";
  }, [state.customers]);

  const tickets = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = state.tickets
      .filter((t) => (filter === "Semua" ? true : t.status === filter))
      .filter((t) => (urgency === "Semua" ? true : t.urgency === urgency))
      .filter((t) => {
        if (!q) return true;
        return (
          t.code.toLowerCase().includes(q) ||
          t.summary.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q) ||
          customerName(t.customerId).toLowerCase().includes(q)
        );
      });
    return sortTickets(filtered);
  }, [state.tickets, filter, urgency, query, customerName]);

  const changeStatus = (ticketId: string, status: TicketStatus) => {
    repo.updateTicketStatus(ticketId, status);
    refresh();
  };

  const countByStatus = (s: StatusFilter) =>
    s === "Semua"
      ? state.tickets.length
      : state.tickets.filter((t) => t.status === s).length;

  const isFiltered = filter !== "Semua" || urgency !== "Semua" || query.trim() !== "";

  return (
    <>
      <div className="crumb">Layanan</div>
      <div className="page-head">
        <div>
          <h1 className="page-title">Tiket Keluhan</h1>
          <p className="page-sub">
            Semua keluhan dari enam kanal dalam satu antrean. Ambil tiket, catat
            tindakan, lalu selesaikan.
          </p>
        </div>
        <div className="actions">
          <button className="btn" type="button" disabled title="Belum dikerjakan">
            Ekspor
          </button>
          <button
            className="btn btn-primary"
            type="button"
            disabled
            title="Belum dikerjakan"
          >
            <Plus size={14} strokeWidth={2} /> Tiket Baru
          </button>
        </div>
      </div>

      <section className="panel" style={{ marginBottom: 14 }}>
        <div className="mini-stats">
          <div className="mini-stat">
            <div className="v">{summary.open}</div>
            <div className="l">Terbuka</div>
          </div>
          <div className="mini-stat">
            <div className="v">{summary.unresponded}</div>
            <div className="l">Belum direspons</div>
          </div>
          <div className="mini-stat">
            <div className="v">{summary.overdue}</div>
            <div className="l">Lewat target tanggap</div>
          </div>
          <div className="mini-stat">
            <div className="v">
              {summary.averageResponseMinutes > 0
                ? formatAge(summary.averageResponseMinutes)
                : "Belum ada"}
            </div>
            <div className="l">Rata-rata respon pertama</div>
          </div>
        </div>
      </section>

      <section className="panel">
        <div className="panel-head">
          <h2 className="panel-title">Antrean Tiket</h2>
          <span className="inline-note">{tickets.length} tiket ditampilkan</span>
        </div>

        <div className="pills">
          {STATUS_FILTERS.map((f) => (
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

        <div
          style={{
            display: "flex",
            gap: 10,
            alignItems: "center",
            flexWrap: "wrap",
            marginBottom: 12,
          }}
        >
          <div className="field" style={{ maxWidth: 320, marginBottom: 0, flex: "1 1 240px" }}>
            <input
              type="search"
              placeholder="Cari kode, keluhan, atau nama pelanggan"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Cari tiket"
            />
          </div>
          <select
            className="select-mini"
            value={urgency}
            onChange={(e) => setUrgency(e.target.value as UrgencyFilter)}
            aria-label="Filter urgensi"
          >
            {URGENCY_FILTERS.map((u) => (
              <option key={u} value={u}>
                {u === "Semua" ? "Semua urgensi" : `Urgensi ${u}`}
              </option>
            ))}
          </select>
        </div>

        {tickets.length === 0 ? (
          <div className="state">
            <div className="state-icon">
              {isFiltered ? (
                <CircleCheck size={26} strokeWidth={1.8} />
              ) : (
                <Inbox size={26} strokeWidth={1.8} />
              )}
            </div>
            <h3>
              {isFiltered ? "Tidak ada tiket yang cocok" : "Antrean masih kosong"}
            </h3>
            <p>
              {isFiltered
                ? "Coba ubah filter status, filter urgensi, atau kata kunci pencarian."
                : "Keluhan dari Instagram, WhatsApp, Google Form, booth, konsinyasi, dan marketplace akan masuk ke sini."}
            </p>
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table>
              <thead>
                <tr>
                  <th>Keluhan</th>
                  <th>Pelanggan</th>
                  <th>Kategori</th>
                  <th>Urgensi</th>
                  <th>Status</th>
                  <th>Kanal</th>
                  <th>Masuk</th>
                  <th>Respon</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {tickets.map((ticket) => {
                  const overdue = isOverdue(ticket);
                  const unresponded = isUnresponded(ticket);
                  return (
                    <tr key={ticket.id}>
                      <td style={{ maxWidth: 260 }}>
                        <Link to={`/tiket/${ticket.id}`} className="link-strong mono">
                          {ticket.code}
                        </Link>
                        <div style={{ fontSize: 11, color: "var(--muted)", lineHeight: 1.35 }}>
                          {ticket.summary}
                        </div>
                      </td>
                      <td>
                        <strong style={{ fontSize: 12 }}>
                          {customerName(ticket.customerId)}
                        </strong>
                      </td>
                      <td>{ticket.category}</td>
                      <td>
                        <UrgencyBadge status={ticket.urgency} />
                      </td>
                      <td>
                        <TicketStatusBadge status={ticket.status} />
                        {overdue ? (
                          <div className="flag" style={{ marginTop: 4 }}>
                            lewat target
                          </div>
                        ) : null}
                      </td>
                      <td>{ticket.channel}</td>
                      <td className="num mono">
                        {dateTime(ticket.createdAt)}
                        <div style={{ fontSize: 10, color: "var(--muted-soft)" }}>
                          {formatAge(ageMinutes(ticket.createdAt))} lalu
                        </div>
                      </td>
                      <td className="num mono">
                        {typeof ticket.firstResponseMinutes === "number"
                          ? formatAge(ticket.firstResponseMinutes)
                          : "-"}
                        {unresponded ? (
                          <div style={{ fontSize: 10, color: "var(--muted-soft)" }}>
                            belum direspons
                          </div>
                        ) : null}
                      </td>
                      <td>
                        <div className="row-actions">
                          <select
                            className="select-mini"
                            value={ticket.status}
                            onChange={(e) =>
                              changeStatus(ticket.id, e.target.value as TicketStatus)
                            }
                            aria-label={`Ubah status ${ticket.code}`}
                          >
                            {TICKET_STATUSES.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                          <Link className="btn" style={{ padding: "5px 12px" }} to={`/tiket/${ticket.id}`}>
                            Buka
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <p className="hint">
        Urutan antrean: tiket terbuka lebih dulu, yang sudah lewat target tanggap
        di atas, lalu menurut urgensi. Target tanggap 2 jam untuk urgensi tinggi,
        8 jam sedang, dan 24 jam rendah.
      </p>
    </>
  );
}
