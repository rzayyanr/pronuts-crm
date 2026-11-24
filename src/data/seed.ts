import type { CrmState, Order, Ticket, Customer, Feedback, Staff, Conversation } from "../domain/types";

const hoursAgo = (h: number) => new Date(Date.now() - h * 3600_000).toISOString();
const daysAgo = (d: number) => new Date(Date.now() - d * 86_400_000).toISOString();

const staff: Staff[] = [
  {
    id: "stf-1",
    name: "Tim Layanan",
    email: "cs@pronuts.id",
    role: "layanan",
  },
  {
    id: "stf-2",
    name: "Zayyan",
    email: "zayyan@pronuts.id",
    role: "admin",
  },
];

const customers: Customer[] = [
  { id: "c-1", name: "Rani Puspita", phone: "0812-3344-5566", channel: "Instagram", createdAt: daysAgo(41), favoriteFlavor: "Cokelat" },
  { id: "c-2", name: "Bagas Nugroho", phone: "0813-7788-1122", channel: "WhatsApp", createdAt: daysAgo(35), favoriteFlavor: "Original" },
  { id: "c-3", name: "Salsabila Rahma", phone: "0857-2211-9090", channel: "Google Form", createdAt: daysAgo(2), favoriteFlavor: "Keju" },
  { id: "c-4", name: "Dimas Prasetyo", phone: "0812-5566-7788", channel: "Booth", createdAt: daysAgo(60), favoriteFlavor: "Mix" },
  { id: "c-5", name: "Nadia Kusuma", phone: "0895-1122-3344", channel: "Instagram", createdAt: daysAgo(28), favoriteFlavor: "Cokelat" },
  { id: "c-6", name: "Fajar Ramadhan", phone: "0811-9090-1234", channel: "Marketplace", createdAt: daysAgo(52), favoriteFlavor: "Keju" },
  { id: "c-7", name: "Aisyah Putri", phone: "0812-4455-6677", channel: "Konsinyasi", createdAt: daysAgo(47), favoriteFlavor: "Original" },
  { id: "c-8", name: "Raka Wijaya", phone: "0821-3344-8899", channel: "WhatsApp", createdAt: hoursAgo(20), favoriteFlavor: "Original" },
  // Pelanggan yang sama dengan Rani (c-1), tercatat ulang dari kanal lain.
  { id: "c-9", name: "rani puspita", phone: "081233445566", channel: "WhatsApp", createdAt: daysAgo(20), favoriteFlavor: "Cokelat" },
  { id: "c-10", name: "Rani P", phone: "+62 812 3344 5566", channel: "Google Form", createdAt: daysAgo(3) },
  { id: "c-12", name: "Rani Puspita", phone: "", channel: "Google Form", createdAt: daysAgo(5), favoriteFlavor: "Cokelat" },
  // Pelanggan yang sama dengan Bagas (c-2), tercatat ulang saat pameran.
  { id: "c-11", name: "bagas nugroho", phone: "081377881122", channel: "Booth", createdAt: daysAgo(12), favoriteFlavor: "Original" },
];

type SeedOrder = {
  code: string;
  customerId: string;
  items: { product: string; qty: number; price: number }[];
  payment: Order["payment"];
  status: Order["status"];
  channel: Order["channel"];
  batch: string;
  createdAt: string;
};

const rawOrders: SeedOrder[] = [
  { code: "PNT-0148", customerId: "c-1", items: [{ product: "Donat Bambara Cokelat", qty: 2, price: 15000 }, { product: "Donat Bambara Original", qty: 1, price: 15000 }], payment: "Lunas", status: "Diproses", channel: "Instagram", batch: "B08", createdAt: hoursAgo(3) },
  { code: "PNT-0147", customerId: "c-2", items: [{ product: "Donat Kacang Bambara", qty: 3, price: 20000 }], payment: "Lunas", status: "Siap Diambil", channel: "WhatsApp", batch: "B08", createdAt: hoursAgo(4) },
  { code: "PNT-0146", customerId: "c-3", items: [{ product: "Paket 6 Donat", qty: 1, price: 75000 }], payment: "Menunggu Verifikasi", status: "Diterima", channel: "Google Form", batch: "B08", createdAt: hoursAgo(5) },
  { code: "PNT-0145", customerId: "c-4", items: [{ product: "Donat Mix", qty: 4, price: 20000 }], payment: "Lunas", status: "Selesai", channel: "Booth", batch: "B07", createdAt: hoursAgo(7) },
  { code: "PNT-0144", customerId: "c-5", items: [{ product: "Donat Original", qty: 2, price: 22500 }], payment: "Belum Bayar", status: "Diterima", channel: "Instagram", batch: "B08", createdAt: hoursAgo(8) },
  { code: "PNT-0143", customerId: "c-6", items: [{ product: "Donat Bambara Keju", qty: 6, price: 20000 }], payment: "Lunas", status: "Diproses", channel: "Marketplace", batch: "B08", createdAt: hoursAgo(9) },
  { code: "PNT-0142", customerId: "c-7", items: [{ product: "Donat Mix", qty: 3, price: 20000 }], payment: "Lunas", status: "Selesai", channel: "Konsinyasi", batch: "B07", createdAt: hoursAgo(26) },
  { code: "PNT-0141", customerId: "c-8", items: [{ product: "Donat Bambara Original", qty: 2, price: 20000 }], payment: "Lunas", status: "Diterima", channel: "WhatsApp", batch: "B08", createdAt: hoursAgo(11) },
  { code: "PNT-0140", customerId: "c-6", items: [{ product: "Paket 6 Donat", qty: 1, price: 75000 }], payment: "Lunas", status: "Selesai", channel: "Marketplace", batch: "B06", createdAt: daysAgo(3) },
  { code: "PNT-0139", customerId: "c-1", items: [{ product: "Donat Bambara Cokelat", qty: 4, price: 15000 }], payment: "Lunas", status: "Selesai", channel: "WhatsApp", batch: "B06", createdAt: daysAgo(6) },
  { code: "PNT-0138", customerId: "c-9", items: [{ product: "Donat Bambara Cokelat", qty: 2, price: 15000 }], payment: "Lunas", status: "Selesai", channel: "WhatsApp", batch: "B05", createdAt: daysAgo(9) },
  { code: "PNT-0137", customerId: "c-11", items: [{ product: "Donat Original", qty: 3, price: 22500 }], payment: "Lunas", status: "Selesai", channel: "Booth", batch: "B05", createdAt: daysAgo(11) },
];

const orders: Order[] = rawOrders.map((o, i) => ({
  id: `ord-${i + 1}`,
  code: o.code,
  customerId: o.customerId,
  items: o.items,
  total: o.items.reduce((sum, it) => sum + it.qty * it.price, 0),
  payment: o.payment,
  status: o.status,
  channel: o.channel,
  batch: o.batch,
  createdAt: o.createdAt,
  updatedAt: o.createdAt,
}));

const rawTickets: Omit<Ticket, "id" | "updatedAt">[] = [
  {
    code: "TKT-0032",
    customerId: "c-6",
    orderCode: "PNT-0143",
    summary: "Pesanan belum diterima melewati hari batch",
    category: "Pengiriman",
    urgency: "Tinggi",
    status: "Baru",
    channel: "Marketplace",
    createdAt: hoursAgo(2),
    firstResponseMinutes: undefined,
  },
  {
    code: "TKT-0031",
    customerId: "c-5",
    summary: "Rasa donat tidak sesuai deskripsi varian",
    category: "Kualitas Produk",
    urgency: "Sedang",
    status: "Ditangani",
    channel: "Instagram",
    createdAt: hoursAgo(20),
    firstResponseMinutes: 12,
  },
  {
    code: "TKT-0030",
    customerId: "c-4",
    summary: "Kemasan rusak saat diambil di booth",
    category: "Kualitas Produk",
    urgency: "Sedang",
    status: "Selesai",
    channel: "Booth",
    createdAt: daysAgo(2),
    firstResponseMinutes: 25,
  },
  {
    code: "TKT-0029",
    customerId: "c-3",
    summary: "Konfirmasi pembayaran belum diterima",
    category: "Pembayaran",
    urgency: "Tinggi",
    status: "Selesai",
    channel: "Google Form",
    createdAt: daysAgo(3),
    firstResponseMinutes: 8,
  },
  {
    code: "TKT-0028",
    customerId: "c-8",
    summary: "Varian yang dikirim tidak sesuai pesanan",
    category: "Pesanan",
    urgency: "Sedang",
    status: "Menunggu Pelanggan",
    channel: "WhatsApp",
    createdAt: daysAgo(4),
    firstResponseMinutes: 18,
  },
  {
    code: "TKT-0027",
    customerId: "c-7",
    summary: "Menanyakan jadwal batch berikutnya",
    category: "Pertanyaan Umum",
    urgency: "Rendah",
    status: "Selesai",
    channel: "Konsinyasi",
    createdAt: daysAgo(5),
    firstResponseMinutes: 6,
  },
];

const tickets: Ticket[] = rawTickets.map((t, i) => ({
  id: `tkt-${i + 1}`,
  ...t,
  updatedAt: t.createdAt,
}));

const feedback: Feedback[] = [
  { id: "fb-1", customerId: "c-1", orderCode: "PNT-0139", rating: 4, comment: "Donatnya enak, cuma info status pesanan kurang jelas.", createdAt: daysAgo(5) },
  { id: "fb-2", customerId: "c-4", orderCode: "PNT-0145", rating: 5, comment: "Pelayanan di booth cepat, donat masih hangat.", createdAt: daysAgo(1) },
  { id: "fb-3", customerId: "c-2", orderCode: "PNT-0147", rating: 5, comment: "Dikabari lewat WhatsApp waktu siap diambil, enak.", createdAt: hoursAgo(3) },
  { id: "fb-4", customerId: "c-7", orderCode: "PNT-0142", rating: 4, comment: "Pengiriman konsinyasi tepat waktu.", createdAt: daysAgo(2) },
  { id: "fb-5", customerId: "c-5", orderCode: "PNT-0144", rating: 3, comment: "Rasa kurang sesuai ekspektasi, tapi responsnya cepat.", createdAt: hoursAgo(18) },
  { id: "fb-6", customerId: "c-9", orderCode: "PNT-0138", rating: 4, comment: "Pesan lewat WhatsApp, dibalas cepat.", createdAt: daysAgo(8) },
];

const conversations: Conversation[] = [
  {
    id: "cnv-1",
    customerId: "c-1",
    channel: "Instagram",
    unread: true,
    createdAt: hoursAgo(3),
    updatedAt: hoursAgo(1),
    messages: [
      { id: "cnv-1-m1", at: hoursAgo(3), direction: "masuk", text: "Kak, batch minggu ini ada rasa cokelat?" },
      { id: "cnv-1-m2", at: hoursAgo(2), direction: "keluar", text: "Ada kak, batch B08 dibuat hari ini. Mau berapa?", by: "Tim Layanan" },
      { id: "cnv-1-m3", at: hoursAgo(1), direction: "masuk", text: "Ambil 2 ya, nanti sore aku ke booth." },
    ],
  },
  {
    id: "cnv-2",
    customerId: "c-6",
    channel: "Marketplace",
    unread: true,
    createdAt: hoursAgo(2),
    updatedAt: hoursAgo(2),
    messages: [
      { id: "cnv-2-m1", at: hoursAgo(2), direction: "masuk", text: "Pesanan PNT-0143 belum sampai, katanya batch dikirim hari Jumat." },
    ],
  },
  {
    id: "cnv-3",
    customerId: "c-2",
    channel: "WhatsApp",
    unread: false,
    createdAt: hoursAgo(5),
    updatedAt: hoursAgo(4),
    messages: [
      { id: "cnv-3-m1", at: hoursAgo(5), direction: "masuk", text: "Donat yang tadi aku pesan sudah siap diambil?" },
      { id: "cnv-3-m2", at: hoursAgo(4), direction: "keluar", text: "Sudah kak, silakan diambil di booth sebelum jam 8 malam.", by: "Tim Layanan" },
    ],
  },
  {
    id: "cnv-4",
    customerId: "c-8",
    channel: "WhatsApp",
    unread: true,
    createdAt: hoursAgo(7),
    updatedAt: hoursAgo(7),
    messages: [
      { id: "cnv-4-m1", at: hoursAgo(7), direction: "masuk", text: "Bisa bayar di tempat kalau ambil langsung di booth?" },
    ],
  },
  {
    id: "cnv-5",
    customerId: "c-3",
    channel: "Google Form",
    unread: false,
    createdAt: daysAgo(1),
    updatedAt: daysAgo(1),
    messages: [
      { id: "cnv-5-m1", at: daysAgo(1), direction: "masuk", text: "Isi form: pesan paket 6 donat, sudah transfer, mohon dicek." },
      { id: "cnv-5-m2", at: daysAgo(1), direction: "keluar", text: "Terima kasih, pembayaran sudah kami catat.", by: "Tim Layanan" },
    ],
  },
  {
    id: "cnv-6",
    customerId: "c-5",
    channel: "Instagram",
    unread: false,
    createdAt: daysAgo(2),
    updatedAt: daysAgo(2),
    messages: [
      { id: "cnv-6-m1", at: daysAgo(2), direction: "masuk", text: "Varian keju masih ada stok untuk akhir pekan?" },
      { id: "cnv-6-m2", at: daysAgo(2), direction: "keluar", text: "Masih ada kak, kami siapkan tiap pagi.", by: "Zayyan" },
    ],
  },
];

export const seedState: CrmState = {
  version: 2,
  staff,
  customers,
  orders,
  tickets,
  feedback,
  conversations,
};
