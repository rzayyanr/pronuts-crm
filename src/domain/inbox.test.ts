import { describe, expect, it } from "vitest";
import type { Conversation, CrmState, Ticket } from "./types";
import {
  appendMessage,
  ensureConversations,
  filterConversations,
  isUnanswered,
  lastMessage,
  nextTicketCode,
  sortConversations,
  ticketSummaryFrom,
  unreadCount,
  withUnread,
} from "./inbox";

const T = (hour: number) => `2026-11-24T${String(hour).padStart(2, "0")}:00:00.000Z`;

const conversation = (over: Partial<Conversation> = {}): Conversation => ({
  id: "cnv-1",
  customerId: "c-1",
  channel: "Instagram",
  unread: false,
  createdAt: T(8),
  updatedAt: T(9),
  messages: [
    { id: "m1", at: T(8), direction: "masuk", text: "Halo, ada stok?" },
    { id: "m2", at: T(9), direction: "keluar", text: "Ada kak", by: "Tim" },
  ],
  ...over,
});

describe("lastMessage dan isUnanswered", () => {
  it("mengambil pesan terakhir", () => {
    expect(lastMessage(conversation())?.text).toBe("Ada kak");
  });

  it("belum dibalas bila pesan terakhir dari pelanggan", () => {
    const conv = conversation();
    const dibalas = { ...conv, messages: conv.messages.slice(0, 1) };
    expect(isUnanswered(dibalas)).toBe(true);
    expect(isUnanswered(conv)).toBe(false);
  });
});

describe("unreadCount", () => {
  it("menghitung percakapan yang belum dibaca", () => {
    const list = [
      conversation({ id: "a", unread: true }),
      conversation({ id: "b", unread: false }),
      conversation({ id: "c", unread: true }),
    ];
    expect(unreadCount(list)).toBe(2);
  });
});

describe("sortConversations", () => {
  it("menaruh yang belum dibaca di atas, lalu yang paling baru", () => {
    const list = [
      conversation({ id: "lama-terbaca", unread: false, updatedAt: T(7) }),
      conversation({ id: "baru-terbaca", unread: false, updatedAt: T(11) }),
      conversation({ id: "lama-belum", unread: true, updatedAt: T(6) }),
      conversation({ id: "baru-belum", unread: true, updatedAt: T(10) }),
    ];
    expect(sortConversations(list).map((c) => c.id)).toEqual([
      "baru-belum",
      "lama-belum",
      "baru-terbaca",
      "lama-terbaca",
    ]);
  });
});

describe("filterConversations", () => {
  const nameOf = (id: string) => (id === "c-1" ? "Rani Puspita" : "Pelanggan lain");
  const list = [
    conversation({
      id: "a",
      channel: "Instagram",
      unread: true,
      messages: [{ id: "a1", at: T(8), direction: "masuk", text: "Halo, ada stok?" }],
    }),
    conversation({ id: "b", channel: "WhatsApp", messages: [{ id: "x", at: T(8), direction: "masuk", text: "Kirim ke alamat baru" }] }),
    conversation({ id: "c", channel: "WhatsApp" }),
  ];

  it("menyaring menurut kanal", () => {
    const hasil = filterConversations(
      list,
      { channel: "WhatsApp", unansweredOnly: false, query: "" },
      nameOf,
    );
    expect(hasil.map((c) => c.id)).toEqual(["b", "c"]);
  });

  it("menyaring yang belum dibalas saja", () => {
    const hasil = filterConversations(
      list,
      { channel: "Semua", unansweredOnly: true, query: "" },
      nameOf,
    );
    expect(hasil.map((c) => c.id)).toEqual(["a", "b"]);
  });

  it("mencari dari nama pelanggan maupun isi pesan", () => {
    const dariNama = filterConversations(
      list,
      { channel: "Semua", unansweredOnly: false, query: "rani" },
      nameOf,
    );
    const dariPesan = filterConversations(
      list,
      { channel: "Semua", unansweredOnly: false, query: "alamat baru" },
      (id) => (id === "c-1" ? "Rani" : "Bagas"),
    );
    expect(dariNama).toHaveLength(3);
    expect(dariPesan.map((c) => c.id)).toEqual(["b"]);
  });
});

describe("appendMessage", () => {
  it("menambah balasan, menandai sudah dibaca, dan memperbarui waktu", () => {
    const conv = withUnread(conversation(), true);
    const hasil = appendMessage(conv, "  Siap kak  ", "Zayyan", T(12));

    expect(hasil.messages).toHaveLength(3);
    expect(hasil.messages.at(-1)).toMatchObject({
      direction: "keluar",
      text: "Siap kak",
      by: "Zayyan",
    });
    expect(hasil.unread).toBe(false);
    expect(hasil.updatedAt).toBe(T(12));
  });

  it("tidak mengubah percakapan asli", () => {
    const conv = conversation();
    appendMessage(conv, "Halo", "Tim", T(12));
    expect(conv.messages).toHaveLength(2);
  });
});

describe("nextTicketCode", () => {
  const ticket = (code: string): Ticket => ({
    id: code,
    code,
    customerId: "c-1",
    summary: "contoh",
    category: "Pertanyaan Umum",
    urgency: "Sedang",
    status: "Baru",
    channel: "Instagram",
    createdAt: T(8),
    updatedAt: T(8),
  });

  it("mengambil nomor berikutnya dari yang terbesar", () => {
    expect(nextTicketCode([ticket("TKT-0032"), ticket("TKT-0027")])).toBe("TKT-0033");
  });

  it("mulai dari 0001 bila belum ada tiket", () => {
    expect(nextTicketCode([])).toBe("TKT-0001");
  });
});

describe("ticketSummaryFrom", () => {
  it("memakai pesan pertama pelanggan", () => {
    expect(ticketSummaryFrom(conversation())).toBe("Halo, ada stok?");
  });

  it("memotong pesan panjang tanpa memutus kata di tengah", () => {
    const panjang = "a".repeat(120);
    const conv = conversation({
      messages: [{ id: "x", at: T(8), direction: "masuk", text: panjang }],
    });
    const summary = ticketSummaryFrom(conv);
    expect(summary).toHaveLength(80);
    expect(summary.endsWith("...")).toBe(true);
  });

  it("memberi teks pengganti bila percakapan kosong", () => {
    const conv = conversation({ messages: [] });
    expect(ticketSummaryFrom(conv)).toBe("Percakapan tanpa isi");
  });
});

describe("ensureConversations", () => {
  const seedList = [conversation({ id: "cnv-seed" })];

  it("menambahkan percakapan pada data lama", () => {
    const lama = {
      version: 2,
      staff: [],
      customers: [],
      orders: [],
      tickets: [],
      feedback: [],
    } as CrmState;

    const hasil = ensureConversations(lama, seedList);
    expect(hasil.changed).toBe(true);
    expect(hasil.state.conversations).toHaveLength(1);
  });

  it("tidak mengubah apa pun bila percakapan sudah ada", () => {
    const state = {
      version: 2,
      staff: [],
      customers: [],
      orders: [],
      tickets: [],
      feedback: [],
      conversations: [],
    } as CrmState;

    const hasil = ensureConversations(state, seedList);
    expect(hasil.changed).toBe(false);
    expect(hasil.state).toBe(state);
  });

  it("menyalin pesan supaya data contoh tidak ikut berubah", () => {
    const lama = {
      version: 2,
      staff: [],
      customers: [],
      orders: [],
      tickets: [],
      feedback: [],
    } as CrmState;
    const hasil = ensureConversations(lama, seedList);
    expect(hasil.state.conversations?.[0].messages[0]).not.toBe(
      seedList[0].messages[0],
    );
  });
});
