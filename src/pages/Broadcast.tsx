import { useMemo, useState } from "react";
import { ClipboardCopy, Download, MessageSquareText, Save } from "lucide-react";
import { useCrm } from "../data/useCrm";
import { repo } from "../data/repository";
import {
  MESSAGE_TEMPLATES,
  PLACEHOLDERS,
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
import { downloadCsvFile } from "../lib/csv";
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

  const insertPlaceholder = (token: string) => {
    setMessage((prev) => `${prev}${prev.endsWith(" ") || !prev ? "" : " "}{${token}}`);
  };

  const downloadCsv = () => {
    const csv = toCsv(withPhone, state, message.trim() || undefined);
    downloadCsvFile(`penerima-${segment}.csv`, csv);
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
      <div className="page-head">
        <div>
          <div className="page-title-row">
            <h1 className="page-title">Broadcast</h1>
            <span className="page-count">{withPhone.length} siap kirim</span>
          </div>
          <p className="page-sub">
            Ekspor CSV atau salin nomor segmen untuk pengiriman manual via WhatsApp/Instagram.
          </p>
        </div>
        <div className="actions">
          <Badge kind="warn">Ekspor Manual</Badge>
          <button
            className="btn btn-primary"
            type="button"
            onClick={downloadCsv}
            disabled={withPhone.length === 0}
          >
            <Download size={14} strokeWidth={1.5} /> Unduh CSV ({withPhone.length})
          </button>
        </div>
      </div>

      {/* Segment Underline Tabs */}
      <div className="tabs" role="tablist" aria-label="Pilih segmen pelanggan">
        {SEGMENTS.map((def) => (
          <button
            key={def.id}
            type="button"
            role="tab"
            aria-selected={segment === def.id}
            className={`tab${segment === def.id ? " active" : ""}`}
            onClick={() => setSegment(def.id)}
          >
            {def.label} <span className="tab-count">{counts.get(def.id) ?? 0}</span>
          </button>
        ))}
      </div>

      <div className="split">
        <div className="stack">
          <section className="panel">
            <div className="panel-head">
              <h2 className="panel-title">Susun Pesan</h2>
              <span className="inline-note mono">{message.length} karakter</span>
            </div>

            <div className="pills" style={{ marginBottom: 14 }}>
              {MESSAGE_TEMPLATES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={`pill${message === t.body ? " active" : ""}`}
                  onClick={() => chooseTemplate(t.id)}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="field">
              <label htmlFor="isi-pesan">Isi pesan</label>
              <textarea
                id="isi-pesan"
                rows={5}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
              />
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
              <span className="inline-note">Sisipkan:</span>
              {PLACEHOLDERS.map((token) => (
                <button
                  key={token}
                  type="button"
                  className="chip-insert"
                  onClick={() => insertPlaceholder(token)}
                >
                  {`{${token}}`}
                </button>
              ))}
            </div>

            {unknown.length > 0 ? (
              <div className="notice warn" style={{ marginTop: 12 }}>
                <strong>Placeholder tidak dikenal: {unknown.join(", ")}</strong>
                Periksa ejaannya agar terisi otomatis saat diekspor.
              </div>
            ) : null}
          </section>

          <section className="panel">
            <div className="panel-head">
              <h2 className="panel-title">
                Daftar Penerima ({segmentDef.label})
              </h2>
              <span className="inline-note">{segmentDef.rule}</span>
            </div>

            {withoutPhone.length > 0 ? (
              <div className="notice-inline warn">
                <span>
                  {withoutPhone.length} dilewati tanpa nomor:{" "}
                  {withoutPhone.map((c) => c.name).join(", ")}
                </span>
              </div>
            ) : null}

            {withPhone.length === 0 ? (
              <p className="inline-note">Segmen ini belum memiliki pelanggan dengan nomor telepon.</p>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Nama</th>
                      <th>Nomor</th>
                      <th>Varian Favorit</th>
                    </tr>
                  </thead>
                  <tbody>
                    {withPhone.slice(0, 8).map((c) => (
                      <tr key={c.id}>
                        <td className="cell-primary">{c.name}</td>
                        <td className="mono">{c.phone}</td>
                        <td>{c.favoriteFlavor ?? "-"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>

        <div className="stack">
          <section className="panel">
            <div className="panel-head">
              <h2 className="panel-title">Pratinjau Pesan</h2>
              <span className="inline-note">
                {sample ? sample.name : "kosong"}
              </span>
            </div>
            <div className="preview-bubble">{preview}</div>
            <div className="actions" style={{ marginTop: 14 }}>
              <button
                className="btn"
                type="button"
                onClick={copyNumbers}
                disabled={withPhone.length === 0}
              >
                <ClipboardCopy size={14} strokeWidth={1.5} />
                {copied ? "Tersalin" : "Salin Nomor"}
              </button>
              <button
                className="btn btn-soft"
                type="button"
                onClick={saveDraft}
                disabled={!message.trim()}
              >
                <Save size={14} strokeWidth={1.5} /> Simpan Draf
              </button>
            </div>
          </section>

          <section className="panel">
            <div className="panel-head">
              <h2 className="panel-title">
                <MessageSquareText size={15} strokeWidth={1.5} aria-hidden="true" />
                Riwayat Draf
              </h2>
              <span className="inline-note mono">{history.length}</span>
            </div>

            {history.length === 0 ? (
              <p className="inline-note" style={{ margin: 0 }}>
                Belum ada draf tersimpan.
              </p>
            ) : (
              <div className="priority-list">
                {history.map((item) => (
                  <div key={item.id} className="priority-item" style={{ alignItems: "flex-start" }}>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                        <span className="cell-primary">{item.segmentLabel}</span>
                        <Badge kind="mute">{item.recipientCount} penerima</Badge>
                      </div>
                      <div className="cell-sub" style={{ color: "var(--muted)" }}>
                        {item.message.length > 85
                          ? `${item.message.slice(0, 85)}...`
                          : item.message}
                      </div>
                      <div className="cell-sub mono">{dateTime(item.at)}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
