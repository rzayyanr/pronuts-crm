import type {
  Broadcast,
  CrmState,
  Metrics,
  OrderStatus,
  Staff,
  Ticket,
  TicketEvent,
  TicketStatus,
} from "../domain/types";
import { ageMinutes, formatAge } from "../domain/tickets";
import {
  appendMessage,
  ensureConversations,
  nextTicketCode,
  ticketSummaryFrom,
  withUnread,
} from "../domain/inbox";
import {
  activeCustomers,
  applyMerge,
  revertMerge,
  type MergeOptions,
} from "../domain/customers";
import { seedState } from "./seed";

const STORAGE_KEY = "prontus.crm.state.v1";
const SESSION_KEY = "prontus.crm.session.v1";

/** Kata sandi demo. Bukan autentikasi sungguhan, hanya untuk memisahkan sesi. */
export const DEMO_PASSWORD = "pronuts123";

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function readState(): CrmState {
  if (typeof localStorage === "undefined") return clone(seedState);
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    const fresh = clone(seedState);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    return fresh;
  }
  try {
    const parsed = JSON.parse(raw) as CrmState;
    if (!parsed || parsed.version !== seedState.version) {
      const fresh = clone(seedState);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
      return fresh;
    }
    const migrated = ensureConversations(parsed, seedState.conversations ?? []);
    if (migrated.changed) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated.state));
    }
    return migrated.state;
  } catch {
    const fresh = clone(seedState);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    return fresh;
  }
}

function writeState(state: CrmState): void {
  if (typeof localStorage === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

const sameLocalDay = (iso: string, ref: Date): boolean => {
  const d = new Date(iso);
  return (
    d.getFullYear() === ref.getFullYear() &&
    d.getMonth() === ref.getMonth() &&
    d.getDate() === ref.getDate()
  );
};

export function computeMetrics(state: CrmState): Metrics {
  const now = new Date();
  const todaysOrders = state.orders.filter(
    (o) => sameLocalDay(o.createdAt, now) && o.status !== "Dibatalkan",
  );
  const activeBatches = new Set(
    state.orders.filter((o) => o.status === "Diproses").map((o) => o.batch),
  );
  const readyForPickup = state.orders.filter(
    (o) => o.status === "Siap Diambil",
  ).length;
  const openTickets = state.tickets.filter((t) => t.status !== "Selesai").length;

  const responseSamples = state.tickets
    .map((t) => t.firstResponseMinutes)
    .filter((v): v is number => typeof v === "number");
  const averageResponseMinutes = responseSamples.length
    ? Math.round(
        responseSamples.reduce((a, b) => a + b, 0) / responseSamples.length,
      )
    : 0;

  const ratings = state.feedback.map((f) => f.rating);
  const csat = ratings.length
    ? Math.round((ratings.reduce((a, b) => a + b, 0) / ratings.length) * 10) / 10
    : 0;

  const ordersPerCustomer = new Map<string, number>();
  for (const o of state.orders) {
    if (o.status === "Dibatalkan") continue;
    ordersPerCustomer.set(
      o.customerId,
      (ordersPerCustomer.get(o.customerId) ?? 0) + 1,
    );
  }
  const repeatCustomers = [...ordersPerCustomer.values()].filter(
    (n) => n > 1,
  ).length;

  return {
    ordersToday: todaysOrders.length,
    activeBatches: activeBatches.size,
    readyForPickup,
    openTickets,
    averageResponseMinutes,
    csat,
    repeatCustomers,
    totalCustomers: activeCustomers(state.customers).length,
  };
}

const eventId = () =>
  `ev-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;

/** Siapa yang melakukan aksi, dibaca dari sesi yang sedang aktif. */
function actorName(): string {
  return repo.currentStaff()?.name ?? "Staf layanan";
}

/** Menambahkan satu kejadian ke riwayat tiket tanpa mengubah objek aslinya. */
function appendEvent(ticket: Ticket, event: Omit<TicketEvent, "id">): Ticket {
  return {
    ...ticket,
    events: [...(ticket.events ?? []), { id: eventId(), ...event }],
  };
}

export const repo = {
  getState(): CrmState {
    return readState();
  },

  resetDemo(): CrmState {
    const fresh = clone(seedState);
    writeState(fresh);
    return fresh;
  },

  updateOrderStatus(orderId: string, status: OrderStatus): CrmState {
    const state = readState();
    const now = new Date().toISOString();
    state.orders = state.orders.map((o) =>
      o.id === orderId ? { ...o, status, updatedAt: now } : o,
    );
    writeState(state);
    return state;
  },

  updateTicketStatus(ticketId: string, status: TicketStatus): CrmState {
    const state = readState();
    const now = new Date().toISOString();
    state.tickets = state.tickets.map((t) => {
      if (t.id !== ticketId || t.status === status) return t;
      const updated: Ticket = { ...t, status, updatedAt: now };
      return appendEvent(updated, {
        at: now,
        kind: "status",
        text: `Status diubah dari ${t.status} menjadi ${status}`,
        by: actorName(),
      });
    });
    writeState(state);
    return state;
  },

  /**
   * Mengambil alih tiket. Bila tiket belum pernah direspons, waktu tanggap
   * pertama dihitung dari selisih waktu masuk sampai sekarang.
   */
  claimTicket(ticketId: string): CrmState {
    const state = readState();
    const now = new Date();
    state.tickets = state.tickets.map((t) => {
      if (t.id !== ticketId) return t;
      const minutes = t.firstResponseMinutes ?? ageMinutes(t.createdAt, now);
      const updated: Ticket = {
        ...t,
        status: "Ditangani",
        firstResponseMinutes: minutes,
        updatedAt: now.toISOString(),
      };
      return appendEvent(updated, {
        at: now.toISOString(),
        kind: "respons",
        text: `Tiket diambil alih, respon pertama tercatat ${formatAge(minutes)} setelah masuk`,
        by: actorName(),
      });
    });
    writeState(state);
    return state;
  },

  addTicketNote(ticketId: string, text: string): CrmState {
    const note = text.trim();
    const state = readState();
    if (!note) return state;
    const now = new Date().toISOString();
    state.tickets = state.tickets.map((t) => {
      if (t.id !== ticketId) return t;
      const updated: Ticket = { ...t, internalNote: note, updatedAt: now };
      return appendEvent(updated, {
        at: now,
        kind: "catatan",
        text: note,
        by: actorName(),
      });
    });
    writeState(state);
    return state;
  },

  /**
   * Menggabungkan pelanggan ke satu induk. Pelanggan yang diserap hanya
   * ditandai, tidak dihapus, sehingga penggabungan bisa dibatalkan.
   */
  mergeCustomers(
    survivorId: string,
    absorbedIds: string[],
    options: MergeOptions = {},
  ): CrmState {
    const state = readState();
    const result = applyMerge(state, survivorId, absorbedIds, {
      ...options,
      by: options.by ?? actorName(),
    });
    if (!result) return state;
    writeState(result.state);
    return result.state;
  },

  undoMerge(mergeId: string): CrmState {
    const state = readState();
    const next = revertMerge(state, mergeId);
    if (next !== state) writeState(next);
    return next;
  },

  /** Mengganti seluruh data dengan berkas cadangan yang sudah diperiksa. */
  importState(state: CrmState): CrmState {
    writeState(state);
    return state;
  },

  addStaff(name: string, email: string, role: Staff["role"]): CrmState {
    const state = readState();
    const nextId = `stf-${Date.now()}`;
    state.staff = [
      ...state.staff,
      { id: nextId, name: name.trim(), email: email.trim().toLowerCase(), role },
    ];
    writeState(state);
    return state;
  },

  removeStaff(staffId: string): CrmState {
    const state = readState();
    state.staff = state.staff.filter((s) => s.id !== staffId);
    writeState(state);
    return state;
  },

  /**
   * Menyimpan draf pesan beserta daftar penerimanya. Tidak ada pengiriman:
   * kanal WhatsApp dan Instagram belum terhubung ke aplikasi ini.
   */
  saveBroadcast(input: Omit<Broadcast, "id" | "at" | "by">): CrmState {
    const state = readState();
    const record: Broadcast = {
      ...input,
      id: `bc-${Date.now()}-${Math.random().toString(16).slice(2, 7)}`,
      at: new Date().toISOString(),
      by: actorName(),
    };
    state.broadcasts = [record, ...(state.broadcasts ?? [])];
    writeState(state);
    return state;
  },

  /** Mencatat balasan ke percakapan. Pesan tidak dikirim ke kanal aslinya. */
  recordReply(conversationId: string, text: string): CrmState {
    const state = readState();
    const now = new Date().toISOString();
    state.conversations = (state.conversations ?? []).map((c) =>
      c.id === conversationId ? appendMessage(c, text, actorName(), now) : c,
    );
    writeState(state);
    return state;
  },

  setConversationUnread(conversationId: string, unread: boolean): CrmState {
    const state = readState();
    state.conversations = (state.conversations ?? []).map((c) =>
      c.id === conversationId ? withUnread(c, unread) : c,
    );
    writeState(state);
    return state;
  },

  /** Mengubah percakapan menjadi tiket keluhan dan menautkan kodenya. */
  createTicketFromConversation(conversationId: string): CrmState {
    const state = readState();
    const conversation = (state.conversations ?? []).find(
      (c) => c.id === conversationId,
    );
    if (!conversation || conversation.ticketCode) return state;

    const now = new Date().toISOString();
    const code = nextTicketCode(state.tickets);
    const ticket: Ticket = {
      id: `tkt-${Date.now()}`,
      code,
      customerId: conversation.customerId,
      summary: ticketSummaryFrom(conversation),
      category: "Pertanyaan Umum",
      urgency: "Sedang",
      status: "Baru",
      channel: conversation.channel,
      createdAt: now,
      updatedAt: now,
      events: [
        {
          id: `ev-${Date.now()}`,
          at: now,
          kind: "dibuat",
          text: `Tiket dibuat dari percakapan ${conversation.channel}`,
          by: actorName(),
        },
      ],
    };

    state.tickets = [ticket, ...state.tickets];
    state.conversations = (state.conversations ?? []).map((c) =>
      c.id === conversationId ? { ...c, ticketCode: code, unread: false } : c,
    );
    writeState(state);
    return state;
  },

  login(email: string, password: string): Staff | null {
    const state = readState();
    const staff = state.staff.find(
      (s) => s.email.toLowerCase() === email.trim().toLowerCase(),
    );
    if (!staff || password !== DEMO_PASSWORD) return null;
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(SESSION_KEY, JSON.stringify(staff));
    }
    return staff;
  },

  currentStaff(): Staff | null {
    if (typeof localStorage === "undefined") return null;
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as Staff;
    } catch {
      return null;
    }
  },

  logout(): void {
    if (typeof localStorage === "undefined") return;
    localStorage.removeItem(SESSION_KEY);
  },
};
