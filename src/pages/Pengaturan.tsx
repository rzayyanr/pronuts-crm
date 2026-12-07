import { useRef, useState, useSyncExternalStore } from "react";
import {
  DatabaseBackup,
  Download,
  RotateCcw,
  Trash2,
  Upload,
  UserPlus,
} from "lucide-react";
import { useCrm } from "../data/useCrm";
import { repo } from "../data/repository";
import { seedState } from "../data/seed";
import { Badge } from "../components/Badges";
import { THEMES } from "../lib/theme";
import { setTheme, subscribeTheme, themeSnapshot } from "../lib/themeStore";
import {
  backupFileName,
  backupJson,
  canRemoveStaff,
  summarize,
  validateBackup,
  validateStaffInput,
} from "../domain/settings";
import { dateTime } from "../lib/format";

export function Pengaturan() {
  const { state, refresh } = useCrm();
  const me = repo.currentStaff();

  const [confirmReset, setConfirmReset] = useState(false);
  const [resetDone, setResetDone] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [importNote, setImportNote] = useState<string | null>(null);
  const [staffError, setStaffError] = useState<string | null>(null);
  const theme = useSyncExternalStore(subscribeTheme, themeSnapshot, themeSnapshot);
  const [form, setForm] = useState({ name: "", email: "", role: "layanan" as "admin" | "layanan" });
  const fileRef = useRef<HTMLInputElement>(null);

  const data = summarize(state);

  const doReset = () => {
    repo.resetDemo();
    setConfirmReset(false);
    setResetDone(true);
    setImportError(null);
    setImportNote(null);
    refresh();
  };

  const doDownload = () => {
    const blob = new Blob([backupJson(state)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = backupFileName(state);
    link.style.display = "none";
    document.body.appendChild(link);
    link.click();
    setTimeout(() => {
      link.remove();
      URL.revokeObjectURL(url);
    }, 1500);
  };

  const doImport = async (file: File) => {
    setImportNote(null);
    const raw = await file.text();
    const check = validateBackup(raw, seedState.version);
    if (!check.ok || !check.state) {
      setImportError(check.error ?? "Berkas cadangan tidak bisa dipakai.");
      return;
    }
    repo.importState(check.state);
    setImportError(null);
    setImportNote(
      `Cadangan dipulihkan: ${check.state.customers.length} pelanggan, ${check.state.orders.length} pesanan.${check.note ? ` ${check.note}` : ""}`,
    );
    refresh();
  };

  const submitStaff = () => {
    const error = validateStaffInput(form, state.staff);
    if (error) {
      setStaffError(error);
      return;
    }
    repo.addStaff(form.name, form.email, form.role);
    setForm({ name: "", email: "", role: "layanan" });
    setStaffError(null);
    refresh();
  };

  const removeStaff = (id: string) => {
    const error = canRemoveStaff(state.staff, id, me?.id ?? null);
    if (error) {
      setStaffError(error);
      return;
    }
    repo.removeStaff(id);
    setStaffError(null);
    refresh();
  };

  return (
    <>
      <div className="page-head">
        <div>
          <div className="page-title-row">
            <h1 className="page-title">Pengaturan</h1>
            <span className="page-count">v{state.version}</span>
          </div>
          <p className="page-sub">
            Cadangan JSON, akun staf, dan mode tampilan tersimpan di peramban ini.
          </p>
        </div>
      </div>

      <div className="split">
        <div className="stack">
          <section className="panel">
            <div className="panel-head">
              <h2 className="panel-title">Data & Cadangan</h2>
              <button className="btn btn-sm" type="button" onClick={doDownload}>
                <Download size={14} strokeWidth={1.5} /> Unduh JSON
              </button>
            </div>

            <div className="mini-stats" style={{ marginBottom: 14 }}>
              <div className="mini-stat">
                <div className="v">{data.customers}</div>
                <div className="l">Pelanggan aktif</div>
              </div>
              <div className="mini-stat">
                <div className="v">{data.orders}</div>
                <div className="l">Pesanan</div>
              </div>
              <div className="mini-stat">
                <div className="v">{data.tickets}</div>
                <div className="l">Tiket</div>
              </div>
              <div className="mini-stat">
                <div className="v">{data.feedback}</div>
                <div className="l">Feedback</div>
              </div>
              <div className="mini-stat">
                <div className="v">{data.drafts}</div>
                <div className="l">Draf broadcast</div>
              </div>
              <div className="mini-stat">
                <div className="v">{data.merged}</div>
                <div className="l">Tergabung</div>
              </div>
            </div>

            <button
              type="button"
              className={`dropzone${dragging ? " dragging" : ""}`}
              onClick={() => fileRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                const file = e.dataTransfer.files?.[0];
                if (file) void doImport(file);
              }}
            >
              <Upload size={18} strokeWidth={1.5} />
              <span style={{ fontSize: 13, fontWeight: 600, color: "var(--charcoal)" }}>
                Pulihkan dari berkas cadangan JSON
              </span>
              <span className="inline-note">
                Seret berkas ke sini atau klik untuk memilih (.json)
              </span>
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              aria-label="Berkas cadangan"
              style={{ display: "none" }}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void doImport(file);
                e.target.value = "";
              }}
            />

            {importError ? (
              <div className="form-error" role="alert" style={{ marginTop: 12 }}>
                {importError}
              </div>
            ) : null}
            {importNote ? (
              <div className="notice" style={{ marginTop: 12 }}>
                {importNote}
              </div>
            ) : null}

            <div style={{ marginTop: 14, paddingTop: 14, borderTop: "1px solid var(--line)" }}>
              {confirmReset ? (
                <div className="notice warn">
                  <strong>Reset semua perubahan ke data contoh?</strong>
                  Pesanan, tiket, penggabungan, dan draf akan kembali ke kondisi awal.
                  <div className="actions" style={{ marginTop: 10 }}>
                    <button className="btn btn-primary btn-sm" type="button" onClick={doReset}>
                      Ya, reset sekarang
                    </button>
                    <button
                      className="btn btn-sm"
                      type="button"
                      onClick={() => setConfirmReset(false)}
                    >
                      Batal
                    </button>
                  </div>
                </div>
              ) : (
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
                  <span className="inline-note">
                    {resetDone
                      ? "Data contoh sudah dikembalikan."
                      : "Kembalikan seluruh data ke kondisi demo awal."}
                  </span>
                  <button
                    className="btn btn-danger btn-sm"
                    type="button"
                    onClick={() => {
                      setResetDone(false);
                      setConfirmReset(true);
                    }}
                  >
                    <RotateCcw size={13} strokeWidth={1.5} /> Reset Data
                  </button>
                </div>
              )}
            </div>
          </section>

          <section className="panel">
            <div className="panel-head">
              <h2 className="panel-title">Akun Staf</h2>
              <span className="inline-note mono">{state.staff.length} akun</span>
            </div>

            <div className="table-wrap" style={{ marginBottom: 14 }}>
              <table>
                <thead>
                  <tr>
                    <th>Nama</th>
                    <th>Email</th>
                    <th>Peran</th>
                    <th style={{ textAlign: "right" }}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {state.staff.map((s) => (
                    <tr key={s.id}>
                      <td className="cell-primary">
                        {s.name}
                        {s.id === me?.id ? (
                          <span className="inline-note" style={{ fontWeight: 400 }}>
                            {" "}
                            (aktif)
                          </span>
                        ) : null}
                      </td>
                      <td className="mono">{s.email}</td>
                      <td>
                        <Badge kind={s.role === "admin" ? "info" : "mute"}>
                          {s.role}
                        </Badge>
                      </td>
                      <td style={{ textAlign: "right" }}>
                        <button
                          className="btn btn-sm"
                          type="button"
                          onClick={() => removeStaff(s.id)}
                          disabled={s.id === me?.id}
                          aria-label={`Hapus akun ${s.name}`}
                        >
                          <Trash2 size={13} strokeWidth={1.5} /> Hapus
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr) 124px auto",
                gap: 10,
                alignItems: "end",
              }}
            >
              <div className="field" style={{ marginBottom: 0 }}>
                <label htmlFor="staf-nama">Nama</label>
                <input
                  id="staf-nama"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Nama staf"
                />
              </div>
              <div className="field" style={{ marginBottom: 0 }}>
                <label htmlFor="staf-email">Email</label>
                <input
                  id="staf-email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="nama@pronuts.id"
                />
              </div>
              <div className="field" style={{ marginBottom: 0 }}>
                <label htmlFor="staf-peran">Peran</label>
                <select
                  id="staf-peran"
                  value={form.role}
                  onChange={(e) =>
                    setForm({ ...form, role: e.target.value as "admin" | "layanan" })
                  }
                >
                  <option value="layanan">layanan</option>
                  <option value="admin">admin</option>
                </select>
              </div>
              <button className="btn btn-primary" type="button" onClick={submitStaff}>
                <UserPlus size={14} strokeWidth={1.5} /> Tambah
              </button>
            </div>

            {staffError ? (
              <div className="form-error" role="alert" style={{ marginTop: 10 }}>
                {staffError}
              </div>
            ) : null}

            <p className="hint" style={{ marginBottom: 0 }}>
              Semua akun staf menggunakan kata sandi demo yang sama (bukan autentikasi produksi).
            </p>
          </section>
        </div>

        <div className="stack">
          <section className="panel">
            <div className="panel-head">
              <h2 className="panel-title">Mode Tampilan</h2>
            </div>
            <div className="theme-cards">
              {THEMES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className="theme-card"
                  aria-pressed={theme === t.id}
                  onClick={() => setTheme(t.id)}
                >
                  <div className="theme-preview">
                    <span style={{ flex: 1, background: t.surface }} />
                    <span style={{ width: 28, background: t.primary }} />
                  </div>
                  <div style={{ fontSize: 13, fontWeight: 600 }}>{t.label}</div>
                </button>
              ))}
            </div>
          </section>

          <section className="panel">
            <div className="panel-head">
              <h2 className="panel-title">Tentang</h2>
            </div>
            <div className="kv">
              <div className="kv-row">
                <span>Aplikasi</span>
                <strong>PRONUTS CRM</strong>
              </div>
              <div className="kv-row">
                <span>Versi data</span>
                <strong className="mono">v{state.version}</strong>
              </div>
              <div className="kv-row">
                <span>Penyimpanan</span>
                <strong className="mono">localStorage</strong>
              </div>
              <div className="kv-row">
                <span>Terakhir diubah</span>
                <strong className="mono">
                  {state.orders.length > 0
                    ? dateTime(
                        state.orders
                          .map((o) => o.updatedAt)
                          .sort()
                          .at(-1) as string,
                      )
                    : "-"}
                </strong>
              </div>
            </div>

            <div className="actions" style={{ marginTop: 14 }}>
              <a
                className="btn btn-sm"
                href="https://pronuts-crm.vercel.app"
                target="_blank"
                rel="noreferrer"
              >
                <DatabaseBackup size={14} strokeWidth={1.5} /> Situs produksi
              </a>
              <a
                className="btn btn-sm"
                href="https://github.com/rzayyanr/pronuts-crm"
                target="_blank"
                rel="noreferrer"
              >
                Repo GitHub
              </a>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
