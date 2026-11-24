import { describe, expect, it } from "vitest";
import type { CrmState, Customer, Feedback, Order, Ticket } from "./types";
import {
  activeCustomers,
  applyMerge,
  customerStats,
  defaultSurvivor,
  findDuplicateGroups,
  normalizeName,
  normalizePhone,
  revertMerge,
  similarName,
} from "./customers";

const customer = (
  id: string,
  name: string,
  phone: string,
  createdAt: string,
  extra: Partial<Customer> = {},
): Customer => ({ id, name, phone, channel: "WhatsApp", createdAt, ...extra });

const order = (
  id: string,
  customerId: string,
  createdAt: string,
  total = 30000,
  status: Order["status"] = "Selesai",
): Order => ({
  id,
  code: `PNT-${id}`,
  customerId,
  items: [{ product: "Donat", qty: 1, price: total }],
  total,
  payment: "Lunas",
  status,
  channel: "WhatsApp",
  batch: "B05",
  createdAt,
  updatedAt: createdAt,
});

const ticket = (id: string, customerId: string, createdAt: string): Ticket => ({
  id,
  code: `TKT-${id}`,
  customerId,
  summary: "contoh",
  category: "Pengiriman",
  urgency: "Sedang",
  status: "Selesai",
  channel: "WhatsApp",
  createdAt,
  updatedAt: createdAt,
});

const feedback = (
  id: string,
  customerId: string,
  createdAt: string,
  rating = 4,
): Feedback => ({
  id,
  customerId,
  rating,
  comment: "",
  createdAt,
});

const D = (day: number) => `2026-11-${String(day).padStart(2, "0")}T00:00:00.000Z`;

function makeState(over: Partial<CrmState> = {}): CrmState {
  return {
    version: 2,
    staff: [],
    customers: [
      customer("c-1", "Rani Puspita", "0812-3344-5566", D(1), { favoriteFlavor: "Cokelat" }),
      customer("c-9", "rani puspita", "081233445566", D(5)),
      customer("c-10", "Rani P", "+62 812 3344 5566", D(8)),
      customer("c-12", "Rani Puspita", "", D(6)),
      customer("c-2", "Bagas Nugroho", "0813-7788-1122", D(2)),
      customer("c-11", "bagas nugroho", "081377881122", D(7)),
      customer("c-3", "Salsabila Rahma", "0857-2211-9090", D(3)),
    ],
    orders: [],
    tickets: [],
    feedback: [],
    ...over,
  };
}

describe("normalizePhone", () => {
  it("menyamakan tiga cara penulisan nomor yang sama", () => {
    const a = normalizePhone("0812-3344-5566");
    const b = normalizePhone("081233445566");
    const c = normalizePhone("+62 812 3344 5566");
    expect(a).toBe("081233445566");
    expect(b).toBe(a);
    expect(c).toBe(a);
  });

  it("menambahkan nol di depan nomor yang ditulis tanpa nol", () => {
    expect(normalizePhone("812 3344 5566")).toBe("081233445566");
  });

  it("nomor kosong tetap kosong, bukan jadi nol", () => {
    expect(normalizePhone("")).toBe("");
    expect(normalizePhone("   ")).toBe("");
  });
});

describe("normalizeName dan similarName", () => {
  it("merapikan huruf besar, tanda baca, dan spasi berlebih", () => {
    expect(normalizeName("  Rani   Puspita. ")).toBe("rani puspita");
  });

  it("inisial nama tengah masih dianggap mirip", () => {
    expect(similarName("Rani P", "Rani Puspita")).toBe(true);
  });

  it("nama depan sama tetapi nama belakang beda dianggap tidak mirip", () => {
    expect(similarName("Rani Puspita", "Rani Putri")).toBe(false);
  });

  it("nama yang hanya satu kata dicocokkan dengan nama depan", () => {
    expect(similarName("Budi", "Budi Santoso")).toBe(true);
    expect(similarName("Budi", "Santoso Budi")).toBe(false);
  });
});

describe("findDuplicateGroups", () => {
  it("menggabungkan nomor sama dan nama mirip tanpa nomor jadi satu kelompok", () => {
    const groups = findDuplicateGroups(makeState().customers);
    const rani = groups.find((g) => g.ids.includes("c-1"));

    expect(rani).toBeDefined();
    expect(new Set(rani?.ids)).toEqual(new Set(["c-1", "c-9", "c-10", "c-12"]));
  });

  it("menemukan pasangan Bagas terpisah dari kelompok Rani", () => {
    const groups = findDuplicateGroups(makeState().customers);
    const bagas = groups.find((g) => g.ids.includes("c-2"));

    expect(new Set(bagas?.ids)).toEqual(new Set(["c-2", "c-11"]));
    expect(groups).toHaveLength(2);
  });

  it("kelompok dengan nomor kosong ditandai keyakinan lemah", () => {
    const groups = findDuplicateGroups(makeState().customers);
    const rani = groups.find((g) => g.ids.includes("c-1"));
    expect(rani?.confidence).toBe("lemah");
    expect(rani?.weakIds).toEqual(["c-12"]);
  });

  it("kelompok yang seluruhnya cocok nomor dianggap bukti kuat", () => {
    const groups = findDuplicateGroups(makeState().customers);
    const bagas = groups.find((g) => g.ids.includes("c-2"));
    expect(bagas?.confidence).toBe("kuat");
    expect(bagas?.weakIds).toEqual([]);
  });

  it("pelanggan tanpa kemiripan tidak dimasukkan ke kelompok", () => {
    const groups = findDuplicateGroups(makeState().customers);
    const all = groups.flatMap((g) => g.ids);
    expect(all).not.toContain("c-3");
  });

  it("pelanggan yang sudah digabung tidak ditawarkan lagi", () => {
    const state = makeState();
    const merged = state.customers.map((c) =>
      c.id === "c-9" ? { ...c, mergedInto: "c-1" } : c,
    );
    const groups = findDuplicateGroups(merged);
    expect(groups.flatMap((g) => g.ids)).not.toContain("c-9");
  });
});

describe("defaultSurvivor", () => {
  it("memilih pelanggan dengan pesanan terbanyak", () => {
    const state = makeState({
      orders: [
        order("1", "c-9", D(5)),
        order("2", "c-1", D(4)),
        order("3", "c-1", D(3)),
      ],
    });
    expect(defaultSurvivor(["c-1", "c-9"], state.customers, state.orders)).toBe("c-1");
  });

  it("bila jumlah pesanan sama, yang paling lama terdaftar dipilih", () => {
    const state = makeState();
    expect(defaultSurvivor(["c-1", "c-9"], state.customers, state.orders)).toBe("c-1");
  });

  it("pesanan dibatalkan tidak dihitung", () => {
    const state = makeState({
      orders: [
        order("1", "c-9", D(5)),
        order("2", "c-1", D(4), 30000, "Dibatalkan"),
      ],
    });
    expect(defaultSurvivor(["c-1", "c-9"], state.customers, state.orders)).toBe("c-9");
  });
});

describe("applyMerge", () => {
  const base = () =>
    makeState({
      orders: [order("o1", "c-1", D(1)), order("o2", "c-9", D(5))],
      tickets: [ticket("t1", "c-9", D(5))],
      feedback: [feedback("f1", "c-9", D(6))],
    });

  it("memindahkan pesanan, tiket, dan feedback ke induk", () => {
    const result = applyMerge(base(), "c-1", ["c-9", "c-10", "c-12"]);
    expect(result).not.toBeNull();
    const state = result!.state;

    expect(state.orders.every((o) => o.customerId === "c-1")).toBe(true);
    expect(state.tickets.every((t) => t.customerId === "c-1")).toBe(true);
    expect(state.feedback.every((f) => f.customerId === "c-1")).toBe(true);
  });

  it("menandai pelanggan yang diserap tanpa menghapusnya", () => {
    const state = applyMerge(base(), "c-1", ["c-9", "c-10", "c-12"])!.state;
    const absorbed = state.customers.filter((c) => c.id !== "c-1" && c.mergedInto);

    expect(absorbed).toHaveLength(3);
    expect(absorbed.every((c) => c.mergedInto === "c-1")).toBe(true);
    expect(activeCustomers(state.customers)).toHaveLength(4);
  });

  it("mengisi nomor induk yang kosong dari pelanggan lain", () => {
    const state = makeState({
      customers: [
        customer("c-1", "Rani", "", D(1)),
        customer("c-9", "rani", "081233445566", D(5)),
      ],
    });
    const merged = applyMerge(state, "c-1", ["c-9"])!.state;
    expect(merged.customers.find((c) => c.id === "c-1")?.phone).toBe("081233445566");
  });

  it("mencatat log yang bisa dipakai untuk pembatalan", () => {
    const result = applyMerge(base(), "c-1", ["c-9"])!;
    expect(result.merge.moved.orders).toEqual([{ id: "o2", from: "c-9" }]);
    expect(result.merge.absorbed).toHaveLength(1);
    expect(result.state.merges).toHaveLength(1);
  });

  it("menolak bila tidak ada pelanggan yang bisa diserap", () => {
    expect(applyMerge(base(), "c-1", ["c-1"])).toBeNull();
    expect(applyMerge(base(), "tidak-ada", ["c-9"])).toBeNull();
  });
});

describe("revertMerge", () => {
  it("mengembalikan pelanggan, pesanan, tiket, dan feedback persis seperti semula", () => {
    const before = makeState({
      orders: [order("o1", "c-1", D(1)), order("o2", "c-9", D(5))],
      tickets: [ticket("t1", "c-9", D(5))],
      feedback: [feedback("f1", "c-9", D(6))],
    });

    const merged = applyMerge(before, "c-1", ["c-9", "c-10"])!;
    const back = revertMerge(merged.state, merged.merge.id);

    expect(back.customers).toEqual(before.customers);
    expect(back.orders).toEqual(before.orders);
    expect(back.tickets).toEqual(before.tickets);
    expect(back.feedback).toEqual(before.feedback);
  });

  it("menandai pembatalan dan tidak menggandakan efek bila dipanggil dua kali", () => {
    const merged = applyMerge(makeState(), "c-1", ["c-9"])!;
    const once = revertMerge(merged.state, merged.merge.id);
    const twice = revertMerge(once, merged.merge.id);

    expect(once.merges?.[0].revertedAt).toBeTruthy();
    expect(twice).toBe(once);
  });
});

describe("customerStats", () => {
  it("menghitung belanja tanpa pesanan yang dibatalkan", () => {
    const state = makeState({
      orders: [
        order("o1", "c-1", D(1), 45000),
        order("o2", "c-1", D(2), 90000, "Dibatalkan"),
        order("o3", "c-1", D(3), 30000),
      ],
    });
    const stats = customerStats(state, "c-1");
    expect(stats.totalSpend).toBe(75000);
    expect(stats.orders).toHaveLength(3);
    // pesanan terakhir dihitung dari semua pesanan, termasuk yang dibatalkan
    expect(stats.lastOrderAt).toBe(D(3));
  });

  it("rata-rata rating dibulatkan satu angka di belakang koma", () => {
    const state = makeState({
      feedback: [
        feedback("f1", "c-1", D(1), 5),
        feedback("f2", "c-1", D(2), 4),
        feedback("f3", "c-1", D(3), 4),
      ],
    });
    expect(customerStats(state, "c-1").averageRating).toBe(4.3);
  });
});
