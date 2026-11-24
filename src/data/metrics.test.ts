import { describe, expect, it } from "vitest";
import { computeMetrics } from "./repository";
import type { CrmState, Order, Ticket } from "../domain/types";

const iso = (offsetHours: number) =>
  new Date(Date.now() - offsetHours * 3600_000).toISOString();

const order = (
  id: string,
  batch: string,
  status: Order["status"],
  hoursAgo: number,
  customerId = "c-1",
): Order => ({
  id,
  code: `PNT-${id}`,
  customerId,
  items: [{ product: "Donat", qty: 2, price: 15000 }],
  total: 30000,
  payment: "Lunas",
  status,
  channel: "Instagram",
  batch,
  createdAt: iso(hoursAgo),
  updatedAt: iso(hoursAgo),
});

const ticket = (
  id: string,
  status: Ticket["status"],
  firstResponseMinutes?: number,
): Ticket => ({
  id,
  code: `TKT-${id}`,
  customerId: "c-1",
  summary: "contoh",
  category: "Pengiriman",
  urgency: "Sedang",
  status,
  channel: "WhatsApp",
  createdAt: iso(5),
  updatedAt: iso(5),
  firstResponseMinutes,
});

function makeState(overrides: Partial<CrmState> = {}): CrmState {
  return {
    version: 1,
    staff: [],
    customers: [
      { id: "c-1", name: "A", phone: "1", channel: "Instagram", createdAt: iso(1) },
      { id: "c-2", name: "B", phone: "2", channel: "WhatsApp", createdAt: iso(1) },
    ],
    orders: [],
    tickets: [],
    feedback: [],
    ...overrides,
  };
}

describe("computeMetrics", () => {
  it("menghitung pesanan hari ini tanpa status dibatalkan", () => {
    const state = makeState({
      orders: [
        order("1", "B01", "Diterima", 1),
        order("2", "B01", "Dibatalkan", 1),
        order("3", "B01", "Selesai", 30),
      ],
    });
    expect(computeMetrics(state).ordersToday).toBe(1);
  });

  it("menghitung batch aktif dari pesanan berstatus Diproses", () => {
    const state = makeState({
      orders: [
        order("1", "B08", "Diproses", 2),
        order("2", "B08", "Diproses", 3),
        order("3", "B09", "Diproses", 4),
        order("4", "B10", "Selesai", 5),
      ],
    });
    expect(computeMetrics(state).activeBatches).toBe(2);
  });

  it("menghitung siap diambil dan tiket terbuka", () => {
    const state = makeState({
      orders: [
        order("1", "B08", "Siap Diambil", 2),
        order("2", "B08", "Siap Diambil", 3),
        order("3", "B08", "Selesai", 4),
      ],
      tickets: [ticket("1", "Baru"), ticket("2", "Selesai"), ticket("3", "Ditangani")],
    });
    const metrics = computeMetrics(state);
    expect(metrics.readyForPickup).toBe(2);
    expect(metrics.openTickets).toBe(2);
  });

  it("mengabaikan tiket tanpa waktu respons pada rata-rata", () => {
    const state = makeState({
      tickets: [ticket("1", "Selesai", 10), ticket("2", "Selesai", 20), ticket("3", "Baru")],
    });
    expect(computeMetrics(state).averageResponseMinutes).toBe(15);
  });

  it("menghitung CSAT dari rata-rata rating feedback", () => {
    const state = makeState({
      feedback: [
        { id: "f1", customerId: "c-1", rating: 5, comment: "", createdAt: iso(1) },
        { id: "f2", customerId: "c-2", rating: 4, comment: "", createdAt: iso(2) },
        { id: "f3", customerId: "c-1", rating: 4, comment: "", createdAt: iso(3) },
      ],
    });
    expect(computeMetrics(state).csat).toBe(4.3);
  });

  it("menghitung pelanggan berulang dari jumlah pesanan", () => {
    const state = makeState({
      orders: [
        order("1", "B01", "Selesai", 40, "c-1"),
        order("2", "B01", "Selesai", 40, "c-1"),
        order("3", "B01", "Selesai", 40, "c-2"),
      ],
    });
    const metrics = computeMetrics(state);
    expect(metrics.repeatCustomers).toBe(1);
    expect(metrics.totalCustomers).toBe(2);
  });

  it("mengembalikan nol saat data kosong, bukan angka karangan", () => {
    const metrics = computeMetrics(makeState());
    expect(metrics.ordersToday).toBe(0);
    expect(metrics.averageResponseMinutes).toBe(0);
    expect(metrics.csat).toBe(0);
  });
});
