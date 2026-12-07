import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, Check, Clock } from "lucide-react";
import { useCrm } from "../data/useCrm";
import { repo } from "../data/repository";
import { TICKET_STATUSES, type TicketStatus } from "../domain/types";
import { Badge, TicketStatusBadge, UrgencyBadge } from "../components/Badges";
import {
  SLA_MINUTES,
  ageMinutes,
  deriveTimeline,
  formatDuration,
  isOpen,
  isOverdue,
  slaRemaining,
} from "../domain/tickets";
import { dateTime, rupiah } from "../lib/format";

export function DetailTiket() {
  const { id } = useParams<{ id: string }>();
  const { state, refresh } = useCrm();
  const [note, setNote] = useState("");

  const ticket = useMemo(
    () => state.tickets.find((t) => t.id === id),
    [state.tickets, id],
  );

  const derived = useMemo(() => {
    if (!ticket) return null;
    const customer = state.customers.find((c) => c.id === ticket.customerId);
    const orders = state.orders.filter((o) => o.customerId === ticket.customerId);
    const activeOrders = orders.filter((o) => o.status !== "Dibatalkan");
    const relatedOrder = ticket.orderCode
      ? state.orders.find((o) => o.code === ticket.orderCode)
      : undefined;
    return {
      customer,
      orderCount: orders.length,
      totalSpend: activeOrders.reduce((sum, o) => sum + o.total, 0),
      relatedOrder,
      otherTickets: state.tickets.filter(
        (t) => t.customerId === ticket.customerId && t.id !== ticket.id,
      ),
      timeline: deriveTimeline(ticket),
      age: ageMinutes(ticket.createdAt),
      overdue: isOverdue(ticket),
    };
  }, [ticket, state]);

  if (!ticket || !derived) {
    return (
      <>
        <Link to="/tiket" className="back-link">
          <ArrowLeft size={13} strokeWidth={1.5} /> Kembali ke Tiket
        </Link>
        <div className="state">
          <div className="state-icon warn">
            <Clock size={26} strokeWidth={1.5} />
          </div>
          <h3>Tiket tidak ditemukan</h3>
          <p>
            Tiket dengan kode yang kamu buka tidak ada di data tersimpan. Mungkin
            sudah dihapus atau tautannya salah.
          </p>
          <Link className="btn" to="/tiket">
            Lihat semua tiket
          </Link>
        </div>
      </>
    );
  }

  const remaining = slaRemaining(ticket);

  const changeStatus = (status: TicketStatus) => {
    repo.updateTicketStatus(ticket.id, status);
    refresh();
  };

  const claim = () => {
    repo.claimTicket(ticket.id);
    refresh();
  };

  const saveNote = () => {
    if (!note.trim()) return;
    repo.addTicketNote(ticket.id, note);
    setNote("");
    refresh();
  };

  return (
    <>
      <Link to="/tiket" className="back-link">
        <ArrowLeft size={13} strokeWidth={1.5} /> Kembali ke Tiket
      </Link>

      <div className="page-head">
        <div>
          <h1 className="page-title">{ticket.code}</h1>
          <div className="title-row" style={{ marginTop: 8 }}>
            <TicketStatusBadge status={ticket.status} />
            <UrgencyBadge status={ticket.urgency} />
            <Badge kind="mute">{ticket.category}</Badge>
            {derived.overdue ? <span className="flag">Lewat target tanggap</span> : null}
          </div>
          <div className="meta-row">
            <span>Masuk {dateTime(ticket.createdAt)}</span>
            <span>{formatDuration(derived.age)} lalu</span>
            <span>Kanal {ticket.channel}</span>
          </div>
        </div>

        <div className="actions">
          {ticket.status === "Baru" ? (
            <button className="btn btn-primary" type="button" onClick={claim}>
              <ArrowRight size={14} strokeWidth={1.5} /> Ambil tiket
            </button>
          ) : null}
          {isOpen(ticket) ? (
            <button
              className="btn"
              type="button"
              onClick={() => changeStatus("Selesai")}
            >
              <Check size={14} strokeWidth={1.5} /> Tandai selesai
            </button>
          ) : (
            <button
              className="btn"
              type="button"
              onClick={() => changeStatus("Ditangani")}
            >
              Buka kembali
            </button>
          )}
          <select
            className="select-mini"
            value={ticket.status}
            onChange={(e) => changeStatus(e.target.value as TicketStatus)}
            aria-label="Ubah status tiket"
          >
            {TICKET_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="split">
        <div className="stack">
          <section className="panel">
            <div className="panel-head">
              <h2 className="panel-title">Keluhan</h2>
              <span className="inline-note">{ticket.channel}</span>
            </div>
            <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6 }}>
              {ticket.summary}
            </p>
            <div className="kv" style={{ marginTop: 16 }}>
              <div className="kv-row">
                <span>Pelanggan</span>
                <strong>{derived.customer?.name ?? "Pelanggan tidak dikenal"}</strong>
              </div>
              <div className="kv-row">
                <span>Pesanan terkait</span>
                <strong>
                  {derived.relatedOrder ? (
                    <Link className="link-strong mono" to="/pesanan">
                      {derived.relatedOrder.code}
                    </Link>
                  ) : (
                    "Tidak ada"
                  )}
                </strong>
              </div>
              <div className="kv-row">
                <span>Kategori</span>
                <strong>{ticket.category}</strong>
              </div>
              <div className="kv-row">
                <span>Target tanggap</span>
                <strong>{formatDuration(SLA_MINUTES[ticket.urgency])}</strong>
              </div>
            </div>
          </section>

          <section className="panel">
            <div className="panel-head">
              <h2 className="panel-title">Riwayat</h2>
              <span className="inline-note">{derived.timeline.length} kejadian</span>
            </div>
            <ul className="timeline">
              {derived.timeline.map((entry, i) => (
                <li
                  key={`${entry.at}-${i}`}
                  className={i === derived.timeline.length - 1 ? "solid" : ""}
                >
                  <div className="when">{dateTime(entry.at)}</div>
                  <div className="what">{entry.text}</div>
                  {entry.by ? <div className="who">oleh {entry.by}</div> : null}
                </li>
              ))}
            </ul>
          </section>

          <section className="panel">
            <div className="panel-head">
              <h2 className="panel-title">Catatan internal</h2>
              <span className="inline-note">Hanya terlihat oleh tim</span>
            </div>
            <div className="note-box">
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Tulis tindakan yang sudah dilakukan, misalnya sudah dihubungi lewat WhatsApp dan menunggu foto bukti."
                aria-label="Catatan internal baru"
              />
              <div className="row">
                <span className="inline-note">
                  {ticket.internalNote
                    ? `Catatan terakhir: ${ticket.internalNote}`
                    : "Belum ada catatan."}
                </span>
                <button
                  className="btn btn-primary"
                  type="button"
                  onClick={saveNote}
                  disabled={!note.trim()}
                >
                  Simpan catatan
                </button>
              </div>
            </div>
          </section>
        </div>

        <div className="stack">
          <section className="panel">
            <div className="panel-head">
              <h2 className="panel-title">Pelanggan</h2>
            </div>
            <div className="kv">
              <div className="kv-row">
                <span>Nama</span>
                <strong>{derived.customer?.name ?? "-"}</strong>
              </div>
              <div className="kv-row">
                <span>Nomor</span>
                <strong className="mono">{derived.customer?.phone ?? "-"}</strong>
              </div>
              <div className="kv-row">
                <span>Kanal awal</span>
                <strong>{derived.customer?.channel ?? "-"}</strong>
              </div>
              <div className="kv-row">
                <span>Varian favorit</span>
                <strong>{derived.customer?.favoriteFlavor ?? "-"}</strong>
              </div>
              <div className="kv-row">
                <span>Jumlah pesanan</span>
                <strong>{derived.orderCount}</strong>
              </div>
              <div className="kv-row">
                <span>Total belanja</span>
                <strong className="num">{rupiah(derived.totalSpend)}</strong>
              </div>
              <div className="kv-row">
                <span>Tiket lain</span>
                <strong>{derived.otherTickets.length}</strong>
              </div>
            </div>
          </section>

          <section className="panel">
            <div className="panel-head">
              <h2 className="panel-title">Waktu tanggap</h2>
            </div>
            <div className="kv">
              <div className="kv-row">
                <span>Respon pertama</span>
                <strong>
                  {typeof ticket.firstResponseMinutes === "number"
                    ? formatDuration(ticket.firstResponseMinutes)
                    : "Belum direspons"}
                </strong>
              </div>
              <div className="kv-row">
                <span>Umur tiket</span>
                <strong>{formatDuration(derived.age)}</strong>
              </div>
              <div className="kv-row">
                <span>Target</span>
                <strong>{formatDuration(SLA_MINUTES[ticket.urgency])}</strong>
              </div>
              <div className="kv-row">
                <span>Sisa waktu</span>
                <strong style={{ color: remaining < 0 ? "var(--danger)" : undefined }}>
                  {isOpen(ticket)
                    ? remaining > 0
                      ? `Sisa ${formatDuration(remaining)}`
                      : remaining === 0
                        ? "Tepat di batas target"
                        : `Lewat ${formatDuration(-remaining)}`
                    : "Tiket ditutup"}
                </strong>
              </div>
            </div>
          </section>
        </div>
      </div>

      <p className="hint">
        Mengambil tiket akan mencatat waktu respon pertama bila belum ada, dan
        angka rata-rata respon di Ringkasan ikut berubah.
      </p>
    </>
  );
}
