import { describe, expect, it } from "vitest";
import type { CrmState, Customer, Order, Ticket } from "./types";
import {
  activityMap,
  customersInSegment,
  firstName,
  recipients,
  renderMessage,
  toCsv,
  unknownPlaceholders,
} from "./segments";

const NOW = new Date("2026-11-24T00:00:00.000Z");
const DAY = 86_400_000;
const daysBefore = (n: number) => new Date(NOW.getTime() - n * DAY).toISOString();

const customer = (
  id: string,
  name: string,
  phone: string,
  extra: Partial<Customer> = {},
): Customer => ({ id, name, phone, channel: "WhatsApp", createdAt: daysBefore(60), ...extra });

const order = (
  id: string,
  customerId: string,
  daysAgo: number,
  status: Order["status"] = "Selesai",
): Order => ({
  id,
  code: `PNT-${id}`,
  customerId,
  items: [{ product: "Donat", qty: 1, price: 15000 }],
  total: 15000,
  payment: "Lunas",
  status,
  channel: "WhatsApp",
  batch: "B05",
  createdAt: daysBefore(daysAgo),
  updatedAt: daysBefore(daysAgo),
});

const ticket = (id: string, customerId: string): Ticket => ({
  id,
  code: `TKT-${id}`,
  customerId,
  summary: "contoh",
  category: "Pengiriman",
  urgency: "Sedang",
  status: "Selesai",
  channel: "WhatsApp",
  createdAt: daysBefore(10),
  updatedAt: daysBefore(10),
});

function makeState(over: Partial<CrmState> = {}): CrmState {
  return {
    version: 2,
    staff: [],
    customers: [
      customer("c-1", "Rani Puspita", "0812-3344-5566", { favoriteFlavor: "Cokelat" }),
      customer("c-2", "Bagas Nugroho", "0813-7788-1122"),
      customer("c-3", "Salsabila Rahma", ""),
      customer("c-4", "Dimas Prasetyo", "0812-5566-7788"),
      customer("c-9", "rani puspita", "081233445566", { mergedInto: "c-1" }),
    ],
    orders: [
      order("1", "c-1", 5),
      order("2", "c-1", 40),
      order("3", "c-2", 10),
      order("4", "c-4", 90),
      order("5", "c-4", 3, "Dibatalkan"),
    ],
    tickets: [ticket("t1", "c-2")],
    feedback: [],
    ...over,
  };
}

describe("activityMap", () => {
  it("menghitung pesanan tanpa yang dibatalkan dan mengambil tanggal terbaru", () => {
    const activity = activityMap(makeState());
    const rani = activity.get("c-1");
    expect(rani?.orders).toBe(2);
    expect(rani?.lastOrderAt).toBe(daysBefore(5));
  });

  it("pesanan dibatalkan tidak menambah hitungan pelanggan", () => {
    const activity = activityMap(makeState());
    expect(activity.get("c-4")?.orders).toBe(1);
  });

  it("menghitung tiket per pelanggan", () => {
    const activity = activityMap(makeState());
    expect(activity.get("c-2")?.tickets).toBe(1);
    expect(activity.get("c-1")?.tickets).toBe(0);
  });
});

describe("customersInSegment", () => {
  const state = makeState();

  it("segmen berulang hanya pelanggan dengan dua pesanan atau lebih", () => {
    const ids = customersInSegment(state, "berulang", NOW).map((c) => c.id);
    expect(ids).toEqual(["c-1"]);
  });

  it("segmen baru hanya pelanggan dengan tepat satu pesanan", () => {
    const ids = customersInSegment(state, "baru", NOW).map((c) => c.id);
    expect(ids).toEqual(["c-2", "c-4"]);
  });

  it("segmen belum pesan memuat pelanggan tanpa pesanan", () => {
    const ids = customersInSegment(state, "belum-pesan", NOW).map((c) => c.id);
    expect(ids).toEqual(["c-3"]);
  });

  it("segmen tidak aktif memakai batas 30 hari", () => {
    const ids = customersInSegment(state, "tidak-aktif", NOW).map((c) => c.id);
    expect(ids).toEqual(["c-4"]);
  });

  it("pesanan tepat 30 hari lalu belum dihitung tidak aktif", () => {
    const tepat = makeState({
      customers: [customer("c-5", "Tepat Tiga Puluh", "081200000000")],
      orders: [order("9", "c-5", 30)],
    });
    expect(customersInSegment(tepat, "tidak-aktif", NOW)).toHaveLength(0);
  });

  it("segmen pernah komplain memuat pelanggan dengan tiket", () => {
    const ids = customersInSegment(state, "pernah-komplain", NOW).map((c) => c.id);
    expect(ids).toEqual(["c-2"]);
  });

  it("pelanggan yang sudah digabung tidak muncul di segmen mana pun", () => {
    const semua = customersInSegment(state, "semua", NOW).map((c) => c.id);
    expect(semua).not.toContain("c-9");
    expect(semua).toHaveLength(4);
  });
});

describe("firstName dan renderMessage", () => {
  it("mengambil nama depan dan mengkapitalkan huruf awal", () => {
    expect(firstName("rani puspita")).toBe("Rani");
    expect(firstName("")).toBe("Kak");
  });

  it("mengisi semua placeholder dengan data pelanggan", () => {
    const customer1 = customer("c-1", "rani puspita", "0812", { favoriteFlavor: "Cokelat" });
    const text = renderMessage(
      "Halo {nama}, varian {varian}, kamu sudah pesan {pesanan} kali.",
      customer1,
      3,
    );
    expect(text).toBe("Halo Rani, varian Cokelat, kamu sudah pesan 3 kali.");
  });

  it("varian yang belum diketahui memakai kalimat pengganti", () => {
    const tanpaVarian = customer("c-2", "Bagas", "0813");
    expect(renderMessage("{varian}", tanpaVarian, 1)).toBe("donat favoritmu");
  });

  it("placeholder salah tulis dibiarkan supaya terlihat", () => {
    expect(renderMessage("Halo {namaa}", customer("c-1", "Rani", "0812"), 1)).toBe(
      "Halo {namaa}",
    );
  });
});

describe("unknownPlaceholders", () => {
  it("menemukan placeholder yang tidak dikenal", () => {
    expect(unknownPlaceholders("Halo {nama} {bacth} {pesanan}")).toEqual(["{bacth}"]);
  });

  it("template bersih tidak menghasilkan apa pun", () => {
    expect(unknownPlaceholders("Halo {nama}, {varian}")).toEqual([]);
  });
});

describe("recipients", () => {
  it("memisahkan pelanggan tanpa nomor telepon", () => {
    const list = [
      customer("c-1", "Rani", "0812-3344-5566"),
      customer("c-2", "Bagas", "081377881122"),
      customer("c-3", "Salsa", ""),
    ];
    const { withPhone, withoutPhone } = recipients(list);
    expect(withPhone).toHaveLength(2);
    expect(withoutPhone.map((c) => c.id)).toEqual(["c-3"]);
  });
});

describe("toCsv", () => {
  it("memakai titik koma dan mengapit setiap sel dengan tanda kutip", () => {
    const state = makeState();
    const csv = toCsv(
      [customer("c-1", "Rani Puspita", "0812-3344-5566", { favoriteFlavor: "Cokelat" })],
      state,
    );
    const lines = csv.split("\r\n");

    expect(lines[0]).toBe('"Nama";"Nomor";"Varian favorit";"Jumlah pesanan"');
    expect(lines[1]).toBe('"Rani Puspita";"0812-3344-5566";"Cokelat";"2"');
  });

  it("tanda kutip di dalam data di-escape, bukan merusak baris", () => {
    const csv = toCsv([customer("c-7", 'Toko "Manis"', "0812")], makeState());
    expect(csv).toContain('"Toko ""Manis"""');
  });

  it("pesan yang diberikan ikut diisi per penerima", () => {
    const state = makeState();
    const csv = toCsv(
      [customer("c-1", "rani puspita", "0812-3344-5566", { favoriteFlavor: "Cokelat" })],
      state,
      "Halo {nama}, varian {varian}, sudah {pesanan} kali pesan.",
    );
    const lines = csv.split("\r\n");

    expect(lines[0]).toContain('"Pesan"');
    expect(lines[1]).toContain('"Halo Rani, varian Cokelat, sudah 2 kali pesan."');
  });
});
