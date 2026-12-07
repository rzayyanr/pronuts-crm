import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  CircleCheck,
  Download,
  Inbox,
  Plus,
  Search,
  Send,
} from "lucide-react";
import { useCrm } from "../data/useCrm";
import { repo } from "../data/repository";
import { TICKET_STATUSES, type Ticket, type TicketStatus, type Urgency } from "../domain/types";
import { Badge, TicketStatusBadge, UrgencyBadge } from "../components/Badges";
import { TickMeter } from "../components/TickMeter";
import { Drawer } from "../components/Drawer";
import {
  SLA_MINUTES,
  ageMinutes,
  deriveTimeline,
  formatAge,
  formatDuration,
  isOpen,
  isOverdue,
  isUnresponded,
  slaRemaining,
  sortTickets,
  summarizeTickets,
} from "../domain/tickets";
import { downloadCsvFile, rowsToCsv } from "../lib/csv";
import { dateTime } from "../lib/format";

type StatusFilter = "Semua" | TicketStatus;
type UrgencyFilter = "Semua" | Urgency;

const STATUS_FILTERS: StatusFilter[] = ["Semua", ...TICKET_STATUSES];
const URGENCY_FILTERS: UrgencyFilter[] = ["Semua", "Tinggi", "Sedang", "Rendah"];

function slaMeterProps(ticket: Ticket): { filled: number; tone: "ok" | "warn" | "danger"; label: string } {
  if (!isOpen(ticket)) {
    return { filled: 10, tone: "ok", label: "Selesai" };
  }
  const target = SLA_MINUTES[ticket.urgency];
  const remaining = slaRemaining(ticket);
  if (remaining <= 0) {
    return { filled: 10, tone: "danger", label: `-${formatAge(Math.abs(remaining))}` };
  }
  const ratio = remaining / target;
  const filled = Math.max(1, Math.min(10, Math.round(ratio * 10)));
  return {
    filled,
    tone: ratio <= 0.45 ? "warn" : "ok",
    label: formatAge(remaining),
  };
}

export function Tiket() {
  const { state, refresh } = useCrm();
  const [filter, setFilter] = useState<StatusFilter>("Semua");
  const [urgency, setUrgency] = useState<UrgencyFilter>("Semua");
  const [query, setQuery] = useState("");
  const [activeId, setActiveId] = useState<string | null>(null);
  const [drawerTab, setDrawerTab] = useState<"riwayat" | "catatan">("riwayat");
  const [note, setNote] = useState("");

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

  const activeTicket = useMemo(
    () => state.tickets.find((t) => t.id === activeId) ?? null,
    [state.tickets, activeId],
  );

  const activeTimeline = useMemo(
    () => (activeTicket ? deriveTimeline(activeTicket) : []),
    [activeTicket],
  );

  const changeStatus = (ticketId: string, status: TicketStatus) => {
    repo.updateTicketStatus(ticketId, status);
    refresh();
  };

  const claim = (ticketId: string) => {
    repo.claimTicket(ticketId);
    refresh();
  };

  const saveNote = () => {
    if (!activeTicket || !note.trim()) return;
    repo.addTicketNote(activeTicket.id, note);
    setNote("");
    refresh();
  };

  const exportCsv = () => {
    const header = ["Kode", "Ringkasan", "Pelanggan", "Kategori", "Urgensi", "Status", "Kanal", "Masuk", "Respon (mnt)"];
    const rows = tickets.map((t) => [
      t.code,
      t.summary,
      customerName(t.customerId),
      t.category,
      t.urgency,
      t.status,
      t.channel,
      dateTime(t.createdAt),
      typeof t.firstResponseMinutes === "number" ? String(t.firstResponseMinutes) : "",
    ]);
    downloadCsvFile("pronuts-tiket.csv", rowsToCsv([header, ...rows]));
  };

  const countByStatus = (s: StatusFilter) =>
    s === "Semua"
      ? state.tickets.length
      : state.tickets.filter((t) => t.status === s).length;

  const isFiltered = filter !== "Semua" || urgency !== "Semua" || query.trim() !== "";

  return (
    <>
      <div className="page-head">
        <div>
          <div className="page-title-row">
            <h1 className="page-title">Tiket Keluhan</h1>
            <span className="page-count">{state.tickets.length}</span>
          </div>
          <p className="page-sub">
            Target SLA: Tinggi 2 j • Sedang 8 j • Rendah 24 j
          </p>
        </div>
        <div className="actions">
          <button
            className="btn"
            type="button"
            onClick={exportCsv}
            disabled={tickets.length === 0}
          >
            <Download size={14} strokeWidth={1.5} /> Ekspor CSV
          </button>
          <button
            className="btn btn-primary"
            type="button"
            disabled
            title="Form tiket manual belum tersedia"
          >
            <Plus size={14} strokeWidth={1.5} /> Tiket Baru
          </button>
        </div>
      </div>

      {/* Unified SLA KPI Strip */}
      <section className="kpi-strip" aria-label="Ringkasan SLA tiket">
        <div className="kpi-cell">
          <div>
            <div className="kpi-label">Tiket Terbuka</div>
            <div className="kpi-value">{summary.open}</div>
            <div className="kpi-note">dari {summary.total} total</div>
          </div>
        </div>
        <div className="kpi-cell">
          <div>
            <div className="kpi-label">Belum Direspons</div>
            <div className={`kpi-value${summary.unresponded > 0 ? " warn" : ""}`}>
              {summary.unresponded}
            </div>
            <div className="kpi-note">perlu segera diambil</div>
          </div>
        </div>
        <div className="kpi-cell">
          <div>
            <div className="kpi-label">Lewat Target SLA</div>
            <div className={`kpi-value${summary.overdue > 0 ? " danger" : ""}`}>
              {summary.overdue}
            </div>
            <div className="kpi-note">prioritas teratas</div>
          </div>
        </div>
        <div className="kpi-cell">
          <div>
            <div className="kpi-label">Rata-rata Respon</div>
            <div className="kpi-value">
              {summary.averageResponseMinutes > 0
                ? formatAge(summary.averageResponseMinutes)
                : "-"}
            </div>
            <div className="kpi-note">respon pertama staf</div>
          </div>
        </div>
      </section>

      {/* Horizontal Underline Tabs */}
      <div className="tabs" role="tablist" aria-label="Filter status tiket">
        {STATUS_FILTERS.map((f) => (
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

      <div className="toolbar">
        <div className="toolbar-left">
          <div className="search-wrap">
            <Search size={14} strokeWidth={1.5} className="search-icon" aria-hidden="true" />
            <input
              type="search"
              placeholder="Cari kode, keluhan, atau pelanggan..."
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
        <span className="inline-note mono">{tickets.length} tampil</span>
      </div>

      {tickets.length === 0 ? (
        <div className="state">
          <div className="state-icon">
            {isFiltered ? (
              <CircleCheck size={24} strokeWidth={1.5} />
            ) : (
              <Inbox size={24} strokeWidth={1.5} />
            )}
          </div>
          <h3>{isFiltered ? "Tidak ada tiket yang cocok" : "Antrean masih kosong"}</h3>
          <p>Ubah filter status, urgensi, atau kata kunci pencarian.</p>
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Tiket & Keluhan</th>
                <th>Pelanggan</th>
                <th>Urgensi</th>
                <th>Status</th>
                <th>Sisa SLA</th>
                <th>Kanal</th>
                <th className="num">Masuk</th>
              </tr>
            </thead>
            <tbody>
              {tickets.map((ticket) => {
                const meter = slaMeterProps(ticket);
                const unresponded = isUnresponded(ticket);
                return (
                  <tr
                    key={ticket.id}
                    className={`row-clickable${activeId === ticket.id ? " row-selected" : ""}`}
                    onClick={() => {
                      setActiveId(ticket.id);
                      setDrawerTab("riwayat");
                      setNote("");
                    }}
                  >
                    <td style={{ maxWidth: 290 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <span className="mono" style={{ fontWeight: 600, color: "var(--olive)" }}>
                          {ticket.code}
                        </span>
                        <span className="inline-note">• {ticket.category}</span>
                      </div>
                      <div className="cell-primary" style={{ fontWeight: 500, marginTop: 2 }}>
                        {ticket.summary}
                      </div>
                    </td>
                    <td className="cell-primary">{customerName(ticket.customerId)}</td>
                    <td>
                      <UrgencyBadge status={ticket.urgency} />
                    </td>
                    <td>
                      <TicketStatusBadge status={ticket.status} />
                      {unresponded ? (
                        <div className="cell-sub">belum direspons</div>
                      ) : null}
                    </td>
                    <td>
                      <TickMeter filled={meter.filled} tone={meter.tone} label={meter.label} />
                    </td>
                    <td style={{ color: "var(--muted)" }}>{ticket.channel}</td>
                    <td className="num mono">
                      {dateTime(ticket.createdAt)}
                      <div className="cell-sub">{formatAge(ageMinutes(ticket.createdAt))} lalu</div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Floating Right Quick Ticket Drawer */}
      <Drawer
        open={Boolean(activeTicket)}
        title={activeTicket ? activeTicket.code : ""}
        subtitle={
          activeTicket
            ? `${customerName(activeTicket.customerId)} • ${activeTicket.channel} • ${formatDuration(ageMinutes(activeTicket.createdAt))} lalu`
            : undefined
        }
        onClose={() => setActiveId(null)}
        footer={
          activeTicket ? (
            <>
              <Link className="btn btn-sm" to={`/tiket/${activeTicket.id}`}>
                Halaman Penuh <ArrowUpRight size={13} strokeWidth={1.5} />
              </Link>
              <select
                className="select-mini"
                value={activeTicket.status}
                onChange={(e) =>
                  changeStatus(activeTicket.id, e.target.value as TicketStatus)
                }
                aria-label={`Ubah status ${activeTicket.code}`}
              >
                {TICKET_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </>
          ) : null
        }
      >
        {activeTicket ? (
          <>
            <div className="title-row">
              <TicketStatusBadge status={activeTicket.status} />
              <UrgencyBadge status={activeTicket.urgency} />
              <Badge kind="mute">{activeTicket.category}</Badge>
              {isOverdue(activeTicket) ? <Badge kind="danger">Lewat SLA</Badge> : null}
            </div>

            <p style={{ margin: 0, fontSize: 14, fontWeight: 500, lineHeight: 1.5 }}>
              {activeTicket.summary}
            </p>

            <div className="actions">
              {activeTicket.status === "Baru" ? (
                <button
                  className="btn btn-primary btn-sm"
                  type="button"
                  onClick={() => claim(activeTicket.id)}
                >
                  <ArrowRight size={14} strokeWidth={1.5} /> Ambil tiket
                </button>
              ) : null}
              {activeTicket.status !== "Selesai" ? (
                <button
                  className="btn btn-soft btn-sm"
                  type="button"
                  onClick={() => changeStatus(activeTicket.id, "Selesai")}
                >
                  <Check size={14} strokeWidth={1.5} /> Tandai selesai
                </button>
              ) : null}
              <Link
                className="btn btn-sm"
                to={`/pelanggan/${activeTicket.customerId}`}
              >
                Profil Pelanggan
              </Link>
            </div>

            <div className="tabs" role="tablist" style={{ marginBottom: 4 }}>
              <button
                type="button"
                role="tab"
                aria-selected={drawerTab === "riwayat"}
                className={`tab${drawerTab === "riwayat" ? " active" : ""}`}
                onClick={() => setDrawerTab("riwayat")}
              >
                Riwayat <span className="tab-count">{activeTimeline.length}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={drawerTab === "catatan"}
                className={`tab${drawerTab === "catatan" ? " active" : ""}`}
                onClick={() => setDrawerTab("catatan")}
              >
                Catatan Internal
              </button>
            </div>

            {drawerTab === "riwayat" ? (
              <ul className="timeline">
                {activeTimeline.map((entry, idx) => (
                  <li
                    key={idx}
                    className={
                      entry.kind === "respons" || entry.kind === "dibuat" ? "solid" : ""
                    }
                  >
                    <div className="when">{dateTime(entry.at)}</div>
                    <div className="what">{entry.text}</div>
                    {entry.by ? <div className="who">oleh {entry.by}</div> : null}
                  </li>
                ))}
              </ul>
            ) : (
              <div className="note-box">
                {activeTicket.internalNote ? (
                  <div className="notice">
                    <strong>Catatan terakhir</strong>
                    {activeTicket.internalNote}
                  </div>
                ) : (
                  <p className="inline-note" style={{ margin: 0 }}>
                    Belum ada catatan internal.
                  </p>
                )}
                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Tulis catatan tindakan untuk tim..."
                  aria-label="Catatan internal tiket"
                />
                <div style={{ display: "flex", justifyContent: "flex-end" }}>
                  <button
                    className="btn btn-primary btn-sm"
                    type="button"
                    onClick={saveNote}
                    disabled={!note.trim()}
                  >
                    <Send size={13} strokeWidth={1.5} /> Simpan catatan
                  </button>
                </div>
              </div>
            )}
          </>
        ) : null}
      </Drawer>
    </>
  );
}
