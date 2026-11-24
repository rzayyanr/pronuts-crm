import type { ReactNode } from "react";
import type { OrderStatus, PaymentStatus, TicketStatus, Urgency } from "../domain/types";

export type BadgeKind = "ok" | "info" | "new" | "warn" | "danger" | "mute";

const ORDER_KIND: Record<OrderStatus, BadgeKind> = {
  Selesai: "ok",
  Diproses: "info",
  Diterima: "new",
  "Siap Diambil": "warn",
  Dibatalkan: "mute",
};

const PAYMENT_KIND: Record<PaymentStatus, BadgeKind> = {
  Lunas: "ok",
  "Menunggu Verifikasi": "warn",
  "Belum Bayar": "mute",
};

const TICKET_KIND: Record<TicketStatus, BadgeKind> = {
  Selesai: "ok",
  Ditangani: "info",
  Baru: "new",
  "Menunggu Pelanggan": "warn",
};

const URGENCY_KIND: Record<Urgency, BadgeKind> = {
  Tinggi: "danger",
  Sedang: "warn",
  Rendah: "ok",
};

export function Badge({ kind, children }: { kind: BadgeKind; children: ReactNode }) {
  return <span className={`badge badge-${kind}`}>{children}</span>;
}

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return <Badge kind={ORDER_KIND[status]}>{status}</Badge>;
}

export function PaymentBadge({ status }: { status: PaymentStatus }) {
  return <Badge kind={PAYMENT_KIND[status]}>{status}</Badge>;
}

export function TicketStatusBadge({ status }: { status: TicketStatus }) {
  return <Badge kind={TICKET_KIND[status]}>{status}</Badge>;
}

export function UrgencyBadge({ status }: { status: Urgency }) {
  return <Badge kind={URGENCY_KIND[status]}>{status}</Badge>;
}
