import { Info } from "lucide-react";

/**
 * Ditampilkan untuk layar yang sudah dirancang di Figma tetapi belum
 * diimplementasikan. Sengaja dibuat terus terang, bukan disembunyikan
 * di balik tombol yang seolah berfungsi.
 */
export function BelumDikerjakan({
  title,
  description,
  planned,
}: {
  title: string;
  description: string;
  planned: string[];
}) {
  return (
    <>
      <div className="crumb">{title}</div>
      <div className="page-head">
        <div>
          <h1 className="page-title">{title}</h1>
          <p className="page-sub">Belum diimplementasikan pada tahap ini.</p>
        </div>
        <div className="actions">
          <span className="badge badge-warn">Belum dikerjakan</span>
        </div>
      </div>

      <div className="state">
        <div className="state-icon">
          <Info size={26} strokeWidth={1.8} />
        </div>
        <h3>{title} belum bisa dipakai</h3>
        <p>{description}</p>
        <div style={{ marginTop: 6, textAlign: "left" }}>
          <div className="inline-note" style={{ marginBottom: 6 }}>
            Yang direncanakan di layar ini:
          </div>
          <ul
            style={{
              margin: 0,
              paddingLeft: 18,
              fontSize: 12,
              color: "var(--muted)",
              lineHeight: 1.7,
            }}
          >
            {planned.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      </div>
    </>
  );
}
