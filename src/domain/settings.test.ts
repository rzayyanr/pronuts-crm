import { describe, expect, it } from "vitest";
import type { CrmState, Staff } from "./types";
import {
  backupFileName,
  canRemoveStaff,
  summarize,
  validateBackup,
  validateStaffInput,
} from "./settings";

const staff: Staff[] = [
  { id: "stf-1", name: "Tim Layanan", email: "cs@pronuts.id", role: "layanan" },
  { id: "stf-2", name: "Zayyan", email: "zayyan@pronuts.id", role: "admin" },
];

function makeState(over: Partial<CrmState> = {}): CrmState {
  return {
    version: 3,
    staff,
    customers: [
      { id: "c-1", name: "Rani", phone: "0812", channel: "Instagram", createdAt: "2026-11-01T00:00:00.000Z" },
      { id: "c-9", name: "rani", phone: "0812", channel: "WhatsApp", createdAt: "2026-11-02T00:00:00.000Z", mergedInto: "c-1" },
    ],
    orders: [
      {
        id: "o-1",
        code: "PNT-1",
        customerId: "c-1",
        items: [{ product: "Donat", qty: 1, price: 15000 }],
        total: 15000,
        payment: "Lunas",
        status: "Selesai",
        channel: "Instagram",
        batch: "B05",
        createdAt: "2026-11-01T00:00:00.000Z",
        updatedAt: "2026-11-01T00:00:00.000Z",
      },
    ],
    tickets: [],
    feedback: [],
    ...over,
  };
}

describe("summarize", () => {
  it("menghitung pelanggan aktif terpisah dari yang sudah digabung", () => {
    const data = summarize(makeState());
    expect(data.customers).toBe(1);
    expect(data.merged).toBe(1);
  });

  it("menghitung pesanan, tiket, feedback, dan draf", () => {
    const state = makeState({
      tickets: [],
      broadcasts: [
        {
          id: "bc-1",
          at: "2026-11-20T00:00:00.000Z",
          segmentId: "semua",
          segmentLabel: "Semua pelanggan",
          message: "Halo",
          recipientCount: 1,
          skippedCount: 0,
        },
      ],
    });
    expect(summarize(state).drafts).toBe(1);
    expect(summarize(state).orders).toBe(1);
  });
});

describe("validateBackup", () => {
  it("menerima berkas yang bentuknya benar", () => {
    const check = validateBackup(JSON.stringify(makeState()), 3);
    expect(check.ok).toBe(true);
    expect(check.state?.customers).toHaveLength(2);
  });

  it("menolak berkas yang bukan JSON", () => {
    const check = validateBackup("bukan json", 3);
    expect(check.ok).toBe(false);
    expect(check.error).toContain("JSON");
  });

  it("menolak berkas tanpa daftar pelanggan", () => {
    const broken = { version: 3, staff: [], orders: [], tickets: [], feedback: [] };
    const check = validateBackup(JSON.stringify(broken), 3);
    expect(check.ok).toBe(false);
    expect(check.error).toContain("customers");
  });

  it("menolak pelanggan tanpa nama", () => {
    const broken = makeState({
      customers: [
        { id: "c-1", name: "", phone: "", channel: "Instagram", createdAt: "2026-11-01T00:00:00.000Z" },
      ],
    });
    // nama kosong masih bertipe string, jadi lolos; yang ditolak adalah tanpa nama sama sekali
    const tanpaNama = {
      ...JSON.parse(JSON.stringify(broken)),
      customers: [{ id: "c-1" }],
    };
    const check = validateBackup(JSON.stringify(tanpaNama), 3);
    expect(check.ok).toBe(false);
    expect(check.error).toContain("nama");
  });

  it("menolak pesanan tanpa total", () => {
    const broken = {
      ...JSON.parse(JSON.stringify(makeState())),
      orders: [{ id: "o-1", customerId: "c-1" }],
    };
    const check = validateBackup(JSON.stringify(broken), 3);
    expect(check.ok).toBe(false);
    expect(check.error).toContain("total");
  });

  it("menolak berkas tanpa versi", () => {
    const broken = { staff: [], customers: [], orders: [], tickets: [], feedback: [] };
    const check = validateBackup(JSON.stringify(broken), 3);
    expect(check.ok).toBe(false);
    expect(check.error).toContain("versi");
  });

  it("menaikkan versi lama ke versi sekarang dan mengisinya dengan daftar kosong", () => {
    const lama = { version: 1, staff: [], customers: [], orders: [], tickets: [], feedback: [] };
    const check = validateBackup(JSON.stringify(lama), 3);
    expect(check.ok).toBe(true);
    expect(check.state?.version).toBe(3);
    expect(check.state?.merges).toEqual([]);
    expect(check.state?.broadcasts).toEqual([]);
    expect(check.note).toContain("versi 1");
  });
});

describe("validateStaffInput", () => {
  it("menolak nama terlalu pendek", () => {
    expect(validateStaffInput({ name: "A", email: "a@b.co", role: "layanan" }, staff)).toContain(
      "minimal 2",
    );
  });

  it("menolak email yang tidak berbentuk email", () => {
    expect(
      validateStaffInput({ name: "Rina", email: "rina-pronuts", role: "layanan" }, staff),
    ).toContain("email");
  });

  it("menolak email yang sudah dipakai, tanpa peduli huruf besar kecil", () => {
    expect(
      validateStaffInput({ name: "Rina", email: "CS@PRONUTS.ID", role: "layanan" }, staff),
    ).toContain("sudah dipakai");
  });

  it("menerima masukan yang sah", () => {
    expect(
      validateStaffInput({ name: "Rina", email: "rina@pronuts.id", role: "layanan" }, staff),
    ).toBeNull();
  });
});

describe("canRemoveStaff", () => {
  it("menolak menghapus akun yang sedang dipakai", () => {
    expect(canRemoveStaff(staff, "stf-1", "stf-1")).toContain("sedang dipakai");
  });

  it("menolak menghapus admin terakhir", () => {
    expect(canRemoveStaff(staff, "stf-2", "stf-1")).toContain("minimal satu admin");
  });

  it("mengizinkan menghapus staf biasa", () => {
    expect(canRemoveStaff(staff, "stf-1", "stf-2")).toBeNull();
  });
});

describe("backupFileName", () => {
  it("memuat tanggal dan versi data", () => {
    const name = backupFileName(makeState(), new Date("2026-11-24T09:00:00.000Z"));
    expect(name).toBe("pronuts-crm-cadangan-2026-11-24-v3.json");
  });
});
