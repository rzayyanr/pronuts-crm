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
    // diberi jeda supaya pengunduhan sempat dimulai sebelum elemen dilepas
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

  const pickTheme = (id: typeof theme) => {
    setTheme(id);
  };

  return (
    <>
      <div className="crumb">Sistem</div>
      <div className="page-head">
        <div>
          <h1 className="page-title">Pengaturan</h1>
          <p className="page-sub">
            Kelola data contoh, cadangan, akun staf, dan tampilan. Semua perubahan
            tersimpan di peramban ini saja.
          </p>
        </div>
      </div>

      <div className="split">
        <div className="stack">
          <section className="panel">
            <div className="panel-head">
              <h2 className="panel-title">Data</h2>
              <span className="inline-note">versi data {state.version}</span>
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
                <div className="l">Pelanggan digabung</div>
              </div>
            </div>

            {confirmReset ? (
              <div className="notice warn" style={{ marginBottom: 12 }}>
                <strong>Reset akan menghapus semua perubahan</strong>
                Pesanan, tiket, penggabungan pelanggan, dan draf broadcast kembali
                ke data contoh awal. Cadangkan dulu kalau masih diperlukan.
                <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
                  <button className="btn btn-primary" type="button" onClick={doReset}>
                    Ya, reset sekarang
                  </button>
                  <button className="btn" type="button" onClick={() => setConfirmReset(false)}>
                    Batal
                  </button>
                </div>
              </div>
            ) : null}

            {resetDone ? (
              <div className="notice" style={{ marginBottom: 12 }}>
                Data contoh sudah dikembalikan. Angka di Ringkasan ikut kembali ke
                nilai awal.
              </div>
            ) : null}

            <div className="actions" style={{ marginBottom: 10 }}>
              <button
                className="btn btn-danger"
                type="button"
                onClick={() => {
                  setResetDone(false);
                  setConfirmReset(true);
                }}
              >
                <RotateCcw size={14} strokeWidth={2} /> Kembalikan ke data contoh
              </button>
              <button className="btn" type="button" onClick={doDownload}>
                <Download size={14} strokeWidth={2} /> Unduh cadangan
              </button>
              <button
                className="btn btn-danger"
                type="button"
                onClick={() => fileRef.current?.click()}
                title="Mengganti seluruh data dengan isi berkas cadangan"
              >
                <Upload size={14} strokeWidth={2} /> Pulihkan dari berkas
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
            </div>

            {importError ? (
              <div className="form-error" role="alert">
                {importError}
              </div>
            ) : null}
            {importNote ? <div className="notice">{importNote}</div> : null}

            <p className="inline-note" style={{ marginBottom: 0 }}>
              Cadangan berupa berkas JSON berisi seluruh data. Berkas dari versi
              data lama tetap bisa dipulihkan, versinya dinaikkan otomatis.
            </p>
          </section>

          <section className="panel">
            <div className="panel-head">
              <h2 className="panel-title">Akun staf</h2>
              <span className="inline-note">{state.staff.length} akun</span>
            </div>

            <table style={{ marginBottom: 12 }}>
              <thead>
                <tr>
                  <th>Nama</th>
                  <th>Email</th>
                  <th>Peran</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {state.staff.map((s) => (
                  <tr key={s.id}>
                    <td>
                      {s.name}
                      {s.id === me?.id ? (
                        <span className="inline-note"> (sedang dipakai)</span>
                      ) : null}
                    </td>
                    <td className="mono">{s.email}</td>
                    <td>
                      <Badge kind={s.role === "admin" ? "info" : "mute"}>
                        {s.role === "admin" ? "admin" : "layanan"}
                      </Badge>
                    </td>
                    <td>
                      <button
                        className="btn"
                        type="button"
                        style={{ padding: "5px 12px" }}
                        onClick={() => removeStaff(s.id)}
                        disabled={s.id === me?.id}
                        title={
                          s.id === me?.id
                            ? "Akun yang sedang dipakai tidak bisa dihapus"
                            : `Hapus akun ${s.name}`
                        }
                        aria-label={`Hapus akun ${s.name}`}
                      >
                        <Trash2 size={13} strokeWidth={2} /> Hapus
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr) 132px auto",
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
                  className="select-mini"
                  style={{ width: "100%", borderRadius: 8, padding: "9px 10px" }}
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
                <UserPlus size={14} strokeWidth={2} /> Tambah
              </button>
            </div>

            {staffError ? (
              <div className="form-error" role="alert">
                {staffError}
              </div>
            ) : null}

            <div className="notice warn">
              <strong>Kata sandi semua akun masih sama</strong>
              Aplikasi ini memakai satu kata sandi demo untuk semua staf. Akun baru
              bisa masuk dengan kata sandi itu, dan itu bukan autentikasi sungguhan.
            </div>
          </section>
        </div>

        <div className="stack">
          <section className="panel">
            <div className="panel-head">
              <h2 className="panel-title">Tampilan</h2>
            </div>
            <div className="actions">
              {THEMES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={`btn${theme === t.id ? " btn-primary" : ""}`}
                  aria-pressed={theme === t.id}
                  onClick={() => pickTheme(t.id)}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <p className="inline-note" style={{ marginBottom: 0, marginTop: 10 }}>
              Pilihan tersimpan di peramban dan sama dengan pemilih warna di kiri
              bawah sidebar.
            </p>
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
                <strong>{state.version}</strong>
              </div>
              <div className="kv-row">
                <span>Penyimpanan</span>
                <strong>localStorage</strong>
              </div>
              <div className="kv-row">
                <span>Terakhir diubah</span>
                <strong>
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

            <div className="notice" style={{ marginTop: 12 }}>
              <strong>Data hanya ada di peramban ini</strong>
              Tidak ada server yang menyimpan data, jadi membuka aplikasi di
              perangkat lain akan menampilkan data contoh, bukan data yang kamu
              ubah di sini.
            </div>

            <div className="actions" style={{ marginTop: 12 }}>
              <a
                className="btn"
                href="https://pronuts-crm.vercel.app"
                target="_blank"
                rel="noreferrer"
              >
                <DatabaseBackup size={14} strokeWidth={2} /> Situs produksi
              </a>
              <a
                className="btn"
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
