export type Channel =
  | "Instagram"
  | "WhatsApp"
  | "Google Form"
  | "Booth"
  | "Konsinyasi"
  | "Marketplace";

export const CHANNELS: Channel[] = [
  "Instagram",
  "WhatsApp",
  "Google Form",
  "Booth",
  "Konsinyasi",
  "Marketplace",
];

export type OrderStatus =
  | "Diterima"
  | "Diproses"
  | "Siap Diambil"
  | "Selesai"
  | "Dibatalkan";

export const ORDER_STATUSES: OrderStatus[] = [
  "Diterima",
  "Diproses",
  "Siap Diambil",
  "Selesai",
  "Dibatalkan",
];

export type PaymentStatus = "Lunas" | "Menunggu Verifikasi" | "Belum Bayar";

export type TicketStatus =
  | "Baru"
  | "Ditangani"
  | "Menunggu Pelanggan"
  | "Selesai";

export const TICKET_STATUSES: TicketStatus[] = [
  "Baru",
  "Ditangani",
  "Menunggu Pelanggan",
  "Selesai",
];

export type Urgency = "Tinggi" | "Sedang" | "Rendah";

export type TicketCategory =
  | "Pengiriman"
  | "Kualitas Produk"
  | "Pembayaran"
  | "Pesanan"
  | "Pertanyaan Umum";

export interface Customer {
  id: string;
  name: string;
  phone: string;
  channel: Channel;
  createdAt: string;
  favoriteFlavor?: string;
  /** Bila terisi, pelanggan ini sudah digabung ke pelanggan lain. */
  mergedInto?: string;
}

/** Catatan satu penggabungan, disimpan supaya bisa dibatalkan. */
export interface CustomerMerge {
  id: string;
  at: string;
  by?: string;
  survivorId: string;
  /** Salinan induk sebelum digabung, dipakai saat pembatalan. */
  survivorBefore: Customer;
  /** Salinan pelanggan yang diserap, dipakai saat pembatalan. */
  absorbed: Customer[];
  moved: {
    orders: { id: string; from: string }[];
    tickets: { id: string; from: string }[];
    feedback: { id: string; from: string }[];
  };
  revertedAt?: string;
}

export interface OrderItem {
  product: string;
  qty: number;
  price: number;
}

export interface Order {
  id: string;
  code: string;
  customerId: string;
  items: OrderItem[];
  total: number;
  payment: PaymentStatus;
  status: OrderStatus;
  channel: Channel;
  batch: string;
  createdAt: string;
  updatedAt: string;
}

export type TicketEventKind = "dibuat" | "respons" | "status" | "catatan";

/** Satu kejadian pada tiket, dipakai untuk riwayat di layar detail. */
export interface TicketEvent {
  id: string;
  at: string;
  kind: TicketEventKind;
  text: string;
  by?: string;
}

export interface Ticket {
  id: string;
  code: string;
  customerId: string;
  orderCode?: string;
  summary: string;
  category: TicketCategory;
  urgency: Urgency;
  status: TicketStatus;
  channel: Channel;
  createdAt: string;
  updatedAt: string;
  /** Menit sampai respons pertama diberikan staf. Kosong bila belum direspons. */
  firstResponseMinutes?: number;
  internalNote?: string;
  /** Riwayat kejadian. Boleh kosong pada data lama. */
  events?: TicketEvent[];
}

export type MessageDirection = "masuk" | "keluar";

export interface ChatMessage {
  id: string;
  at: string;
  direction: MessageDirection;
  text: string;
  /** Nama staf yang mencatat balasan. */
  by?: string;
}

/**
 * Percakapan dari satu kanal. Pesan di sini adalah salinan yang tercatat di
 * aplikasi, bukan tarikan langsung dari WhatsApp atau Instagram.
 */
export interface Conversation {
  id: string;
  customerId: string;
  channel: Channel;
  messages: ChatMessage[];
  unread: boolean;
  /** Terisi bila percakapan sudah dijadikan tiket. */
  ticketCode?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Feedback {
  id: string;
  customerId: string;
  orderCode?: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface Staff {
  id: string;
  name: string;
  email: string;
  role: "admin" | "layanan";
}

export interface Metrics {
  ordersToday: number;
  activeBatches: number;
  readyForPickup: number;
  openTickets: number;
  averageResponseMinutes: number;
  csat: number;
  repeatCustomers: number;
  totalCustomers: number;
}

/**
 * Catatan pesan yang disiapkan untuk satu segmen. Aplikasi ini belum terhubung
 * ke WhatsApp atau Instagram, jadi yang disimpan adalah draf beserta daftar
 * penerimanya, bukan bukti pesan terkirim.
 */
export interface Broadcast {
  id: string;
  at: string;
  segmentId: string;
  segmentLabel: string;
  message: string;
  recipientCount: number;
  skippedCount: number;
  by?: string;
}

export interface CrmState {
  version: number;
  staff: Staff[];
  customers: Customer[];
  orders: Order[];
  tickets: Ticket[];
  feedback: Feedback[];
  merges?: CustomerMerge[];
  broadcasts?: Broadcast[];
  conversations?: Conversation[];
}
