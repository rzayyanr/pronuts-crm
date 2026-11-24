import type { Ticket, TicketStatus, Urgency } from "./types";

/** Target waktu tanggap per tingkat urgensi, dalam menit. */
export const SLA_MINUTES: Record<Urgency, number> = {
  Tinggi: 120,
  Sedang: 480,
  Rendah: 1440,
};

export interface TicketSummary {
  total: number;
  open: number;
  unresponded: number;
  overdue: number;
  averageResponseMinutes: number;
}

export interface TimelineEntry {
  at: string;
  kind: "dibuat" | "respons" | "status" | "catatan";
  text: string;
  by?: string;
}

const MINUTE = 60_000;

/** Umur tiket dalam menit, tidak pernah negatif. */
export function ageMinutes(iso: string, now: Date = new Date()): number {
  const diff = now.getTime() - new Date(iso).getTime();
  return diff <= 0 ? 0 : Math.round(diff / MINUTE);
}

/** Umur dalam bentuk yang enak dibaca: 12 mnt, 5 j, 3 hr. */
export function formatAge(minutes: number): string {
  if (minutes < 60) return `${minutes} mnt`;
  if (minutes < 1440) return `${Math.round(minutes / 60)} j`;
  return `${Math.round(minutes / 1440)} hr`;
}

/**
 * Format presisi untuk layar detail, supaya tidak ada tampilan yang
 * bertentangan seperti umur "2 j" dengan sisa target "2 j".
 */
export function formatDuration(minutes: number): string {
  const m = Math.max(0, Math.round(minutes));
  if (m < 60) return `${m} mnt`;
  if (m < 1440) {
    const h = Math.floor(m / 60);
    const rest = m % 60;
    return rest === 0 ? `${h} j` : `${h} j ${rest} mnt`;
  }
  const d = Math.floor(m / 1440);
  const rest = Math.floor((m % 1440) / 60);
  return rest === 0 ? `${d} hr` : `${d} hr ${rest} j`;
}

/**
 * Sisa waktu menuju target tanggap, dalam menit.
 * Angka negatif berarti sudah melewati target.
 */
export function slaRemaining(ticket: Ticket, now: Date = new Date()): number {
  const used =
    typeof ticket.firstResponseMinutes === "number"
      ? ticket.firstResponseMinutes
      : ageMinutes(ticket.createdAt, now);
  return SLA_MINUTES[ticket.urgency] - used;
}

export function isOpen(ticket: Ticket): boolean {
  return ticket.status !== "Selesai";
}

/**
 * Tiket dianggap lewat target tanggap bila respons pertamanya melewati target,
 * atau bila sampai sekarang belum direspons padahal umurnya sudah melewati
 * target. Umur tiket saja tidak cukup: tiket yang sudah direspons cepat tidak
 * boleh dianggap terlambat hanya karena masih terbuka lama.
 */
export function isOverdue(ticket: Ticket, now: Date = new Date()): boolean {
  if (!isOpen(ticket)) return false;
  if (typeof ticket.firstResponseMinutes === "number") {
    return ticket.firstResponseMinutes > SLA_MINUTES[ticket.urgency];
  }
  return ageMinutes(ticket.createdAt, now) > SLA_MINUTES[ticket.urgency];
}

/** Tiket terbuka yang belum pernah direspons staf. */
export function isUnresponded(ticket: Ticket): boolean {
  return isOpen(ticket) && typeof ticket.firstResponseMinutes !== "number";
}

export function summarizeTickets(
  tickets: Ticket[],
  now: Date = new Date(),
): TicketSummary {
  const samples = tickets
    .map((t) => t.firstResponseMinutes)
    .filter((v): v is number => typeof v === "number");

  return {
    total: tickets.length,
    open: tickets.filter(isOpen).length,
    unresponded: tickets.filter(isUnresponded).length,
    overdue: tickets.filter((t) => isOverdue(t, now)).length,
    averageResponseMinutes: samples.length
      ? Math.round(samples.reduce((a, b) => a + b, 0) / samples.length)
      : 0,
  };
}

/**
 * Riwayat tiket, diurutkan dari yang paling lama.
 * Tiket lama yang belum punya `events` tetap punya riwayat yang masuk akal
 * karena dibuat dari waktu pembuatan, respons pertama, dan pembaruan terakhir.
 */
export function deriveTimeline(ticket: Ticket): TimelineEntry[] {
  const entries: TimelineEntry[] = [
    { at: ticket.createdAt, kind: "dibuat", text: `Tiket dibuat dari ${ticket.channel}` },
  ];

  if (typeof ticket.firstResponseMinutes === "number") {
    entries.push({
      at: new Date(
        new Date(ticket.createdAt).getTime() + ticket.firstResponseMinutes * MINUTE,
      ).toISOString(),
      kind: "respons",
      text: `Respon pertama diberikan, ${ticket.firstResponseMinutes} menit setelah tiket masuk`,
    });
  }

  const stored = ticket.events ?? [];
  if (stored.length > 0) {
    for (const event of stored) {
      if (event.kind === "dibuat") continue;
      entries.push({ at: event.at, kind: event.kind, text: event.text, by: event.by });
    }
  } else if (ticket.status !== "Baru" && ticket.updatedAt !== ticket.createdAt) {
    entries.push({
      at: ticket.updatedAt,
      kind: "status",
      text: `Status terakhir diperbarui menjadi ${ticket.status}`,
    });
  }

  return entries.sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0));
}

/** Perubahan status yang masuk akal dari status saat ini. */
export function nextStatuses(status: TicketStatus): TicketStatus[] {
  switch (status) {
    case "Baru":
      return ["Ditangani", "Selesai"];
    case "Ditangani":
      return ["Menunggu Pelanggan", "Selesai"];
    case "Menunggu Pelanggan":
      return ["Ditangani", "Selesai"];
    case "Selesai":
      return ["Ditangani"];
  }
}

/** Urutan tampil di daftar: belum direspons dulu, lalu yang paling mendesak. */
export function sortTickets(tickets: Ticket[], now: Date = new Date()): Ticket[] {
  const urgencyWeight: Record<Urgency, number> = { Tinggi: 0, Sedang: 1, Rendah: 2 };
  return [...tickets].sort((a, b) => {
    const aOpen = isOpen(a) ? 0 : 1;
    const bOpen = isOpen(b) ? 0 : 1;
    if (aOpen !== bOpen) return aOpen - bOpen;
    const aOver = isOverdue(a, now) ? 0 : 1;
    const bOver = isOverdue(b, now) ? 0 : 1;
    if (aOver !== bOver) return aOver - bOver;
    if (urgencyWeight[a.urgency] !== urgencyWeight[b.urgency]) {
      return urgencyWeight[a.urgency] - urgencyWeight[b.urgency];
    }
    return a.createdAt < b.createdAt ? 1 : -1;
  });
}
