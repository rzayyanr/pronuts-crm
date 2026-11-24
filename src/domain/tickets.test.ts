import { describe, expect, it } from "vitest";
import type { Ticket } from "./types";
import {
  ageMinutes,
  deriveTimeline,
  formatAge,
  formatDuration,
  isOverdue,
  isUnresponded,
  nextStatuses,
  slaRemaining,
  sortTickets,
  summarizeTickets,
} from "./tickets";

const minutesAgo = (n: number) =>
  new Date(Date.now() - n * 60_000).toISOString();

const makeTicket = (over: Partial<Ticket> = {}): Ticket => {
  const createdAt = over.createdAt ?? minutesAgo(30);
  return {
    id: "tkt-1",
    code: "TKT-0001",
    customerId: "c-1",
    summary: "Contoh keluhan",
    category: "Pengiriman",
    urgency: "Sedang",
    status: "Baru",
    channel: "WhatsApp",
    createdAt,
    updatedAt: createdAt,
    ...over,
  };
};

describe("ageMinutes dan formatAge", () => {
  it("menghitung umur tiket dalam menit", () => {
    expect(ageMinutes(minutesAgo(45))).toBe(45);
    expect(ageMinutes(minutesAgo(0))).toBe(0);
  });

  it("tidak pernah negatif walau waktu di masa depan", () => {
    const future = new Date(Date.now() + 60_000).toISOString();
    expect(ageMinutes(future)).toBe(0);
  });

  it("memilih satuan yang paling masuk akal", () => {
    expect(formatAge(45)).toBe("45 mnt");
    expect(formatAge(300)).toBe("5 j");
    expect(formatAge(2880)).toBe("2 hr");
  });
});

describe("isOverdue", () => {
  it("menandai tiket urgensi tinggi yang lewat dua jam", () => {
    expect(isOverdue(makeTicket({ urgency: "Tinggi", createdAt: minutesAgo(130) }))).toBe(
      true,
    );
  });

  it("belum lewat target berarti tidak terlambat", () => {
    expect(isOverdue(makeTicket({ urgency: "Tinggi", createdAt: minutesAgo(60) }))).toBe(
      false,
    );
  });

  it("tiket selesai tidak pernah dihitung terlambat", () => {
    expect(
      isOverdue(
        makeTicket({ urgency: "Tinggi", status: "Selesai", createdAt: minutesAgo(500) }),
      ),
    ).toBe(false);
  });

  it("tiket yang sudah direspons cepat tidak dianggap terlambat walau lama terbuka", () => {
    expect(
      isOverdue(
        makeTicket({
          urgency: "Sedang",
          status: "Ditangani",
          createdAt: minutesAgo(1200),
          firstResponseMinutes: 12,
        }),
      ),
    ).toBe(false);
  });

  it("respons yang melewati target tetap tercatat sebagai terlambat", () => {
    expect(
      isOverdue(
        makeTicket({
          urgency: "Tinggi",
          status: "Ditangani",
          createdAt: minutesAgo(400),
          firstResponseMinutes: 300,
        }),
      ),
    ).toBe(true);
  });
});

describe("formatDuration dan slaRemaining", () => {
  it("menampilkan jam dan menit tanpa membulatkan diam-diam", () => {
    expect(formatDuration(125)).toBe("2 j 5 mnt");
    expect(formatDuration(120)).toBe("2 j");
    expect(formatDuration(45)).toBe("45 mnt");
    expect(formatDuration(1500)).toBe("1 hr 1 j");
  });

  it("sisa target positif bila masih di dalam target", () => {
    const ticket = makeTicket({ urgency: "Tinggi", createdAt: minutesAgo(30) });
    expect(slaRemaining(ticket)).toBe(90);
  });

  it("sisa target negatif bila sudah lewat", () => {
    const ticket = makeTicket({ urgency: "Tinggi", createdAt: minutesAgo(150) });
    expect(slaRemaining(ticket)).toBe(-30);
  });

  it("memakai waktu respons bila tiket sudah direspons", () => {
    const ticket = makeTicket({
      urgency: "Tinggi",
      createdAt: minutesAgo(600),
      firstResponseMinutes: 100,
    });
    expect(slaRemaining(ticket)).toBe(20);
  });
});

describe("isUnresponded", () => {
  it("tiket terbuka tanpa respon pertama dihitung belum direspons", () => {
    expect(isUnresponded(makeTicket())).toBe(true);
  });

  it("sudah ada respon pertama berarti tidak lagi", () => {
    expect(isUnresponded(makeTicket({ firstResponseMinutes: 12 }))).toBe(false);
  });

  it("tiket selesai tidak dihitung walau tanpa respon pertama", () => {
    expect(isUnresponded(makeTicket({ status: "Selesai" }))).toBe(false);
  });
});

describe("summarizeTickets", () => {
  it("menghitung tiket terbuka, belum direspons, dan terlambat", () => {
    const tickets = [
      makeTicket({ id: "a", urgency: "Tinggi", createdAt: minutesAgo(200) }),
      makeTicket({ id: "b", firstResponseMinutes: 10, status: "Ditangani" }),
      makeTicket({ id: "c", status: "Selesai", firstResponseMinutes: 30 }),
    ];

    const summary = summarizeTickets(tickets);

    expect(summary.total).toBe(3);
    expect(summary.open).toBe(2);
    expect(summary.unresponded).toBe(1);
    expect(summary.overdue).toBe(1);
  });

  it("rata-rata respon hanya dari tiket yang punya angka", () => {
    const tickets = [
      makeTicket({ id: "a", firstResponseMinutes: 10 }),
      makeTicket({ id: "b", firstResponseMinutes: 20 }),
      makeTicket({ id: "c" }),
    ];

    expect(summarizeTickets(tickets).averageResponseMinutes).toBe(15);
  });

  it("data kosong menghasilkan nol, bukan NaN", () => {
    const summary = summarizeTickets([]);
    expect(summary.averageResponseMinutes).toBe(0);
    expect(summary.total).toBe(0);
  });
});

describe("deriveTimeline", () => {
  it("membuat riwayat dari waktu pembuatan dan respons pertama", () => {
    const createdAt = minutesAgo(120);
    const ticket = makeTicket({ createdAt, firstResponseMinutes: 15 });

    const timeline = deriveTimeline(ticket);

    expect(timeline).toHaveLength(2);
    expect(timeline[0].kind).toBe("dibuat");
    expect(timeline[1].kind).toBe("respons");
    expect(timeline[1].text).toContain("15 menit");
  });

  it("memakai events tersimpan bila ada dan mengabaikan duplikat dibuat", () => {
    const ticket = makeTicket({
      firstResponseMinutes: 5,
      events: [
        { id: "e1", at: minutesAgo(20), kind: "catatan", text: "Sudah dihubungi lewat WhatsApp" },
        { id: "e2", at: minutesAgo(10), kind: "status", text: "Status diubah menjadi Ditangani" },
      ],
    });

    const timeline = deriveTimeline(ticket);
    const kinds = timeline.map((t) => t.kind);

    expect(kinds).toEqual(["dibuat", "respons", "catatan", "status"]);
  });

  it("urut dari kejadian paling lama", () => {
    const ticket = makeTicket({
      events: [
        { id: "e1", at: minutesAgo(5), kind: "catatan", text: "Catatan baru" },
        { id: "e2", at: minutesAgo(50), kind: "catatan", text: "Catatan lama" },
      ],
    });

    const timeline = deriveTimeline(ticket);
    const times = timeline.map((t) => new Date(t.at).getTime());

    expect(times).toEqual([...times].sort((a, b) => a - b));
    expect(timeline.at(-1)?.text).toBe("Catatan baru");
  });
});

describe("sortTickets", () => {
  it("menaruh tiket terbuka yang terlambat paling atas", () => {
    const tickets = [
      makeTicket({ id: "selesai", status: "Selesai", urgency: "Tinggi" }),
      makeTicket({ id: "biasa", urgency: "Rendah" }),
      makeTicket({ id: "telat", urgency: "Tinggi", createdAt: minutesAgo(300) }),
    ];

    expect(sortTickets(tickets).map((t) => t.id)).toEqual(["telat", "biasa", "selesai"]);
  });
});

describe("nextStatuses", () => {
  it("tiket baru hanya bisa ditangani atau langsung diselesaikan", () => {
    expect(nextStatuses("Baru")).toEqual(["Ditangani", "Selesai"]);
  });

  it("tiket selesai bisa dibuka kembali", () => {
    expect(nextStatuses("Selesai")).toContain("Ditangani");
  });
});
