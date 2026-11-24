import type { CrmState, Customer } from "./types";

export type SegmentId =
  | "semua"
  | "berulang"
  | "baru"
  | "belum-pesan"
  | "tidak-aktif"
  | "pernah-komplain";

export interface SegmentDefinition {
  id: SegmentId;
  label: string;
  hint: string;
  /** Syarat masuk segmen, dipakai juga sebagai penjelasan di antarmuka. */
  rule: string;
}

export const SEGMENTS: SegmentDefinition[] = [
  {
    id: "semua",
    label: "Semua pelanggan",
    hint: "Seluruh pelanggan yang masih tercatat",
    rule: "belum digabung ke pelanggan lain",
  },
  {
    id: "berulang",
    label: "Pelanggan berulang",
    hint: "Sudah pesan lebih dari satu kali",
    rule: "2 pesanan atau lebih, tanpa yang dibatalkan",
  },
  {
    id: "baru",
    label: "Pelanggan baru",
    hint: "Baru satu kali pesan",
    rule: "tepat 1 pesanan",
  },
  {
    id: "belum-pesan",
    label: "Belum pernah pesan",
    hint: "Baru bertanya, belum memesan",
    rule: "0 pesanan",
  },
  {
    id: "tidak-aktif",
    label: "Tidak aktif 30 hari",
    hint: "Terakhir pesan lebih dari sebulan lalu",
    rule: "pesanan terakhir lebih dari 30 hari",
  },
  {
    id: "pernah-komplain",
    label: "Pernah komplain",
    hint: "Pernah membuka tiket keluhan",
    rule: "1 tiket atau lebih",
  },
];

export interface CustomerActivity {
  customerId: string;
  /** Jumlah pesanan yang tidak dibatalkan. */
  orders: number;
  tickets: number;
  lastOrderAt?: string;
}

const DAY = 86_400_000;

export function activityMap(state: CrmState): Map<string, CustomerActivity> {
  const map = new Map<string, CustomerActivity>();
  for (const customer of state.customers) {
    map.set(customer.id, {
      customerId: customer.id,
      orders: 0,
      tickets: 0,
    });
  }

  for (const order of state.orders) {
    if (order.status === "Dibatalkan") continue;
    const entry = map.get(order.customerId);
    if (!entry) continue;
    entry.orders += 1;
    if (!entry.lastOrderAt || order.createdAt > entry.lastOrderAt) {
      entry.lastOrderAt = order.createdAt;
    }
  }

  for (const ticket of state.tickets) {
    const entry = map.get(ticket.customerId);
    if (entry) entry.tickets += 1;
  }

  return map;
}

export function matchesSegment(
  activity: CustomerActivity | undefined,
  segment: SegmentId,
  now: Date = new Date(),
): boolean {
  if (!activity) return false;
  switch (segment) {
    case "semua":
      return true;
    case "berulang":
      return activity.orders >= 2;
    case "baru":
      return activity.orders === 1;
    case "belum-pesan":
      return activity.orders === 0;
    case "tidak-aktif": {
      if (!activity.lastOrderAt) return false;
      const age = now.getTime() - new Date(activity.lastOrderAt).getTime();
      return age > 30 * DAY;
    }
    case "pernah-komplain":
      return activity.tickets > 0;
  }
}

export function customersInSegment(
  state: CrmState,
  segment: SegmentId,
  now: Date = new Date(),
): Customer[] {
  const activity = activityMap(state);
  return state.customers
    .filter((c) => !c.mergedInto)
    .filter((c) => matchesSegment(activity.get(c.id), segment, now))
    .sort((a, b) => (a.name.toLowerCase() < b.name.toLowerCase() ? -1 : 1));
}

export interface MessageTemplate {
  id: string;
  label: string;
  body: string;
}

export const MESSAGE_TEMPLATES: MessageTemplate[] = [
  {
    id: "batch-baru",
    label: "Info batch baru",
    body:
      "Halo {nama}, batch baru PRONUTS sudah tersedia. Varian favoritmu, {varian}, ikut dibuat hari ini. Mau saya siapkan satu kotak?",
  },
  {
    id: "pesan-ulang",
    label: "Ajakan pesan ulang",
    body:
      "Halo {nama}, sudah lama tidak mampir. Kamu sudah pesan {pesanan} kali di PRONUTS, terima kasih ya. Batch minggu ini mau dipesan lagi?",
  },
  {
    id: "terima-kasih",
    label: "Terima kasih pelanggan setia",
    body:
      "Halo {nama}, terima kasih sudah jadi pelanggan setia PRONUTS. Pesanan berikutnya dapat tambahan satu donat dari kami.",
  },
  {
    id: "tindak-lanjut",
    label: "Tindak lanjut keluhan",
    body:
      "Halo {nama}, kami ingin memastikan keluhanmu sudah terbantu. Kalau masih ada kendala, balas pesan ini ya.",
  },
];

export const PLACEHOLDERS = ["nama", "varian", "pesanan"] as const;

/** Nama depan saja, dengan huruf awal kapital walau data aslinya huruf kecil. */
export function firstName(raw: string): string {
  const first = (raw ?? "").trim().split(/\s+/)[0] ?? "";
  if (!first) return "Kak";
  return first.charAt(0).toUpperCase() + first.slice(1);
}

/**
 * Mengisi placeholder dengan data pelanggan. Placeholder yang tidak dikenal
 * dibiarkan apa adanya supaya salah tulis langsung terlihat di pratinjau,
 * bukan diam-diam hilang.
 */
export function renderMessage(
  template: string,
  customer: Customer,
  orders: number,
): string {
  return template
    .replaceAll("{nama}", firstName(customer.name))
    .replaceAll("{varian}", customer.favoriteFlavor ?? "donat favoritmu")
    .replaceAll("{pesanan}", String(orders));
}

export function unknownPlaceholders(template: string): string[] {
  const found = template.match(/\{[a-z_]+\}/g) ?? [];
  return [...new Set(found)].filter(
    (token) => !PLACEHOLDERS.includes(token.slice(1, -1) as (typeof PLACEHOLDERS)[number]),
  );
}

export interface Recipients {
  withPhone: Customer[];
  withoutPhone: Customer[];
}

export function recipients(customers: Customer[]): Recipients {
  return {
    withPhone: customers.filter((c) => c.phone.replace(/\D/g, "").length >= 8),
    withoutPhone: customers.filter((c) => c.phone.replace(/\D/g, "").length < 8),
  };
}

/** Baris CSV siap dibuka di Excel Indonesia (pemisah titik koma). */
export function toCsv(
  customers: Customer[],
  state: CrmState,
  message?: string,
): string {
  const activity = activityMap(state);
  const header = ["Nama", "Nomor", "Varian favorit", "Jumlah pesanan"];
  if (message) header.push("Pesan");

  const rows = [
    header,
    ...customers.map((c) => {
      const orders = activity.get(c.id)?.orders ?? 0;
      const row = [c.name, c.phone, c.favoriteFlavor ?? "", String(orders)];
      if (message) row.push(renderMessage(message, c, orders));
      return row;
    }),
  ];

  return rows
    .map((row) => row.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(";"))
    .join("\r\n");
}
