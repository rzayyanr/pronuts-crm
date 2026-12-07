# PRONUTS CRM Design Specification v1.0 (Craft & Operations Edition)

UI/UX, visual craft, interaction architecture, token system, and information hierarchy specification for **PRONUTS CRM** (Dashboard Layanan Pelanggan & Operasional Pesanan Donat Kacang Bambara).

| Item | Value |
|---|---|
| **Status** | Draft v1.0 (Craft & Operations Edition — Collapsible Nav, Floating Drawers & Unified KPI Strip) |
| **Related Docs** | `README.md` |
| **Visual Reference** | Conceptzilla — *CRM Dashboard Design for Sales Performance Management* (Dribbble `#27071630`) |
| **Color Constraint** | **Strict Preservation** — Menggunakan 100% palet warna eksisting PRONUTS (`pronuts` & `abu` wireframe di `src/index.css`) tanpa menambah hex warna baru di luar token |
| **Primary Data Source** | `localStorage` via satu pintu `src/data/repository.ts` (`prontus.crm.state.v1`, `prontus.crm.session.v1`, `prontus.crm.theme`) |
| **Design Stance** | Minimalist, airy modern SaaS CRM yang memadukan ketenangan operasional (Conceptzilla) dengan kehangatan palet organik PRONUTS; tanpa dependency tambahan yang tidak perlu (*zero bloat*) |

---

# 1. Design Intent & Philosophy

PRONUTS CRM bukan sekadar daftar pesanan dan catatan keluhan yang dipindahkan dari spreadsheet atau chat manual. Aplikasi ini adalah **Customer Operations Hub** untuk usaha donat kacang bambara yang menyatukan enam kanal penjualan (*Instagram, WhatsApp, Google Form, Booth, Konsinyasi, Marketplace*) menjadi satu alur kerja yang cepat dipindai, bersih, dan bebas duplikasi.

### Prinsip Desain Utama:
1. **Scan-First Operational Hierarchy**: Setiap halaman mengikuti alur kerja staf layanan (*Status/KPI Strip $\to$ Filter Tab & Search $\to$ Spacious Data Table $\to$ Floating Detail Drawer*), mengadaptasi pola Conceptzilla agar staf dapat menilai kondisi dan bertindak tanpa bolak-balik halaman penuh.
2. **Restrained Craft, Zero Bloat (Ponytail + Tufte)**: Maksimalkan *data-ink ratio*. Gunakan ruang putih lega, garis pemisah tipis `1px` (*hairline dividers*), pil status tenang, dan *micro-visualizations* berbasis SVG/CSS murni (tanpa menambah library chart atau CSS framework baru).
3. **Strict Palette Fidelity, Elevated UI Craft**: Seluruh warna dipertahankan 100% dari palet brand PRONUTS (`--cream`, `--card`, `--olive`, `--golden`, `--sage`, `--charcoal`, `--danger`) beserta mode `abu` wireframe. Peningkatan kualitas visual dicapai lewat **tipografi, proporsi, spasi, hirarki permukaan, tab garis bawah, ikonografi optik, dan pola drawer mengambang**.
4. **Honest Local-First Integrity**:
   - Karena kanal WhatsApp/Instagram belum tersambung langsung dan penyimpanan berada di `localStorage`, status *manual/lokal* ditampilkan secara ringkas lewat *affordance* (badge `Data Lokal`, label tombol `Catat Balasan` / `Unduh CSV`) tanpa membombardir setiap layar dengan paragraf peringatan berulang.
   - Seluruh angka (Rupiah, nomor telepon, kode pesanan `PNT-*`, kode tiket `TKT-*`, durasi SLA) wajib memakai angka *tabular* (`tabular-nums`) agar kolom lurus vertikal dan tidak bergeser saat data berubah.

---

# 2. What Changes from the Current Prototype (v0.1)

| Area | Current Prototype (v0.1) | PRONUTS CRM v1.0 Craft Edition |
|---|---|---|
| **Typography** | `system-ui` standar + ukuran label `9px–11px` yang terlalu kecil | **Plus Jakarta Sans** (UI/Heading/Body) + **Fira Code** (angka, kode, Rupiah, SLA) dengan skala minimum `12px` |
| **App Shell & Sidebar** | Sidebar statis `248px` dengan item aktif penuh warna | **Collapsible Sidebar** (`240px` $\leftrightarrow$ `64px`), quick search input (`/`), active item elevated card, badge hitungan live (`Kotak Masuk`, `Tiket`), dan floating tooltip saat collapsed |
| **Top Context Bar** | Hanya teks breadcrumb kecil + `page-head` terpisah | **Unified Header Bar**: Judul halaman + pill total data (gaya `Leads 248`), status chip `Data Lokal`, dan satu Primary CTA yang konsisten |
| **KPI Presentation** | 6 kartu terpisah berjejer rata (`.grid-kpi`) tanpa indikator arah | **Unified Horizontal KPI Strip**: 4 metrik utama menyatu dalam satu panel ber-divider vertikal `1px`, lengkap dengan **inline SVG sparkline** (`--golden` / `--olive`) |
| **Filter Navigation** | Deretan tombol pill bulat penuh (`.pills`) yang berat secara visual | **Horizontal Underline Filter Tabs** (gaya Conceptzilla) dengan garis bawah aktif `2px solid var(--olive)` + counter angka |
| **Table & Bulk Actions** | Baris padat (`padding: 11px 10px`), tanpa multi-select, aksi dropdown per baris | **Spacious SaaS Data Table** (tinggi baris `48–52px`, `1px` divider, checkbox multi-select) + **Floating Bottom Bulk-Action Bar** (`--charcoal` `#1e1e1e`) |
| **Detail Inspection** | Pindah halaman penuh (`/tiket/:id`, `/pelanggan/:id`) setiap klik baris | **Right Floating Slide-Over Drawer** (profil pelanggan & detail tiket/pesanan langsung di atas tabel), dengan deep-link rute penuh tetap dipertahankan |
| **Micro-Visualizations** | Teks angka polos untuk SLA dan loyalitas pelanggan | **10-Tick Vertical Bar Meter** (adaptasi kolom `SCORE` Conceptzilla) untuk sisa SLA tiket & skor retensi pelanggan |
| **Status Badges** | Pill warna-warni solid di semua status | **Restrained Outlined Pills** untuk status netral (`Diterima`, `Baru`, `Dibatalkan`); warna tint lembut hanya untuk status bermakna tinggi (`Selesai`, `Siap Diambil`, `Tinggi`) |
| **UX Copywriting** | Paragraf penjelas panjang di `.page-sub` dan `.notice.warn` tiap halaman | **Self-Evident Copy**: Sub-judul faktual 1 baris pendek, tanpa teks tutorial berulang |
| **Unfinished Actions** | Tombol `Pesanan Baru`, `Tiket Baru`, `Ekspor` berstatus `disabled` | Spesifikasi antarmuka siap pakai untuk drawer input manual (pesanan/tiket) & ekspor CSV seragam dengan modul Broadcast |

---

# 3. Data-to-Dashboard Architecture

Seluruh arsitektur data mempertahankan prinsip **single-door repository** (`src/data/repository.ts`) dan **pure domain logic** (`src/domain/*`) agar 110+ unit test Vitest tetap utuh dan migrasi ke backend (Supabase) tetap cukup mengganti satu file.

| Data Layer | Primary Source | Peran di UI | Aturan & Invarian |
|---|---|---|---|
| **Core State** | `localStorage` (`prontus.crm.state.v1`) via `useCrm()` | Pelanggan, Pesanan, Tiket, Percakapan, Feedback, Riwayat Gabung, Draf Broadcast, Staf | Auto-reset ke `seedState` bila `version` berubah; migrasi `ensureConversations()` menjaga data lama tetap utuh |
| **Customer & Dedupe** | `src/domain/customers.ts` | Deteksi duplikat (`kuat` via normalisasi nomor `+62`/`08`/`8`, `lemah` via nama mirip tanpa nomor), `applyMerge`, `revertMerge` | Pelanggan diserap tidak dihapus (`mergedInto`), seluruh mutasi harus bisa dibatalkan persis (*exact undo*) |
| **Ticketing & SLA** | `src/domain/tickets.ts` | Target tanggap per urgensi (`Tinggi` 120 mnt, `Sedang` 480 mnt, `Rendah` 1440 mnt), `isOverdue`, `deriveTimeline`, `sortTickets` | Tiket yang sudah direspons cepat tidak pernah ditandai overdue meski masih terbuka |
| **Omnichannel Inbox** | `src/domain/inbox.ts` | Filter 6 kanal, status `unread` / `isUnanswered`, `appendMessage`, `createTicketFromConversation` | Membuka halaman tidak auto-select percakapan pertama agar hitungan `unread` tidak turun sendiri |
| **Segments & CSV** | `src/domain/segments.ts` | 6 segmen dinamis, template `{nama}`/`{varian}`/`{pesanan}`, validasi placeholder tak dikenal, ekspor CSV `;` | Placeholder salah tulis dibiarkan terlihat + diperingatkan, bukan dihapus diam-diam |
| **Session & Theme** | `prontus.crm.session.v1` & `prontus.crm.theme` | Sesi staf aktif (`admin`/`layanan`) dan sinkronisasi tema `pronuts` / `abu` (`initTheme()` sebelum render React) | Tidak ada *flash of wrong theme*; tidak bisa menghapus diri sendiri atau admin terakhir |

---

# 4. Global Design System Foundations & Craft Floor

Seluruh token disusun mengikuti **Three-Layer Token Architecture** (*Primitive $\to$ Semantic $\to$ Component*) langsung di `src/index.css` menggunakan CSS Custom Properties murni (tanpa menambah build tooling).

## 4.1 Surface, Elevation & Depth
Mengadaptasi gaya flat-clean Conceptzilla yang memisahkan *rail* sidebar dari *workspace* utama melalui kontras permukaan lembut dan `1px` hairline border:

- **Sidebar & App Canvas**: `var(--cream)` (`#fbf8f0` di mode PRONUTS; `#f1f3f7` di mode Abu). Memberikan latar lembut untuk sidebar kiri dan area luar panel.
- **Primary Workspace & Card Surface**: `var(--card)` (`#fffdf8` di mode PRONUTS; `#ffffff` di mode Abu).
- **Hairline Border & Elevation**: Hindari drop shadow berat pada kartu statis. Gunakan bayangan hanya untuk elemen **mengambang** (active sidebar pill, floating drawer, floating bulk-action bar, tooltip):
  ```css
  /* Static Surface (KPI Strip, Panel, Table Container) */
  --surface-border: 1px solid var(--line);
  --shadow-none: none;

  /* Elevated Interactive Pill (Active Sidebar Item, Dropdown) */
  --shadow-sm: 0 1px 2px rgba(30, 30, 30, 0.05), 0 1px 1px rgba(30, 30, 30, 0.03);

  /* Floating Contextual Layer (Slide-Over Drawer, Bulk-Action Bar, Tooltip) */
  --shadow-float: 0 12px 32px -4px rgba(30, 30, 30, 0.12), 0 4px 10px -2px rgba(30, 30, 30, 0.06);
  ```

## 4.2 Standardized Radii & Spacing Scale (4px Base Grid)
Menggunakan skala spasi densitas dashboard (`4px` base increment):

| Token | Nilai | Penggunaan |
|---|---|---|
| `--space-1` | `4px` | Gap ikon-teks mikro, padding badge vertikal |
| `--space-2` | `8px` | Gap antar tombol/chip, jarak antar elemen toolbar |
| `--space-3` | `12px` | Padding internal input, gap item sidebar, padding sel vertikal |
| `--space-4` | `16px` | Padding sel tabel horizontal (`12px 16px`), gap antar seksi kecil |
| `--space-5` | `20px` | Padding standar panel & kartu (`20px`), margin bawah KPI strip |
| `--space-6` | `24px` | Padding horizontal workspace utama (`20px 28px 40px`), padding drawer |
| `--radius-sm` | `6px` | Checkbox, status pill monokrom, badge skor, micro-bar |
| `--radius-md` | `8px` | Input, tombol sekunder/primer, item navigasi, tab pill |
| `--radius-lg` | `12px` | Panel utama, KPI strip container, kartu login, gelembung chat |
| `--radius-float` | `14px` | Floating Customer Profile Drawer & Floating Bulk-Action Bar (`999px` untuk pill bar) |

> **Perubahan penting dari v0.1**: Tombol (`.btn`) dan dropdown (`.select-mini`) beralih dari `border-radius: 999px` ke `--radius-md` (`8px`) agar lebih tegas dan konsisten dengan pola SaaS modern Conceptzilla; `999px` dicadangkan khusus untuk avatar, dot indikator, dan floating bulk-action bar.

## 4.3 Typography & Tabular Formatting
Mengganti `system-ui` polos dengan pairing terverifikasi (*Friendly SaaS Geometric + Tabular Data Mono*):

- **Font Utama UI (Headings, Nav, Labels, Body)**: **Plus Jakarta Sans** (`400, 500, 600, 700`). Karakter geometris modern yang ramah dan cocok dengan identitas brand kuliner PRONUTS sekaligus setajam Inter pada tabel padat.
- **Font Data & Kode (`PNT-0148`, `TKT-0032`, `Rp`, Telepon, SLA)**: **Fira Code** (`400, 500, 600`) dengan `font-variant-numeric: tabular-nums`.
- **Loading Strategy**: Dimuat di `index.html` melalui Google Fonts dengan `display=swap` (mencegah FOIT) dan fallback sistem aman.

```css
--font-sans: "Plus Jakarta Sans", system-ui, -apple-system, "Segoe UI", sans-serif;
--font-mono: "Fira Code", ui-monospace, SFMono-Regular, Menlo, monospace;
```

### Skala Tipografi (Menghilangkan Teks Kerdil `< 11px`)

| Role | Size | Weight | Line Height | Tracking | Penggunaan |
|---|---|---|---|---|---|
| **Page Title** | `20px` | `700` | `1.25` | `-0.02em` | Judul halaman header (`Pesanan`, `Pelanggan`, dll.) — lebih proporsional dari `26px` v0.1 |
| **KPI Numeral** | `26px` | `700` | `1.1` | `-0.02em` | Angka utama pada KPI Strip (`--font-mono`, `tabular-nums`) |
| **Section / Panel Title** | `14px` | `600` | `1.35` | `-0.01em` | Header panel, judul drawer, sub-bagian |
| **Body / Table Cell** | `13px` | `400` / `500` | `1.5` | `0` | Sel tabel (nama pelanggan `500`, metadata `400`), pesan chat, deskripsi |
| **Label / Tab / Button** | `13px` | `500` / `600` | `1.3` | `0` | Tab filter garis bawah, tombol, label form |
| **Meta / Caption / Table TH** | `11px` | `600` | `1.3` | `+0.05em` | Header kolom tabel (`PELANGGAN`, `STATUS`), label grup sidebar (`UTAMA`, `PENJUALAN`) — **minimum absolut `11px`**, dilarang `9px–10px` |

## 4.4 Preserved PRONUTS Brand Color Palette (Strict Constraint)
**Aturan Mutlak**: Tidak ada penambahan warna hex baru (mis. oranye `#F97316` dari Dribbble atau biru enterprise). Seluruh peran visual Conceptzilla dipetakan langsung ke token warna PRONUTS yang sudah ada, dan otomatis beradaptasi pada mode `abu` wireframe.

### Layer 1 & 2: Primitive $\to$ Semantic Mapping (Mode `pronuts` & Mode `abu`)

| Peran Semantik | Token CSS Eksisting | Mode `pronuts` (Default) | Mode `abu` (Wireframe) | Pemetaan Peran dari Referensi Dribbble |
|---|---|---|---|---|
| **Canvas / Rail Background** | `--cream` | `#fbf8f0` | `#f1f3f7` | Latar belakang sidebar kiri & canvas luar (menggantikan `#F7F8FA`) |
| **Workspace / Card Surface** | `--card` | `#fffdf8` | `#ffffff` | Kanvas konten, active sidebar card, floating drawer (menggantikan `#FFFFFF`) |
| **Primary Brand Accent** | `--olive` | `#5a6c32` | `#475569` | Primary CTA, garis bawah tab aktif, checkbox tercentang, link utama (menggantikan Warm Orange) |
| **Primary Hover / Pressed** | `--olive-dark` | `#4a5a28` | `#334155` | Hover/active state tombol utama |
| **Deep Brand Ink** | `--olive-deep` | `#41431b` | `#0f172a` | Angka KPI, teks item navigasi aktif, judul kartu metrik |
| **Warm Secondary Accent** | `--golden` | `#b4732a` | `#64748b` | **Garis Sparkline KPI**, aksen indikator peringatan sedang, status *Siap Diambil* |
| **Warm Tint Surface / Border** | `--golden-pale` / `--golden-soft` | `#f3e9dc` / `#dcc7ac` | `#eef2f7` / `#cbd5e1` | Container tint peringatan, badge `warn`, notice non-destruktif |
| **Primary Soft Tint / Border** | `--sage` / `--sage-deep` | `#e8edda` / `#c9d3a8` | `#eef2f7` / `#dbe3ec` | Container ikon sehat, badge `ok`, gelembung pesan masuk, focus ring |
| **Subtle Highlight Surface** | `--tint-soft` / `--row-hover` | `#eef1e2` / `#fdfbf5` | `#f1f5f9` / `#f8fafc` | Hover baris tabel, badge `info`, kartu terpilih di merge studio |
| **Primary Body & Dark Float** | `--charcoal` | `#1e1e1e` | `#0f172a` | Teks utama, brand mark gelap, **Floating Bottom Bulk-Action Bar** (menggantikan `#18181B`) |
| **Secondary / Tertiary Ink** | `--muted` / `--muted-soft` | `#5c5c4c` / `#8c8c79` | `#475569` / `#94a3b8` | Metadata, email, tab non-aktif, header tabel uppercase |
| **Hairline / Strong Borders** | `--line` / `--line-strong` | `#e5dfd0` / `#d3cbb8` | `#e2e8f0` / `#cbd5e1` | Divider `1px` tabel & KPI strip, border input & badge monokrom |
| **Risk / Overdue / Danger** | `--danger` / `--danger-bg` | `#a33a24` / `#f6e1da` | `#475569` / `#eef2f7` | SLA lewat target, urgensi `Tinggi`, tren negatif, tombol hapus (border `#e3b3a4`) |
| **Warning Text Contrast** | `--warn-ink` | `#7a5300` | `#334155` | Teks kontras tinggi ($\ge$ 4.5:1) di atas `--golden-pale` |

### Layer 3: Component Token Mapping
```css
/* Component-level aliases (menggunakan semantic tokens di atas) */
--nav-bg: var(--cream);
--nav-item-active-bg: var(--card);
--nav-item-active-border: var(--line);
--tab-active-indicator: var(--olive);
--sparkline-stroke: var(--golden);
--bulkbar-bg: var(--charcoal);
--bulkbar-fg: var(--card);
--drawer-bg: var(--card);
--drawer-backdrop: rgba(30, 30, 30, 0.18);
```

## 4.5 Soft-Tinted Icon Containers
Hanya dipakai sebagai *visual anchor* pada header KPI atau *empty state* (tidak di dalam baris tabel):
- Ukuran `32px × 32px` (`radius: 8px`), latar tint + border hairline senada:
  - **Sehat / Selesai / Loyalitas**: `bg: var(--sage)`, `border: var(--sage-deep)`, `color: var(--olive)`.
  - **Perhatian / Siap Diambil / Menunggu**: `bg: var(--golden-pale)`, `border: var(--golden-soft)`, `color: var(--golden)`.
  - **Risiko / SLA Lewat / Urgensi Tinggi**: `bg: var(--danger-bg)`, `border: #e3b3a4`, `color: var(--danger)`.
  - **Netral**: `bg: var(--tint-soft)`, `border: var(--line)`, `color: var(--muted)`.

## 4.6 Unified Iconography System (Lucide React Guidelines)
Tetap menggunakan `lucide-react` yang sudah terpasang di `package.json`:
- **Aturan Ketebalan Garis (Mandatory)**: Standarisasi seluruh ikon ke `strokeWidth={1.5}` (menurunkan dari `1.8` / `2` di v0.1 agar terasa lebih presisi dan modern).
- **Matriks Ukuran Optik**:
  - Navigasi Sidebar: `16px`
  - Visual Anchor Header / KPI / Drawer: `18px`
  - Toolbar, Search, Inline Button: `14px–15px`
  - Micro Status / Chevron / Close: `12px–14px`
- **Aturan Restraint**: Dilarang memakai emoji sebagai ikon UI. Ikon dekoratif di samping teks wajib menyertakan `aria-hidden="true"`; tombol ikon-only (collapse sidebar, close drawer, menu `...`) wajib punya `aria-label` dan ukuran klik minimal `32×32px` (mobile `44×44px`).

## 4.7 Motion, Feedback & Accessibility
- **Micro-Transitions**: `150ms cubic-bezier(0.16, 1, 0.3, 1)` untuk hover tombol, tab underline, baris tabel, dan checkbox.
- **Sidebar Collapse**: `200ms ease-in-out` pada `width` dan opacity label.
- **Slide-Over Drawer**: Masuk `240ms cubic-bezier(0.16, 1, 0.3, 1)` dari kanan (`translateX(100%) -> 0`); keluar lebih cepat `160ms ease-in`. Backdrop `rgba(30, 30, 30, 0.18)` + `backdrop-filter: blur(2px)`.
- **Floating Bulk-Action Bar**: Muncul dari bawah (`translateY(16px) -> 0`, `opacity: 0 -> 1`, `180ms`).
- **Reduced Motion**: Wajib menyediakan `@media (prefers-reduced-motion: reduce)` yang mematikan transisi geser dan langsung memindahkan state akhir.
- **Keyboard & Focus**:
  - Focus ring wajib terlihat (`outline: 2px solid var(--olive); outline-offset: 2px`) pada seluruh tombol, tab, input, dan checkbox.
  - Pintasan keyboard ringan: `/` fokus ke input pencarian global/halaman; `Escape` menutup drawer atau membatalkan seleksi bulk.
- **Contrast Gate**: Seluruh pasangan teks utama memenuhi WCAG AA minimal `4.5:1` (mis. `--charcoal` `#1e1e1e` di atas `--card` `#fffdf8` > 15:1; `--olive` `#5a6c32` dengan teks `#ffffff` > 5.7:1; `--warn-ink` `#7a5300` di atas `--golden-pale` `#f3e9dc` > 5.5:1).

## 4.8 UX Copywriting & Self-Evident Affordance
Membersihkan *prose bloat* dari v0.1 agar layar operasional terasa cepat bagi staf yang membukanya setiap hari:
- **Zero Tutorial Prose**: Hapus paragraf penjelasan cara kerja di `.page-sub` (mis. *"Angka di bawah dihitung dari data yang tersimpan, bukan angka contoh..."*). Ganti dengan metadata faktual singkat (mis. `6 kanal aktif • 12 pelanggan`) atau kosongkan bila judul halaman sudah jelas.
- **Single-Line Local Notice**: Di `Kotak Masuk` dan `Broadcast`, ganti blok `.notice.warn` 4 baris menjadi badge/baris ringkas satu baris: `Mode catatan lokal — balasan & daftar penerima disiapkan untuk pengiriman manual.`
- **Data-Only KPI Notes**: Sub-label KPI maksimal 4 kata berupa angka/delta pembanding (mis. `↗ 2 dari kemarin`, `2 lewat SLA`), bukan pengulangan judul kartu.
- **Consistent Action Labels**: Gunakan label jujur yang mencerminkan perilaku nyata (`Catat Balasan`, `Unduh CSV`, `Simpan Draf`, `Ambil Tiket`, `Gabungkan`).

---

# 5. Global App Shell & Collapsible Navigation (Layer 0)

Mengadaptasi shell dua kolom Conceptzilla (sidebar lembut + kanvas utama bersih) sekaligus menambahkan kemampuan ciutkan (*collapsible*) agar tabel pesanan dan inbox punya ruang baca maksimal.

## 5.1 Collapsible Sidebar Navigation (Left Rail)

```
┌───────────────────────────┐    ┌──────┐
│ [P] PRONUTS          [«]  │    │ [P]  │
│     CRM Layanan           │    ├──────┤
├───────────────────────────┤    │ [🔍] │
│ [🔍 Cari cepat...     /]  │    ├──────┤
├───────────────────────────┤    │  📊  │ ──► [Tooltip: "Ringkasan"]
│ UTAMA                     │    │  📥  │ •
│ [ 📊 Ringkasan          ] │    ├──────┤
│   📥 Kotak Masuk      [3] │    │  🛍️  │
│                           │    │  👥  │
│ PENJUALAN                 │    ├──────┤
│   🛍️ Pesanan              │    │  💬  │ •
│   👥 Pelanggan            │    │  📢  │
│                           │    ├──────┤
│ LAYANAN                   │    │  ⚙️  │
│   💬 Tiket Keluhan    [2] │    ├──────┤
│   📢 Broadcast            │    │ [◐]  │
│                           │    │ [TL] │
│ SISTEM                    │    │ [»]  │
│   ⚙️ Pengaturan           │    └──────┘
├───────────────────────────┤    (Collapsed: 64px)
│ Tema  (●) (○)             │
│ [TL] Tim Layanan    [↪]   │
└───────────────────────────┘
     (Expanded: 240px)
```

### A. Dua Mode Sidebar
1. **Mode Lebar (`240px`)**:
   - Latar `var(--cream)` dengan border kanan `1px solid var(--line)`.
   - **Brand Header**: Monogram kotak gelap (`--charcoal` dengan ikon `--card`, adaptasi monogram `C` Conceptzilla), nama `PRONUTS`, sub-label `CRM Layanan`, dan tombol collapse (`PanelLeftClose`).
   - **Quick Jump Search**: Input ringkas dengan hint tombol `/` yang melompat cepat ke pelanggan, kode pesanan `PNT-*`, atau kode tiket `TKT-*`.
   - **Active Item Style (Conceptzilla Adaptation)**: Item aktif berbentuk kartu terangkat `background: var(--card); border: 1px solid var(--line); box-shadow: var(--shadow-sm); color: var(--olive-deep); font-weight: 600` (bukan blok hijau penuh seperti v0.1).
   - **Live Count Badges**: `Kotak Masuk` menampilkan angka pesan `unread`; `Tiket Keluhan` menampilkan angka tiket terbuka (`open`).
   - **Footer**: `ThemeSwitch` ringkas (`Warna PRONUTS` / `Abu wireframe`) + avatar inisial staf (dengan dot status online `--olive`), nama, email, dan tombol keluar (`LogOut`).
2. **Mode Minimized (`64px`)**:
   - Menghemat **176px** lebar horizontal untuk tabel dan split-view inbox.
   - Status collapse disimpan di `localStorage` (`prontus.crm.sidebar`).
   - Menu hanya menampilkan ikon `16px` di tengah; bila ada item unread/open, tampilkan dot kecil `6px` (`--olive` / `--danger`).
   - Hover/focus menampilkan **Floating Tooltip** gelap (`--charcoal`, teks `--card`, `12px`, `rounded-md`, `shadow-float`).
   - Pada viewport `< 1024px`, sidebar berubah menjadi *overlay drawer* yang dibuka lewat tombol menu di header.

### B. Pemetaan Ikon Navigasi (`lucide-react`, `strokeWidth={1.5}`)

| Menu Route | Icon Name | Badge Dinamis |
|---|---|---|
| **Ringkasan** (`/`) | `LayoutDashboard` | — |
| **Kotak Masuk** (`/kotak-masuk`) | `Inbox` | Jumlah `unread` (sembunyi jika `0`) |
| **Pesanan** (`/pesanan`) | `ShoppingBag` | — |
| **Pelanggan** (`/pelanggan`) | `Users` | Dot `--golden` jika ada duplikat |
| **Tiket Keluhan** (`/tiket`) | `MessageSquareWarning` | Jumlah tiket terbuka (merah jika ada overdue) |
| **Broadcast** (`/broadcast`) | `Megaphone` | — |
| **Pengaturan** (`/pengaturan`) | `Settings` | — |

## 5.2 Unified Top Header Bar
Menempel (*sticky*) di bagian atas area `.main` (`height: 56px`, `background: var(--card)`, `border-bottom: 1px solid var(--line)`):
- **Kiri**: Judul halaman (`20px`, `font-weight: 700`) berdampingan dengan **Muted Total Count** (`Fira Code`, warna `--muted-soft`, mis. `Pesanan 12`, `Pelanggan 12`, `Tiket 6`) — meniru pola `Leads 248` pada referensi Conceptzilla.
- **Kanan**: Chip status `Data Lokal` (subtle outlined pill), ikon pintasan cepat (`Bell` indikator tiket overdue/pesan belum dibaca), dan **maksimal 1 Primary CTA** sesuai halaman (`+ Pesanan Baru`, `+ Tiket Baru`, `Unduh CSV`).

---

# 6. Page 1: Ringkasan Operasional (`/`)

Halaman pembuka dirancang agar staf PRONUTS langsung mengetahui kondisi harian dalam 5 detik: berapa pesanan masuk, apakah ada tiket lewat SLA, dan apakah ada pelanggan ganda yang perlu dibersihkan.

## 6.1 Layer 1: Unified Operational KPI Strip
Menggantikan 6 kotak terpisah (`.grid-kpi`) dengan **Unified 4-Cell Horizontal KPI Strip** ala Conceptzilla (plus 2 metrik sekunder di baris ringkas atau 4 sel utama yang paling menentukan aksi):

- **Struktur Kontainer**: Satu panel `var(--card)`, `border: 1px solid var(--line)`, `rounded-lg` (`12px`), terbagi 4 kolom sejajar dengan `1px solid var(--line)` vertical dividers (pada tablet 2×2, mobile 1 kolom):
  1. **Pesanan Hari Ini**: Angka `Fira Code 26px`, sub-info `{activeBatches} batch diproses`, **SVG Sparkline 7 hari** (`stroke: var(--golden)`, `1.5px`, tanpa sumbu/grid).
  2. **Siap Diambil**: Angka besar + delta status (`perlu dikabari`), sparkline tren harian.
  3. **Tiket Terbuka**: Angka besar + indikator merah `--danger` bila ada tiket lewat SLA (`{overdue} lewat SLA`) + rata-rata respon (`{avg} mnt`).
  4. **Retensi & CSAT**: Skor CSAT (`4.6 / 5`) berdampingan dengan rasio pelanggan berulang (`{repeat}/{total}`).

> **Aturan Sparkline (Zero Dependency)**: Dibuat dengan satu komponen ringan `<Sparkline data={number[]} />` berbasis `<svg><polyline /></svg>` (~20 baris kode), `strokeWidth={1.5}`, `stroke="var(--golden)"` (atau `var(--danger)` untuk tren negatif), tanpa library eksternal.

## 6.2 Layer 2: Action & Attention Split (50% / 50%)
Dua panel sejajar langsung di bawah KPI Strip:
1. **Perlu Tindakan Sekarang (Priority Queue)**:
   - Menggabungkan tiket belum direspons / lewat SLA dan alert kelompok pelanggan ganda (`findDuplicateGroups`).
   - Tiap baris menampilkan ikon status (`14px`), ringkasan singkat, usia/jumlah grup, dan tombol pintas `Tangani →` / `Gabungkan →`.
2. **Aktivitas Terbaru**:
   - Feed kronologis 6 kejadian terakhir (pesanan baru & tiket masuk) dengan timestamp monospaced rata kanan dan link langsung ke detail/drawer.

## 6.3 Layer 3: Channel & 7-Day Volume Strip (58% / 42%)
- **Kiri — Tren Pesanan 7 Hari**: Grafik batang vertikal tipis yang bersih (bar `--olive`, hari ini `--olive-deep`, tooltip hover sederhana dengan nilai `tabular-nums`, tanpa border kotak berat).
- **Kanan — Asal Kanal Pelanggan**: Daftar horizontal 6 kanal (*Instagram, WhatsApp, Google Form, Booth, Konsinyasi, Marketplace*) dengan proporsi bar `--sage-deep` / `--olive` dan jumlah rata kanan.

---

# 7. Page 2: Kotak Masuk (`/kotak-masuk`)

Unified Omnichannel Inbox 2-kolom dengan panel konteks pelanggan ringkas agar staf bisa membalas dan membuat tiket tanpa berpindah layar.

## 7.1 Filter & Channel Strip
- **Header**: `Kotak Masuk {total}` + pill status `Mode catatan lokal` (1 baris tenang).
- **Underline Tabs**: `Semua`, `Belum Dibalas`, lalu filter dropdown/chip kanal (`Instagram`, `WhatsApp`, `Google Form`, `Booth`, `Konsinyasi`, `Marketplace`).

## 7.2 Split-Pane Workspace (`340px` / `1fr`)
- **Panel Kiri (Daftar Percakapan)**:
  - Input pencarian nama pelanggan atau isi pesan di bagian atas.
  - Item percakapan ber-divider `1px solid var(--line)`; item `unread` ditandai dot `7px` `var(--olive)` + nama `font-weight: 600`; item aktif memakai `background: var(--tint-soft)` dengan strip border kiri `2px solid var(--olive)`.
  - Tidak memilih percakapan pertama secara otomatis (menjaga akurasi counter `unread`).
- **Panel Kanan (Ruang Percakapan + Mini Context Header)**:
  - **Header Percakapan**: Avatar inisial, nama pelanggan (link ke profil), badge kanal monokrom, ringkasan 1 baris (`{orders} pesanan • {tickets} tiket`), tombol `Tandai Belum Dibaca`, dan tombol aksi `Jadikan Tiket` (atau link langsung ke kode tiket `TKT-XXXX` bila sudah tertaut).
  - **Gelembung Pesan**: Pesan masuk `var(--sage)` dengan teks `var(--charcoal)`; pesan keluar `var(--olive)` dengan teks `#ffffff`; timestamp `11px` `Fira Code`.
  - **Inline Reply Composer**: Textarea rapi dengan tombol kirim `Catat Balasan` (`var(--olive)`) di pojok kanan bawah (adaptasi composer catatan pada floating drawer Conceptzilla).

---

# 8. Page 3: Pesanan (`/pesanan`) — Core SaaS Table Pattern

Halaman ini adalah adaptasi paling langsung dari tampilan **Leads CRM Conceptzilla**, disesuaikan dengan alur pesanan donat PRONUTS.

## 8.1 Unified Status KPI Strip
4 sel metrik horizontal di atas tabel:
1. `Total Pesanan` (semua non-batal + sparkline 7 hari)
2. `Diproses` (jumlah & batch aktif, mis. `Batch B08`)
3. `Siap Diambil` (highlight aksen `--golden` bila $> 0$)
4. `Menunggu Verifikasi` (pembayaran perlu dicek)

## 8.2 Underline Filter Tabs & Table Toolbar
- **Horizontal Underline Tabs**:
  `Semua (12)` | `Diterima` | `Diproses` | `Siap Diambil` | `Selesai` | `Dibatalkan`
  - Tab aktif: teks `var(--olive-deep)` (`font-weight: 600`) + garis bawah `2px solid var(--olive)`.
- **Toolbar Baris Tunggal**:
  - **Kiri**: Input pencarian (`Cari kode PNT atau pelanggan...`) + dropdown filter Kanal & Batch (`SlidersHorizontal`).
  - **Kanan**: Tombol `Ekspor CSV` (ikon `Download`) dan Primary CTA `+ Pesanan Baru` (ikon `Plus`, membuka Slide-Over Form Drawer untuk input pesanan manual).

## 8.3 Spacious Data Table & Restrained Status Pills
- **Row Anatomy**: Tinggi baris `50px`, tanpa *zebra striping*, divider `1px solid var(--line)`, hover `var(--row-hover)`.
- **Kolom**:

| Kolom | Perataan | Formatting |
|---|---|---|
| **Checkbox** | Tengah | `16×16px`, `radius: 4px`, checked fill `var(--olive)` |
| **KODE** | Kiri | `Fira Code 12px font-medium` (mis. `PNT-0148`) |
| **PELANGGAN** | Kiri | Nama (`13px font-medium var(--charcoal)`) + batch kecil di bawahnya |
| **ITEM** | Kiri | Ringkasan varian & qty (mis. `3 item • Donat Cokelat +1`) |
| **KANAL** | Kiri | Teks sekunder bersih (`12px var(--muted)`) |
| **TOTAL** | Kanan | `Fira Code 13px tabular-nums font-medium` (`Rp 45.000`) |
| **PEMBAYARAN** | Kiri | Monochromatic outlined pill (`Lunas` subtle sage, `Menunggu Verifikasi` golden tint, `Belum Bayar` outlined neutral) |
| **STATUS** | Kiri | Pill status + ubah cepat atau via drawer (`Diterima`, `Diproses`, `Siap Diambil`, `Selesai`, `Dibatalkan`) |
| **WAKTU** | Kanan | `Fira Code 12px var(--muted-soft)` |
| **Aksi** | Tengah | Tombol `...` (`MoreHorizontal`) membuka detail/ubah status |

## 8.4 Floating Bottom Bulk-Action Bar (Conceptzilla Pattern)
Muncul di tengah bawah viewport saat $\ge 1$ baris pesanan dicentang:
- **Permukaan**: `background: var(--charcoal)` (`#1e1e1e`), teks `var(--card)` (`#fffdf8`), `border-radius: 999px`, `box-shadow: var(--shadow-float)`, `padding: 8px 10px 8px 18px`.
- **Isi**: `Dipilih: 3` | pemisah tipis | `Tandai Diproses` | `Siap Diambil` | `Selesai` | tombol putih kontras `Batal` (menghapus seleksi).

## 8.5 Slide-Over Order Detail & Create Drawer
- Klik baris pesanan membuka drawer kanan (`480px`): detail item lengkap, total harga, status pembayaran, selector ubah status pesanan, link ke profil pelanggan, dan tombol buat tiket bila ada kendala.
- Klik `+ Pesanan Baru` membuka drawer kanan dengan form minimal: pilih pelanggan (atau tambah cepat), kanal, batch, daftar item + qty, status pembayaran.

---

# 9. Page 4: Tiket Keluhan & Detail (`/tiket`, `/tiket/:id`)

Antrean layanan berbasis SLA dengan *visual priority meter* agar staf langsung melihat tiket mana yang paling kritis.

## 9.1 SLA Health KPI Strip
4 sel horizontal: `Tiket Terbuka`, `Belum Direspons`, `Lewat Target SLA` (teks `--danger` bila $> 0$), dan `Rata-rata Respon Pertama` (`Fira Code`).

## 9.2 Filter Tabs & Priority Data Table
- **Underline Tabs**: `Semua` | `Baru` | `Ditangani` | `Menunggu Pelanggan` | `Selesai`
- **Toolbar**: Pencarian (kode, ringkasan, pelanggan) + filter Urgensi (`Tinggi`, `Sedang`, `Rendah`) + tombol `Ekspor CSV` & `+ Tiket Baru`.
- **10-Tick SLA Meter (Adaptasi Kolom `SCORE` Conceptzilla)**:
  Menggantikan teks sisa waktu yang sulit dipindai menjadi meter visual 10 batang vertikal (`3px × 12px`, gap `2px`) + label durasi `Fira Code` dalam kotak kecil:
  - Sisa SLA $> 50\%$ $\to$ batang terisi `var(--olive)`
  - Sisa SLA $1\%–50\%$ $\to$ batang terisi `var(--golden)`
  - Lewat SLA ($\le 0$) $\to$ batang penuh `var(--danger)` + tag `Lewat SLA`

## 9.3 Floating Ticket Quick-Drawer & Full Detail (`/tiket/:id`)
- Klik baris tiket membuka **Slide-Over Detail Drawer (`520px`)** tanpa kehilangan posisi scroll antrean; tombol `Buka Halaman Penuh ↗` tetap mengarah ke `/tiket/:id`.
- **Anatomi Drawer (Mengadaptasi Conceptzilla Customer Profile Card)**:
  1. **Header**: Kode `TKT-0032`, badge Status & Urgensi, kategori, tombol close (`X`).
  2. **Primary Actions Bar**: Jika `Baru`, tombol utama `Ambil Tiket` (`var(--olive)`) + tombol sekunder `Tandai Selesai`.
  3. **Sub-Tabs**: `Riwayat` (timeline kejadian vertikal) | `Catatan Internal` (daftar catatan + **inline note composer** di bagian bawah dengan tombol kirim `var(--olive)`) | `Konteks Pelanggan` (ringkasan total belanja, pesanan terkait, tiket lain).

---

# 10. Page 5: Pelanggan, Profil & Penggabungan (`/pelanggan`, `/pelanggan/:id`, `/pelanggan/gabung`)

Pusat data pelanggan dengan deteksi duplikat cerdas dan kartu profil mengambang ala Conceptzilla.

## 10.1 KPI Strip & Compact Duplicate Banner
- **KPI Strip**: `Pelanggan Tercatat`, `Kemungkinan Ganda` (aksen `--golden` bila $> 0$), `Pelanggan Berulang`, `Porsi Berulang (%)`.
- **Duplicate Alert Strip**: Jika `findDuplicateGroups()` menemukan kelompok ganda, tampilkan kartu ringkas yang bisa dilipat/dibuka (*progressive disclosure*), membedakan keyakinan `Kuat (nomor sama)` vs `Lemah (nama mirip, tanpa nomor)`, dengan tombol langsung `Tinjau & Gabungkan →`.

## 10.2 Customer Directory Table + Loyalty Micro-Bar
- **Underline Tabs**: `Semua` | `Berulang` | `Baru` | `Belum Pesan` | `Kemungkinan Ganda`
- **Kolom**: `PELANGGAN` (avatar inisial + nama + tag ganda bila ada) | `NOMOR TELEPON` (`Fira Code`) | `KANAL AWAL` | `VARIAN FAVORIT` | `PESANAN` | `TOTAL BELANJA` (`Fira Code`) | **RETENSI / SKOR** (10-tick bar berdasarkan frekuensi pesanan & rating feedback) | `TERDAFTAR`.

## 10.3 Floating Customer Profile Panel (Conceptzilla Signature Pattern)
Saat baris pelanggan diklik, **Floating Profile Card (`460px`, `rounded-float`, `shadow-float`)** muncul di sisi kanan kanvas tabel:
- **Profile Header**: Avatar inisial (`44px`), nama pelanggan, badge `Berulang` / `Tanpa Nomor`, nomor telepon (dengan tombol `Copy`), kanal awal, varian favorit.
- **Action Row**: Tombol primer `Buka Profil Penuh` (rute `/pelanggan/:id`) dan tombol sekunder `Gabungkan` (muncul jika termasuk grup duplikat) atau `Batalkan Gabung` (jika baru saja digabung).
- **Mini Stats**: 3 angka sejajar (`Total Belanja`, `Pesanan`, `Rating CSAT`).
- **Sub-Tabs**: `Pesanan` | `Tiket` | `Feedback` — menampilkan riwayat ringkas tanpa meninggalkan tabel pelanggan.

## 10.4 Merge Studio (`/pelanggan/gabung`)
Mempertahankan halaman khusus split-view `60% / 40%`:
- **Kiri**: Pilihan kartu induk (*survivor*) dengan rekomendasi otomatis (`defaultSurvivor`), plus pemilihan nama & nomor telepon final.
- **Kanan (Live Preview Sticky)**: Ringkasan data yang akan berpindah (`+X pesanan`, `+Y tiket`, `+Z feedback`), jaminan non-destruktif (*bisa dibatalkan*), dan tombol konfirmasi `Gabungkan Pelanggan`.

---

# 11. Page 6: Broadcast & Segmentasi (`/broadcast`)

Studio penyusunan pesan segmen berformat **Split-View (`58% / 42%`)** yang jujur terhadap status *manual export*.

- **Header**: `Broadcast` + chip 1 baris `Ekspor CSV & salin nomor untuk pengiriman manual`.
- **Panel Kiri (Segmen & Editor)**:
  - **6 Segment Underline/Pill Selector**: `Semua`, `Berulang`, `Baru`, `Belum Pesan`, `Tidak Aktif 30 Hari`, `Pernah Komplain` — masing-masing menampilkan counter dinamis dan 1 baris aturan segmen.
  - **Template Picker**: 4 chip template siap pakai (`Info batch baru`, `Ajakan pesan ulang`, `Terima kasih`, `Tindak lanjut keluhan`).
  - **Message Editor**: Textarea dengan chip sisip placeholder `{nama}`, `{varian}`, `{pesanan}` dan peringatan inline tepat di bawah textarea jika `unknownPlaceholders()` mendeteksi kesalahan ketik.
- **Panel Kanan (Pratinjau & Aksi)**:
  - **Live Preview Card**: Menampilkan hasil `renderMessage()` memakai pelanggan contoh nyata dari segmen terpilih dalam format gelembung pesan yang bersih.
  - **Readiness Summary**: `{withPhone} siap kirim` vs `{withoutPhone} dilewati (tanpa nomor)`.
  - **Action Stack**: Primary CTA `Unduh CSV Siap Kirim` (`Download`), Secondary `Salin Semua Nomor` (`Copy` dengan feedback `Tersalin`), dan `Simpan Draf` (`Save`).
  - **Riwayat Draf** di bawah split-view sebagai tabel ringkas.

---

# 12. Page 7: Pengaturan & Login (`/pengaturan`, `Login`)

## 12.1 Pengaturan (`/pengaturan`) — 2-Column Structured Hub
- **Kolom Kiri (60% — Data & Cadangan)**:
  - **Ringkasan Data Tersimpan**: Grid angka ringkas (`Pelanggan`, `Tergabung`, `Pesanan`, `Tiket`, `Feedback`, `Draf`).
  - **Cadangan JSON**: Tombol `Unduh Cadangan` (`Download`) + **Tactile Dropzone / File Picker** untuk pulihkan JSON dengan umpan balik validasi inline dari `validateBackup()` (berkas rusak ditolak tanpa merusak data).
  - **Kembalikan Data Contoh**: Tombol dengan konfirmasi inline dua langkah (bukan `window.confirm`).
- **Kolom Kanan (40% — Tampilan & Tim Staf)**:
  - **Mode Tema**: Dua kartu pilihan visual (`Warna PRONUTS` dengan swatch `#5a6c32`/`#fbf8f0` dan `Abu wireframe` dengan swatch `#475569`/`#f1f3f7`), tersinkron langsung dengan sidebar via `themeStore`.
  - **Akun Staf**: Daftar staf dengan role badge (`admin` / `layanan`), form tambah staf inline dengan validasi `validateStaffInput()`, dan tombol hapus yang diproteksi `canRemoveStaff()`.

## 12.2 Login (`Login.tsx`)
- Kartu terpusat (`max-width: 380px`, `background: var(--card)`, `border: 1px solid var(--line)`, `rounded-lg`, `shadow-sm`) di atas canvas `var(--cream)`.
- Monogram brand `PRONUTS`, input email & password berlabel jelas + toggle tampilkan/sembunyikan kata sandi, `autocomplete` aktif, pesan error tepat di bawah form, dan 1 baris catatan mode demo (`pronuts123`).

---

# 13. Acceptance Criteria & Quality Gates

| Kriteria | Standar Kelulusan v1.0 |
|---|---|
| **Strict Color Preservation** | 100% warna memakai token CSS eksisting (`pronuts` & `abu` di `src/index.css`); nol hex asing (oranye/biru baru) masuk ke komponen. |
| **Dual-Theme Parity** | Seluruh komponen baru (KPI strip, sparkline, underline tabs, floating drawer, bulk-action bar, 10-tick meter) tampil harmonis dan terbaca di kedua mode (`Warna PRONUTS` dan `Abu wireframe`). |
| **Typography & Tabular Discipline** | `Plus Jakarta Sans` untuk UI dan `Fira Code` (`tabular-nums`) untuk seluruh angka/kode/Rupiah/telepon; tidak ada ukuran teks `< 11px`. |
| **Collapsible Shell** | Sidebar beralih mulus `240px` $\leftrightarrow$ `64px` (tersimpan di `localStorage`), ikon terpusat, floating tooltip aktif saat collapsed, dan responsive drawer di `< 1024px`. |
| **Craft Iconography** | Seluruh ikon memakai `lucide-react` dengan `strokeWidth={1.5}`; nol emoji sebagai ikon; semua tombol ikon-only memiliki `aria-label`. |
| **Floating Drawer & Bulk Bar** | Pelanggan, Pesanan, dan Tiket mendukung inspeksi cepat via right slide-over drawer (`Escape` untuk tutup) tanpa memutus rute deep-link (`/pelanggan/:id`, `/tiket/:id`). |
| **Accessibility (WCAG AA)** | Kontras teks minimal `4.5:1`, focus ring terlihat jelas, dukungan navigasi keyboard (`Tab`, `/`, `Escape`), dan menghormati `prefers-reduced-motion`. |
| **Zero Bloat (Ponytail)** | Tidak menambah dependency runtime baru (sparkline & micro-bar memakai SVG/CSS murni); seluruh logika `src/domain/*`, `src/data/repository.ts`, dan 110+ test Vitest tetap hijau. |
| **UX Copywriting Discipline** | Tidak ada paragraf tutorial berulang di header halaman; status lokal/manual dinyatakan ringkas dan jujur. |

---
*Document Version: v1.0 (Craft & Operations Edition) \| PRONUTS CRM Design Specification.*
