import { useMemo, useState } from "react";
import { ClipboardCopy, Download, MessageSquareText, Save } from "lucide-react";
import { useCrm } from "../data/useCrm";
import { repo } from "../data/repository";
import {
  MESSAGE_TEMPLATES,
  SEGMENTS,
  activityMap,
  customersInSegment,
  recipients,
  renderMessage,
  toCsv,
  unknownPlaceholders,
  type SegmentId,
} from "../domain/segments";
import { Badge } from "../components/Badges";
import { dateTime } from "../lib/format";

export function Broadcast() {
  const { state, refresh } = useCrm();
  const [segment, setSegment] = useState<SegmentId>("berulang");
  const [message, setMessage] = useState(MESSAGE_TEMPLATES[0].body);
  const [copied, setCopied] = useState(false);

  const segmentDef = SEGMENTS.find((s) => s.id === segment) ?? SEGMENTS[0];

  const counts = useMemo(() => {
    const map = new Map<SegmentId, number>();
    for (const def of SEGMENTS) {
      map.set(def.id, customersInSegment(state, def.id).length);
    }
    return map;
  }, [state]);

  const selected = useMemo(
    () => customersInSegment(state, segment),
    [state, segment],
  );
  const { withPhone, withoutPhone } = useMemo(
    () => recipients(selected),
    [selected],
  );

  const sample = withPhone[0] ?? selected[0];
  const activity = useMemo(() => activityMap(state), [state]);
  const preview = sample
    ? renderMessage(message, sample, activity.get(sample.id)?.orders ?? 0)
    : "Belum ada pelanggan di segmen ini.";

  const unknown = unknownPlaceholders(message);
  const history = state.broadcasts ?? [];

  const chooseTemplate = (id: string) => {
    const template = MESSAGE_TEMPLATES.find((t) => t.id === id);
    if (template) setMessage(template.body);
  };

  const downloadCsv = () => {
    const csv = toCsv(withPhone, state, message.trim() || undefined);
    const blob = new Blob([`\uFEFF${csv}`], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `penerima-${segment}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const copyNumbers = async () => {
    try {
      await navigator.clipboard.writeText(withPhone.map((c) => c.phone).join("\n"));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const saveDraft = () => {
    if (!message.trim()) return;
    repo.saveBroadcast({
      segmentId: segment,
      segmentLabel: segmentDef.label,
      message: message.trim(),
      recipientCount: withPhone.length,
      skippedCount: withoutPhone.length,
    });
    refresh();
  };

  return (
    <>
      <div className="crumb">Layanan</div>
      <div className="page-head">
        <div>
          <h1 className="page-title">Broadcast</h1>
          <p className="page-sub">
            Susun pesan untuk satu segmen pelanggan, lihat pratinjaunya, lalu unduh
            daftar penerima untuk dikirim manual.
          </p>
        </div>
      </div>

      <div className="notice warn" style={{ marginBottom: 14 }}>
        <strong>Belum terhubung ke WhatsApp atau Instagram</strong>
        Aplikasi ini tidak mengirim pesan. Yang kamu buat di sini adalah draf dan
        daftar nomor penerima yang bisa diunduh, supaya pengiriman tetap kamu
        lakukan sendiri dan tidak ada yang mengira pesan sudah terkirim.
      </div>

      <div className="split">
        <div className="stack">
          <section className="panel">
            <div className="panel-head">
              <h2 className="panel-title">Segmen</h2>
              <span className="inline-note">{segmentDef.rule}</span>
            </div>
            <div className="pills" style={{ marginBottom: 8 }}>
              {SEGMENTS.map((def) => (
                <button
                  key={def.id}
                  type="button"
                  className={`pill${segment === def.id ? " active" : ""}`}
                  onClick={() => setSegment(def.id)}
                >
                  {def.label} ({counts.get(def.id) ?? 0})
                </button>
              ))}
            </div>
            <p className="inline-note" style={{ margin: 0 }}>
              {segmentDef.hint}. Ada {withPhone.length} pelanggan yang bisa dihubungi
              {withoutPhone.length > 0
                ? `, ${withoutPhone.length} lainnya tanpa nomor telepon.`
                : "."}
            </p>
          </section>

          <section className="panel">
            <div className="panel-head">
              <h2 className="panel-title">Pesan</h2>
              <span className="inline-note">{message.length} karakter</span>
            </div>

            <div className="field">
              <label htmlFor="template">Mulai dari template</label>
              <select
                id="template"
                className="select-mini"
                style={{ width: "100%", borderRadius: 8, padding: "9px 10px" }}
                defaultValue={MESSAGE_TEMPLATES[0].id}
                onChange={(e) => chooseTemplate(e.target.value)}
              >
                {MESSAGE_TEMPLATES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
                <option value="sendiri">Tulis sendiri</option>
              </select>
            </div>

            <div className="field">
              <label htmlFor="isi-pesan">Isi pesan</label>
              <textarea
                id="isi-pesan"
                className="note-box"
                style={{
                  width: "100%",
                  minHeight: 120,
                  resize: "vertical",
                  border: "1px solid var(--line-strong)",
                  borderRadius: 8,
                  padding: "10px 12px",
                  font: "inherit",
                  fontSize: 12,
                  background: "#fff",
                  color: "var(--charcoal)",
                }}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
              />
            </div>

            <p className="inline-note" style={{ marginTop: 0 }}>
              Boleh dipakai: <code>{"{nama}"}</code>, <code>{"{varian}"}</code>,{" "}
              <code>{"{pesanan}"}</code>.
            </p>

            {unknown.length > 0 ? (
              <div className="notice warn" style={{ marginTop: 8 }}>
                <strong>Ada placeholder yang tidak dikenal</strong>
                {unknown.join(", ")} tidak akan terisi. Periksa ejaannya.
              </div>
            ) : null}
          </section>
        </div>

        <div className="stack">
          <section className="panel">
            <div className="panel-head">
              <h2 className="panel-title">Pratinjau</h2>
              <span className="inline-note">
                {sample ? `untuk ${sample.name}` : "belum ada penerima"}
              </span>
            </div>
            <div
              style={{
                border: "1px solid var(--line)",
                borderRadius: 12,
                background: "var(--tint-soft)",
                padding: "12px 14px",
                fontSize: 12,
                lineHeight: 1.6,
                whiteSpace: "pre-wrap",
                minHeight: 84,
              }}
            >
              {preview}
            </div>
            <p className="inline-note" style={{ marginBottom: 0 }}>
              Pratinjau memakai data penerima pertama. Pesan yang sudah terisi nama
              ikut masuk ke berkas CSV, jadi kamu tinggal menyalinnya per baris.
            </p>
          </section>

          <section className="panel">
            <div className="panel-head">
              <h2 className="panel-title">Penerima</h2>
              <span className="inline-note">{withPhone.length} nomor siap</span>
            </div>

            {withoutPhone.length > 0 ? (
              <div className="notice" style={{ marginBottom: 10 }}>
                <strong>{withoutPhone.length} pelanggan dilewati</strong>
                {withoutPhone.map((c) => c.name).join(", ")} belum punya nomor
                telepon, jadi tidak bisa dihubungi.
              </div>
            ) : null}

            {withPhone.length === 0 ? (
              <p className="inline-note">
                Segmen ini belum punya pelanggan dengan nomor telepon.
              </p>
            ) : (
              <div style={{ overflowX: "auto", marginBottom: 12 }}>
                <table>
                  <thead>
                    <tr>
                      <th>Nama</th>
                      <th>Nomor</th>
                      <th>Varian</th>
                    </tr>
                  </thead>
                  <tbody>
                    {withPhone.slice(0, 8).map((c) => (
                      <tr key={c.id}>
                        <td>{c.name}</td>
                        <td className="mono">{c.phone}</td>
                        <td>{c.favoriteFlavor ?? "-"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {withPhone.length > 8 ? (
                  <p className="inline-note" style={{ marginBottom: 0 }}>
                    dan {withPhone.length - 8} penerima lain, ikut masuk ke berkas
                    unduhan.
                  </p>
                ) : null}
              </div>
            )}

            <div className="actions">
              <button
                className="btn"
                type="button"
                onClick={copyNumbers}
                disabled={withPhone.length === 0}
              >
                <ClipboardCopy size={14} strokeWidth={2} />
                {copied ? "Nomor tersalin" : "Salin nomor"}
              </button>
              <button
                className="btn"
                type="button"
                onClick={downloadCsv}
                disabled={withPhone.length === 0}
              >
                <Download size={14} strokeWidth={2} /> Unduh CSV
              </button>
            </div>
          </section>

          <section className="panel">
            <div className="panel-head">
              <h2 className="panel-title">Simpan sebagai draf</h2>
            </div>
            <button
              className="btn btn-primary w-full"
              type="button"
              onClick={saveDraft}
              disabled={!message.trim()}
            >
              <Save size={14} strokeWidth={2} /> Simpan draf
            </button>
            <p className="inline-note" style={{ marginBottom: 0, marginTop: 8 }}>
              Draf disimpan supaya bisa dipakai lagi, bukan tanda pesan terkirim.
            </p>
          </section>
        </div>
      </div>

      <section className="panel" style={{ marginTop: 14 }}>
        <div className="panel-head">
          <h2 className="panel-title">
            <MessageSquareText size={14} strokeWidth={2} style={{ verticalAlign: "-2px" }} />{" "}
            Riwayat draf
          </h2>
          <span className="inline-note">{history.length} draf</span>
        </div>

        {history.length === 0 ? (
          <p className="inline-note">
            Belum ada draf. Pilih segmen, susun pesan, lalu simpan.
          </p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Waktu</th>
                <th>Segmen</th>
                <th>Penerima</th>
                <th>Pesan</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {history.map((item) => (
                <tr key={item.id}>
                  <td className="mono">{dateTime(item.at)}</td>
                  <td>{item.segmentLabel}</td>
                  <td className="num">
                    {item.recipientCount}
                    {item.skippedCount > 0 ? ` (+${item.skippedCount} dilewati)` : ""}
                  </td>
                  <td style={{ maxWidth: 320 }}>
                    {item.message.length > 90
                      ? `${item.message.slice(0, 90)}...`
                      : item.message}
                  </td>
                  <td>
                    <Badge kind="mute">Draf</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <p className="hint">
        Karena kanal belum terhubung, status draf tidak pernah berubah menjadi
        terkirim. Setelah mengunduh CSV, pengiriman dilakukan manual dari WhatsApp
        atau Instagram.
      </p>
    </>
  );
}
