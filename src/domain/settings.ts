import type { CrmState, Staff } from "./types";
import { activeCustomers } from "./customers";

export interface BackupCheck {
  ok: boolean;
  state?: CrmState;
  error?: string;
  note?: string;
}

const isArray = (value: unknown): value is unknown[] => Array.isArray(value);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

/**
 * Memeriksa berkas cadangan sebelum dipulihkan. Berkas yang salah bentuk
 * ditolak dengan alasan yang bisa dibaca, bukan diam-diam merusak data.
 */
export function validateBackup(raw: string, currentVersion: number): BackupCheck {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, error: "Berkas tidak bisa dibaca sebagai JSON." };
  }

  if (!isRecord(parsed)) {
    return { ok: false, error: "Isi berkas bukan objek data CRM." };
  }

  for (const key of ["staff", "customers", "orders", "tickets", "feedback"]) {
    if (!isArray(parsed[key])) {
      return { ok: false, error: `Bagian "${key}" tidak ada atau bukan daftar.` };
    }
  }

  const customers = parsed.customers as unknown[];
  const orders = parsed.orders as unknown[];

  for (const item of customers) {
    if (!isRecord(item) || typeof item.id !== "string" || typeof item.name !== "string") {
      return { ok: false, error: "Ada pelanggan tanpa id atau nama." };
    }
  }

  for (const item of orders) {
    if (
      !isRecord(item) ||
      typeof item.id !== "string" ||
      typeof item.customerId !== "string" ||
      typeof item.total !== "number"
    ) {
      return { ok: false, error: "Ada pesanan tanpa id, pelanggan, atau total." };
    }
  }

  const version = typeof parsed.version === "number" ? parsed.version : 0;
  if (version < 1) {
    return { ok: false, error: "Berkas tidak menyebut versi data." };
  }

  const state = parsed as unknown as CrmState;

  return {
    ok: true,
    state: {
      ...state,
      version: currentVersion,
      merges: isArray(state.merges) ? state.merges : [],
      broadcasts: isArray(state.broadcasts) ? state.broadcasts : [],
    },
    note:
      version !== currentVersion
        ? `Cadangan versi ${version} dinaikkan ke versi ${currentVersion}.`
        : undefined,
  };
}

export interface DataSummary {
  customers: number;
  merged: number;
  orders: number;
  tickets: number;
  feedback: number;
  drafts: number;
  merges: number;
}

export function summarize(state: CrmState): DataSummary {
  return {
    customers: activeCustomers(state.customers).length,
    merged: state.customers.filter((c) => c.mergedInto).length,
    orders: state.orders.length,
    tickets: state.tickets.length,
    feedback: state.feedback.length,
    drafts: (state.broadcasts ?? []).length,
    merges: (state.merges ?? []).length,
  };
}

export interface StaffInput {
  name: string;
  email: string;
  role: Staff["role"];
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Mengembalikan pesan kesalahan, atau null bila masukan sah. */
export function validateStaffInput(
  input: StaffInput,
  existing: Staff[],
): string | null {
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();

  if (name.length < 2) return "Nama staf minimal 2 huruf.";
  if (!EMAIL.test(email)) return "Alamat email belum benar.";
  if (existing.some((s) => s.email.toLowerCase() === email)) {
    return "Email itu sudah dipakai staf lain.";
  }
  return null;
}

/** Staf tidak boleh menghapus dirinya sendiri atau admin terakhir. */
export function canRemoveStaff(
  staff: Staff[],
  targetId: string,
  currentStaffId: string | null,
): string | null {
  const target = staff.find((s) => s.id === targetId);
  if (!target) return "Staf tidak ditemukan.";
  if (target.id === currentStaffId) return "Tidak bisa menghapus akun yang sedang dipakai.";
  const admins = staff.filter((s) => s.role === "admin");
  if (target.role === "admin" && admins.length === 1) {
    return "Harus ada minimal satu admin.";
  }
  return null;
}

/** Berkas cadangan lengkap, dipakai untuk tombol unduh. */
export function backupJson(state: CrmState): string {
  return JSON.stringify(state, null, 2);
}

export function backupFileName(state: CrmState, today: Date = new Date()): string {
  const stamp = today.toISOString().slice(0, 10);
  return `pronuts-crm-cadangan-${stamp}-v${state.version}.json`;
}
