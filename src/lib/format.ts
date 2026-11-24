export const rupiah = (value: number): string =>
  "Rp" + value.toLocaleString("id-ID");

export const shortDate = (iso: string): string =>
  new Date(iso).toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
  });

export const timeOnly = (iso: string): string =>
  new Date(iso).toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  });

export const dateTime = (iso: string): string =>
  `${shortDate(iso)}, ${timeOnly(iso)}`;

export const dayLabel = (date: Date): string =>
  date.toLocaleDateString("id-ID", { weekday: "short" });

export const sumItems = (
  items: { qty: number }[],
): number => items.reduce((total, item) => total + item.qty, 0);
