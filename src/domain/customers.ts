import type {
  CrmState,
  Customer,
  CustomerMerge,
  Feedback,
  Order,
  Ticket,
} from "./types";

export type DuplicateConfidence = "kuat" | "lemah";

export interface DuplicateGroup {
  ids: string[];
  confidence: DuplicateConfidence;
  reason: string;
  /** Anggota yang hanya terhubung lewat nama, biasanya karena tanpa nomor. */
  weakIds: string[];
}

export interface CustomerStats {
  orders: Order[];
  tickets: Ticket[];
  feedback: Feedback[];
  totalSpend: number;
  lastOrderAt?: string;
  averageRating: number;
}

export interface MergeOptions {
  by?: string;
  at?: string;
  name?: string;
  phone?: string;
  favoriteFlavor?: string;
}

const byNewest = <T extends { createdAt: string }>(a: T, b: T) =>
  a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0;

const newId = (prefix: string) =>
  `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2, 7)}`;

/** Pelanggan yang belum digabung ke pelanggan lain. */
export const activeCustomers = (customers: Customer[]): Customer[] =>
  customers.filter((c) => !c.mergedInto);

/**
 * Nomor telepon dinormalkan supaya bentuk penulisan yang berbeda tetap
 * dianggap sama: "0812-3344-5566", "081233445566", dan "+62 812 3344 5566"
 * semuanya menjadi "081233445566".
 */
export function normalizePhone(raw: string): string {
  const digits = (raw ?? "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("62")) return `0${digits.slice(2)}`;
  if (digits.startsWith("0")) return digits;
  if (digits.startsWith("8")) return `0${digits}`;
  return digits;
}

export function normalizeName(raw: string): string {
  return (raw ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Nama dianggap mirip bila sama persis setelah dirapikan, atau nama depan sama
 * dan kata berikutnya sama atau hanya berupa inisial. Dipakai hanya sebagai
 * petunjuk lemah, tidak pernah untuk menggabungkan otomatis.
 */
export function similarName(a: string, b: string): boolean {
  const na = normalizeName(a);
  const nb = normalizeName(b);
  if (!na || !nb) return false;
  if (na === nb) return true;

  const ta = na.split(" ");
  const tb = nb.split(" ");
  if (ta[0] !== tb[0]) return false;
  if (ta.length === 1 || tb.length === 1) return true;

  const sa = ta[1];
  const sb = tb[1];
  if (sa === sb) return true;
  return sa.startsWith(sb) || sb.startsWith(sa);
}

/**
 * Mencari kelompok pelanggan yang kemungkinan orang yang sama.
 * Nomor sama dianggap bukti kuat. Nama mirip hanya dipakai bila salah satu
 * pelanggan tidak punya nomor, karena nama mirip bisa saja dua orang berbeda.
 */
export function findDuplicateGroups(customers: Customer[]): DuplicateGroup[] {
  const active = activeCustomers(customers);
  const pairs: {
    a: string;
    b: string;
    confidence: DuplicateConfidence;
    reason: string;
  }[] = [];

  for (let i = 0; i < active.length; i++) {
    for (let j = i + 1; j < active.length; j++) {
      const a = active[i];
      const b = active[j];
      const pa = normalizePhone(a.phone);
      const pb = normalizePhone(b.phone);

      if (pa && pb && pa === pb) {
        pairs.push({
          a: a.id,
          b: b.id,
          confidence: "kuat",
          reason: "nomor telepon sama",
        });
      } else if (similarName(a.name, b.name) && (!pa || !pb)) {
        pairs.push({
          a: a.id,
          b: b.id,
          confidence: "lemah",
          reason: "nama mirip, salah satu tanpa nomor",
        });
      }
    }
  }

  const parent = new Map<string, string>();
  const find = (x: string): string => {
    let root = x;
    while (parent.get(root) !== root) root = parent.get(root) as string;
    return root;
  };
  const union = (a: string, b: string) => {
    if (!parent.has(a)) parent.set(a, a);
    if (!parent.has(b)) parent.set(b, b);
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent.set(ra, rb);
  };

  for (const pair of pairs) union(pair.a, pair.b);

  const buckets = new Map<string, string[]>();
  for (const id of parent.keys()) {
    const root = find(id);
    const list = buckets.get(root) ?? [];
    list.push(id);
    buckets.set(root, list);
  }

  const groups: DuplicateGroup[] = [];
  for (const ids of buckets.values()) {
    if (ids.length < 2) continue;
    const inside = pairs.filter((p) => ids.includes(p.a) && ids.includes(p.b));
    const strongIds = new Set(
      inside.filter((p) => p.confidence === "kuat").flatMap((p) => [p.a, p.b]),
    );
    const weakIds = ids.filter((id) => !strongIds.has(id));
    groups.push({
      ids,
      confidence: weakIds.length === 0 ? "kuat" : "lemah",
      reason: [...new Set(inside.map((p) => p.reason))].join(" serta "),
      weakIds,
    });
  }

  return groups.sort((a, b) => b.ids.length - a.ids.length);
}

/**
 * Induk usulan: pelanggan dengan pesanan aktif terbanyak, karena memindahkan
 * paling sedikit data. Bila jumlahnya sama, yang paling lama terdaftar dipakai.
 */
export function defaultSurvivor(
  ids: string[],
  customers: Customer[],
  orders: Order[],
): string | null {
  const members = customers.filter((c) => ids.includes(c.id) && !c.mergedInto);
  if (members.length === 0) return null;

  const orderCount = (id: string) =>
    orders.filter((o) => o.customerId === id && o.status !== "Dibatalkan").length;

  return [...members].sort((a, b) => {
    const diff = orderCount(b.id) - orderCount(a.id);
    if (diff !== 0) return diff;
    return a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : 0;
  })[0].id;
}

export function customerStats(state: CrmState, customerId: string): CustomerStats {
  const orders = state.orders
    .filter((o) => o.customerId === customerId)
    .sort(byNewest);
  const tickets = state.tickets
    .filter((t) => t.customerId === customerId)
    .sort(byNewest);
  const feedback = state.feedback
    .filter((f) => f.customerId === customerId)
    .sort(byNewest);

  const ratings = feedback.map((f) => f.rating);

  return {
    orders,
    tickets,
    feedback,
    totalSpend: orders
      .filter((o) => o.status !== "Dibatalkan")
      .reduce((sum, o) => sum + o.total, 0),
    lastOrderAt: orders[0]?.createdAt,
    averageRating: ratings.length
      ? Math.round((ratings.reduce((a, b) => a + b, 0) / ratings.length) * 10) / 10
      : 0,
  };
}

/**
 * Menggabungkan beberapa pelanggan ke satu induk. Pelanggan yang diserap tidak
 * dihapus, hanya ditandai `mergedInto`, dan seluruh catatan lamanya disimpan
 * supaya penggabungan bisa dibatalkan tanpa kehilangan data.
 */
export function applyMerge(
  state: CrmState,
  survivorId: string,
  absorbedIds: string[],
  options: MergeOptions = {},
): { state: CrmState; merge: CustomerMerge } | null {
  const survivor = state.customers.find((c) => c.id === survivorId && !c.mergedInto);
  if (!survivor) return null;

  const absorbed = state.customers.filter(
    (c) => absorbedIds.includes(c.id) && c.id !== survivorId && !c.mergedInto,
  );
  if (absorbed.length === 0) return null;

  const absorbedSet = new Set(absorbed.map((c) => c.id));
  const at = options.at ?? new Date().toISOString();

  const movedOrders: { id: string; from: string }[] = [];
  const orders = state.orders.map((o) => {
    if (!absorbedSet.has(o.customerId)) return o;
    movedOrders.push({ id: o.id, from: o.customerId });
    return { ...o, customerId: survivorId };
  });

  const movedTickets: { id: string; from: string }[] = [];
  const tickets = state.tickets.map((t) => {
    if (!absorbedSet.has(t.customerId)) return t;
    movedTickets.push({ id: t.id, from: t.customerId });
    return { ...t, customerId: survivorId };
  });

  const movedFeedback: { id: string; from: string }[] = [];
  const feedback = state.feedback.map((f) => {
    if (!absorbedSet.has(f.customerId)) return f;
    movedFeedback.push({ id: f.id, from: f.customerId });
    return { ...f, customerId: survivorId };
  });

  const phone =
    options.phone ?? (survivor.phone || absorbed.find((c) => c.phone)?.phone || "");
  const favoriteFlavor =
    options.favoriteFlavor ??
    survivor.favoriteFlavor ??
    absorbed.find((c) => c.favoriteFlavor)?.favoriteFlavor;

  const customers = state.customers.map((c) => {
    if (c.id === survivorId) {
      return {
        ...c,
        name: options.name ?? survivor.name,
        phone,
        favoriteFlavor,
      };
    }
    if (absorbedSet.has(c.id)) return { ...c, mergedInto: survivorId };
    return c;
  });

  const merge: CustomerMerge = {
    id: newId("mrg"),
    at,
    by: options.by,
    survivorId,
    survivorBefore: { ...survivor },
    absorbed: absorbed.map((c) => ({ ...c })),
    moved: { orders: movedOrders, tickets: movedTickets, feedback: movedFeedback },
  };

  return {
    state: {
      ...state,
      customers,
      orders,
      tickets,
      feedback,
      merges: [...(state.merges ?? []), merge],
    },
    merge,
  };
}

/** Mengembalikan keadaan persis seperti sebelum penggabungan. */
export function revertMerge(state: CrmState, mergeId: string): CrmState {
  const merge = (state.merges ?? []).find((m) => m.id === mergeId);
  if (!merge || merge.revertedAt) return state;

  const restore = new Map(merge.absorbed.map((c) => [c.id, c]));
  const customers = state.customers.map((c) => {
    const snapshot = restore.get(c.id);
    if (snapshot) return { ...snapshot };
    if (c.id === merge.survivorId) return { ...merge.survivorBefore };
    return c;
  });

  const backOrders = new Map(merge.moved.orders.map((m) => [m.id, m.from]));
  const orders = state.orders.map((o) =>
    backOrders.has(o.id) ? { ...o, customerId: backOrders.get(o.id) as string } : o,
  );

  const backTickets = new Map(merge.moved.tickets.map((m) => [m.id, m.from]));
  const tickets = state.tickets.map((t) =>
    backTickets.has(t.id) ? { ...t, customerId: backTickets.get(t.id) as string } : t,
  );

  const backFeedback = new Map(merge.moved.feedback.map((m) => [m.id, m.from]));
  const feedback = state.feedback.map((f) =>
    backFeedback.has(f.id) ? { ...f, customerId: backFeedback.get(f.id) as string } : f,
  );

  const merges = (state.merges ?? []).map((m) =>
    m.id === mergeId ? { ...m, revertedAt: new Date().toISOString() } : m,
  );

  return { ...state, customers, orders, tickets, feedback, merges };
}
