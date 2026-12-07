import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  Inbox,
  MailOpen,
  MessageSquarePlus,
  Search,
  Send,
} from "lucide-react";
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

  // Tidak memilih otomatis agar hitungan "belum dibaca" tidak berkurang sendiri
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
      <div className="page-head">
        <div>
          <div className="page-title-row">
            <h1 className="page-title">Kotak Masuk</h1>
            <span className="page-count">{conversations.length}</span>
          </div>
          <p className="page-sub">
            {totalUnread} belum dibaca • {totalUnanswered} menunggu balasan
          </p>
        </div>
        <div className="actions">
          <Badge kind="warn">Mode Catatan Lokal</Badge>
        </div>
      </div>

      <div className="tabs" role="tablist" aria-label="Filter status percakapan">
        <button
          type="button"
          role="tab"
          aria-selected={!unansweredOnly}
          className={`tab${!unansweredOnly ? " active" : ""}`}
          onClick={() => setUnansweredOnly(false)}
        >
          Semua <span className="tab-count">{conversations.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={unansweredOnly}
          className={`tab${unansweredOnly ? " active" : ""}`}
          onClick={() => setUnansweredOnly(true)}
        >
          Belum Dibalas <span className="tab-count">{totalUnanswered}</span>
        </button>
      </div>

      <div className="toolbar">
        <div className="toolbar-left">
          <div className="search-wrap">
            <Search size={14} strokeWidth={1.5} className="search-icon" aria-hidden="true" />
            <input
              type="search"
              placeholder="Cari nama atau isi pesan..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Cari percakapan"
            />
          </div>
          <select
            className="select-mini"
            value={channel}
            onChange={(e) => setChannel(e.target.value as Channel | "Semua")}
            aria-label="Filter kanal percakapan"
          >
            <option value="Semua">Semua kanal ({conversations.length})</option>
            {CHANNELS.map((ch) => {
              const count = conversations.filter((c) => c.channel === ch).length;
              if (count === 0) return null;
              return (
                <option key={ch} value={ch}>
                  {ch} ({count})
                </option>
              );
            })}
          </select>
        </div>
        <span className="inline-note">
          Balasan dicatat sebagai riwayat untuk dikirim manual via kanalnya.
        </span>
      </div>

      <div className="inbox">
        <section className="panel" style={{ padding: 12 }}>
          {visible.length === 0 ? (
            <div className="state" style={{ border: "none", padding: "28px 16px" }}>
              <div className="state-icon">
                <Inbox size={22} strokeWidth={1.5} />
              </div>
              <h3>Tidak ada percakapan</h3>
              <p>Ubah filter kanal atau kata kunci pencarian.</p>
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
                        {c.unread ? (
                          <span className="dot-unread" aria-label="belum dibaca" />
                        ) : null}
                        {nameOf(c.customerId)}
                      </span>
                      <span className="when">{last ? timeOnly(last.at) : "-"}</span>
                    </span>
                    <span className="snippet">
                      {last
                        ? `${last.direction === "keluar" ? "Kamu: " : ""}${last.text}`
                        : "Belum ada pesan"}
                    </span>
                    <span className="top" style={{ marginTop: 2 }}>
                      <span className="inline-note" style={{ fontSize: 11 }}>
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
            <div className="panel-head" style={{ alignItems: "flex-start" }}>
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                  <h2 className="panel-title">{nameOf(selected.customerId)}</h2>
                  <Badge kind="mute">{selected.channel}</Badge>
                </div>
                <div className="meta-row" style={{ marginTop: 4 }}>
                  <span className="mono">{customer?.phone || "tanpa nomor"}</span>
                  <span>{customerOrders} pesanan</span>
                  <span>{customerTickets} tiket</span>
                  <span>Terakhir {dateTime(selected.updatedAt)}</span>
                  <Link className="link-strong" to={`/pelanggan/${selected.customerId}`}>
                    Profil <ArrowUpRight size={12} strokeWidth={1.5} style={{ verticalAlign: "-1px" }} />
                  </Link>
                </div>
              </div>
              <div className="actions">
                <button className="btn btn-sm" type="button" onClick={toggleUnread}>
                  <MailOpen size={14} strokeWidth={1.5} />
                  {selected.unread ? "Dibaca" : "Belum dibaca"}
                </button>
                {selected.ticketCode ? (
                  <Link className="btn btn-sm btn-soft" to="/tiket">
                    {selected.ticketCode} <ArrowUpRight size={13} strokeWidth={1.5} />
                  </Link>
                ) : (
                  <button className="btn btn-sm btn-primary" type="button" onClick={makeTicket}>
                    <MessageSquarePlus size={14} strokeWidth={1.5} /> Jadikan tiket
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
                    {m.by ? ` • ${m.by}` : ""}
                  </span>
                </div>
              ))}
            </div>

            <div className="reply-box">
              <textarea
                value={reply}
                onChange={(e) => setReply(e.target.value)}
                placeholder="Tulis balasan untuk dicatat ke riwayat percakapan..."
                aria-label="Balasan"
              />
              <div style={{ display: "flex", justifyContent: "flex-end" }}>
                <button
                  className="btn btn-primary"
                  type="button"
                  onClick={sendReply}
                  disabled={!reply.trim()}
                >
                  <Send size={14} strokeWidth={1.5} /> Catat balasan
                </button>
              </div>
            </div>
          </section>
        ) : (
          <section className="panel">
            <div className="state" style={{ border: "none" }}>
              <div className="state-icon">
                <Inbox size={24} strokeWidth={1.5} />
              </div>
              <h3>Pilih percakapan</h3>
              <p>Klik salah satu percakapan di daftar kiri untuk membaca dan mencatat balasan.</p>
            </div>
          </section>
        )}
      </div>
    </>
  );
}
