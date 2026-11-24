import type { Channel, Conversation, CrmState, Ticket } from "./types";

export const lastMessage = (conversation: Conversation) =>
  conversation.messages.at(-1);

/** Percakapan dianggap belum dibalas bila pesan terakhir datang dari pelanggan. */
export const isUnanswered = (conversation: Conversation): boolean =>
  lastMessage(conversation)?.direction === "masuk";

export const unreadCount = (list: Conversation[]): number =>
  list.filter((c) => c.unread).length;

export function sortConversations(list: Conversation[]): Conversation[] {
  return [...list].sort((a, b) => {
    if (a.unread !== b.unread) return a.unread ? -1 : 1;
    return a.updatedAt < b.updatedAt ? 1 : -1;
  });
}

export interface InboxFilter {
  channel: Channel | "Semua";
  unansweredOnly: boolean;
  query: string;
}

export function filterConversations(
  list: Conversation[],
  filter: InboxFilter,
  nameOf: (customerId: string) => string,
): Conversation[] {
  const q = filter.query.trim().toLowerCase();
  return list.filter((c) => {
    if (filter.channel !== "Semua" && c.channel !== filter.channel) return false;
    if (filter.unansweredOnly && !isUnanswered(c)) return false;
    if (!q) return true;
    return (
      nameOf(c.customerId).toLowerCase().includes(q) ||
      c.messages.some((m) => m.text.toLowerCase().includes(q))
    );
  });
}

export function appendMessage(
  conversation: Conversation,
  text: string,
  by: string,
  at: string,
): Conversation {
  return {
    ...conversation,
    unread: false,
    updatedAt: at,
    messages: [
      ...conversation.messages,
      {
        id: `${conversation.id}-m${conversation.messages.length + 1}-${Date.now()}`,
        at,
        direction: "keluar",
        text: text.trim(),
        by,
      },
    ],
  };
}

export const withUnread = (
  conversation: Conversation,
  unread: boolean,
): Conversation => ({ ...conversation, unread });

/** Kode tiket berikutnya, dihitung dari nomor terbesar yang sudah ada. */
export function nextTicketCode(tickets: Ticket[]): string {
  const max = tickets.reduce((highest, ticket) => {
    const digits = ticket.code.replace(/\D/g, "");
    const num = Number(digits);
    return Number.isFinite(num) && num > highest ? num : highest;
  }, 0);
  return `TKT-${String(max + 1).padStart(4, "0")}`;
}

/** Ringkasan tiket diambil dari pesan pertama pelanggan, dipotong agar rapi. */
export function ticketSummaryFrom(conversation: Conversation): string {
  const first =
    conversation.messages.find((m) => m.direction === "masuk") ??
    conversation.messages[0];
  const text = first?.text?.trim() || "Percakapan tanpa isi";
  return text.length > 80 ? `${text.slice(0, 77)}...` : text;
}

/**
 * Data lama belum punya percakapan. Fungsi ini menambahkannya tanpa menyentuh
 * pesanan, tiket, atau pelanggan yang sudah ada.
 */
export function ensureConversations(
  state: CrmState,
  seed: Conversation[],
): { state: CrmState; changed: boolean } {
  if (Array.isArray(state.conversations)) return { state, changed: false };
  return {
    state: {
      ...state,
      conversations: seed.map((c) => ({ ...c, messages: c.messages.map((m) => ({ ...m })) })),
    },
    changed: true,
  };
}
