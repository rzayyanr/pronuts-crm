import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Inbox, MailOpen, MessageSquarePlus, Send } from "lucide-react";
import { useCrm } from "../data/useCrm";
import { repo } from "../data/repository";
import { CHANNELS, type Channel } from "../domain/types";
import {
  filterConversations,
  isUnanswered,
  lastMessage,
  sortConversations,
  unreadCount,
} from "../domain/inbox";
import { Badge } from "../components/Badges";
import { dateTime, timeOnly } from "../lib/format";

export function KotakMasuk() {
  const { state, refresh } = useCrm();
  const [channel, setChannel] = useState<Channel | "Semua">("Semua");
  const [unansweredOnly, setUnansweredOnly] = useState(false);
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [reply, setReply] = useState("");

  const conversations = useMemo(
    () => state.conversations ?? [],
    [state.conversations],
  );

  const nameOf = useMemo(() => {
    const map = new Map(state.customers.map((c) => [c.id, c.name]));
    return (id: string) => map.get(id) ?? "Pelanggan tidak dikenal";
  }, [state.customers]);

  const visible = useMemo(
    () =>
      sortConversations(
        filterConversations(conversations, { channel, unansweredOnly, query }, nameOf),
      ),
    [conversations, channel, unansweredOnly, query, nameOf],
  );

  // Tidak memilih otomatis: percakapan baru dianggap dibuka setelah diklik,
  // supaya hitungan "belum dibaca" tidak berkurang sendiri saat halaman dibuka.
  const selected = visible.find((c) => c.id === selectedId) ?? null;
  const customer = selected
    ? state.customers.find((c) => c.id === selected.customerId)
    : undefined;
  const customerOrders = selected
    ? state.orders.filter((o) => o.customerId === selected.customerId).length
    : 0;
  const customerTickets = selected
    ? state.tickets.filter((t) => t.customerId === selected.customerId).length
    : 0;

  const totalUnread = unreadCount(conversations);
  const totalUnanswered = conversations.filter(isUnanswered).length;

  const open = (id: string, unread: boolean) => {
    setSelectedId(id);
    setReply("");
    if (unread) {
      repo.setConversationUnread(id, false);
      refresh();
    }
  };

  const sendReply = () => {
    if (!selected || !reply.trim()) return;
    repo.recordReply(selected.id, reply);
    setReply("");
    refresh();
  };

  const makeTicket = () => {
    if (!selected) return;
    repo.createTicketFromConversation(selected.id);
    refresh();
  };

  const toggleUnread = () => {
    if (!selected) return;
    repo.setConversationUnread(selected.id, !selected.unread);
    refresh();
  };

  return (
    <>
      <div className="crumb">Utama</div>
      <div className="page-head">
        <div>
          <h1 className="page-title">Kotak Masuk</h1>
          <p className="page-sub">
            Percakapan dari semua kanal dalam satu tempat. {totalUnread} belum dibaca,
            dan {totalUnanswered} menunggu balasan.
          </p>
        </div>
      </div>

      <div className="notice warn" style={{ marginBottom: 14 }}>
        <strong>Percakapan dicatat, bukan ditarik langsung</strong>
        Aplikasi ini belum terhubung ke WhatsApp atau Instagram. Isi percakapan di
        sini adalah salinan yang tersimpan di peramban, dan balasan yang kamu tulis
        dicatat sebagai riwayat untuk dikirim sendiri lewat kanalnya.
      </div>

      <div className="inbox">
        <section className="panel">
          <div className="panel-head">
            <h2 className="panel-title">Percakapan</h2>
            <span className="inline-note">{visible.length} tampil</span>
          </div>

          <div className="pills" style={{ marginBottom: 8 }}>
            <button
              type="button"
              className={`pill${channel === "Semua" ? " active" : ""}`}
              onClick={() => setChannel("Semua")}
            >
              Semua ({conversations.length})
            </button>
            {CHANNELS.map((ch) => {
              const count = conversations.filter((c) => c.channel === ch).length;
              if (count === 0) return null;
              return (
                <button
                  key={ch}
                  type="button"
                  className={`pill${channel === ch ? " active" : ""}`}
                  onClick={() => setChannel(ch)}
                >
                  {ch} ({count})
                </button>
              );
            })}
          </div>

          <div style={{ display: "flex", gap: 8, marginBottom: 10, alignItems: "center" }}>
            <button
              type="button"
              className={`pill${unansweredOnly ? " active" : ""}`}
              onClick={() => setUnansweredOnly(!unansweredOnly)}
              aria-pressed={unansweredOnly}
            >
              Belum dibalas ({totalUnanswered})
            </button>
          </div>

          <div className="field" style={{ marginBottom: 10 }}>
            <input
              type="search"
              placeholder="Cari nama atau isi pesan"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Cari percakapan"
            />
          </div>

          {visible.length === 0 ? (
            <div className="state" style={{ padding: "28px 18px" }}>
              <div className="state-icon">
                <Inbox size={24} strokeWidth={1.8} />
              </div>
              <h3>Tidak ada percakapan</h3>
              <p>Coba ubah filter kanal atau kata kunci pencarian.</p>
            </div>
          ) : (
            <div className="chat-list">
              {visible.map((c) => {
                const last = lastMessage(c);
                const active = selected?.id === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    className={`chat-item${active ? " active" : ""}`}
                    onClick={() => open(c.id, c.unread)}
                    aria-pressed={active}
                  >
                    <span className="top">
                      <span className="who">
                        {c.unread ? <span className="dot-unread" aria-label="belum dibaca" /> : null}
                        {nameOf(c.customerId)}
                      </span>
                      <span className="when">
                        {last ? timeOnly(last.at) : "-"}
                      </span>
                    </span>
                    <span className="snippet">
                      {last ? `${last.direction === "keluar" ? "Kamu: " : ""}${last.text}` : "Belum ada pesan"}
                    </span>
                    <span className="top">
                      <span className="inline-note" style={{ fontSize: 10 }}>
                        {c.channel}
                      </span>
                      {c.ticketCode ? (
                        <Badge kind="mute">{c.ticketCode}</Badge>
                      ) : isUnanswered(c) ? (
                        <span className="flag">perlu dibalas</span>
                      ) : null}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {selected ? (
          <section className="panel">
            <div className="panel-head">
              <div>
                <h2 className="panel-title">{nameOf(selected.customerId)}</h2>
                <div className="meta-row" style={{ marginTop: 4 }}>
                  <span>{selected.channel}</span>
                  <span>{selected.messages.length} pesan</span>
                  <span>Terakhir {dateTime(selected.updatedAt)}</span>
                </div>
              </div>
              <div className="actions">
                <button className="btn" type="button" onClick={toggleUnread}>
                  <MailOpen size={14} strokeWidth={2} />
                  {selected.unread ? "Tandai dibaca" : "Tandai belum dibaca"}
                </button>
                {selected.ticketCode ? (
                  <Link className="btn" to="/tiket">
                    <Badge kind="ok">{selected.ticketCode}</Badge> Lihat tiket
                  </Link>
                ) : (
                  <button className="btn btn-primary" type="button" onClick={makeTicket}>
                    <MessageSquarePlus size={14} strokeWidth={2} /> Jadikan tiket
                  </button>
                )}
              </div>
            </div>

            <div className="chat">
              {selected.messages.map((m) => (
                <div
                  key={m.id}
                  className={`bubble ${m.direction === "masuk" ? "in" : "out"}`}
                >
                  {m.text}
                  <span className="meta">
                    {timeOnly(m.at)}
                    {m.by ? `, ${m.by}` : ""}
                  </span>
                </div>
              ))}
            </div>

            <div className="reply-box">
              <textarea
                value={reply}
                onChange={(e) => setReply(e.target.value)}
                placeholder="Tulis balasan, lalu kirim sendiri lewat kanalnya."
                aria-label="Balasan"
              />
              <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                <span className="inline-note">
                  Balasan dicatat sebagai riwayat, bukan dikirim otomatis.
                </span>
                <button
                  className="btn btn-primary"
                  type="button"
                  onClick={sendReply}
                  disabled={!reply.trim()}
                >
                  <Send size={14} strokeWidth={2} /> Catat balasan
                </button>
              </div>
            </div>

            <div className="notice" style={{ marginTop: 12 }}>
              <strong>Ringkas pelanggan</strong>
              Nomor {customer?.phone || "belum ada"}, {customerOrders} pesanan,{" "}
              {customerTickets} tiket.{" "}
              <Link className="link-strong" to={`/pelanggan/${selected.customerId}`}>
                Buka profil
              </Link>
            </div>
          </section>
        ) : (
          <section className="panel">
            <div className="state">
              <div className="state-icon">
                <Inbox size={26} strokeWidth={1.8} />
              </div>
              <h3>Pilih percakapan</h3>
              <p>Percakapan yang kamu buka akan tampil di sini.</p>
            </div>
          </section>
        )}
      </div>
    </>
  );
}
