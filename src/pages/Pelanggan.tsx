import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Search,
  Undo2,
  Users,
} from "lucide-react";
import { useCrm } from "../data/useCrm";
import { computeMetrics, repo } from "../data/repository";
import {
  activeCustomers,
  customerStats,
  defaultSurvivor,
  findDuplicateGroups,
} from "../domain/customers";
import { Badge, OrderStatusBadge, TicketStatusBadge } from "../components/Badges";
import { TickMeter } from "../components/TickMeter";
import { Drawer } from "../components/Drawer";
import { dateTime, rupiah, shortDate } from "../lib/format";

type CustomerTab = "semua" | "berulang" | "baru" | "belum-pesan" | "ganda";

function loyaltyMeter(orders: number, rating: number) {
  const score = Math.min(10, Math.round(orders * 3 + (rating > 0 ? rating * 0.8 : 0)));
  const tone: "ok" | "warn" | "danger" = score >= 7 ? "ok" : score >= 4 ? "warn" : "danger";
  return { filled: score, tone, label: `${score}/10` };
}

export function Pelanggan() {
  const { state, refresh } = useCrm();
  const navigate = useNavigate();
  const [tab, setTab] = useState<CustomerTab>("semua");
  const [query, setQuery] = useState("");
  const [dupOpen, setDupOpen] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [drawerTab, setDrawerTab] = useState<"pesanan" | "tiket" | "feedback">("pesanan");
  const [copiedPhone, setCopiedPhone] = useState(false);

  const groups = useMemo(() => findDuplicateGroups(state.customers), [state.customers]);
  const active = useMemo(() => activeCustomers(state.customers), [state.customers]);
  const metrics = useMemo(() => computeMetrics(state), [state]);

  const stats = useMemo(() => {
    const map = new Map<string, ReturnType<typeof customerStats>>();
    for (const c of active) map.set(c.id, customerStats(state, c.id));
    return map;
  }, [state, active]);

  const duplicateIds = useMemo(
    () => new Set(groups.flatMap((g) => g.ids)),
    [groups],
  );

  const tabCounts = useMemo(() => {
    let berulang = 0;
    let baru = 0;
    let belum = 0;
    for (const c of active) {
      const n = stats.get(c.id)?.orders.filter((o) => o.status !== "Dibatalkan").length ?? 0;
      if (n >= 2) berulang += 1;
      else if (n === 1) baru += 1;
      else belum += 1;
    }
    return {
      semua: active.length,
      berulang,
      baru,
      "belum-pesan": belum,
      ganda: duplicateIds.size,
    };
  }, [active, stats, duplicateIds]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return active
      .filter((c) => {
        const n = stats.get(c.id)?.orders.filter((o) => o.status !== "Dibatalkan").length ?? 0;
        if (tab === "berulang") return n >= 2;
        if (tab === "baru") return n === 1;
        if (tab === "belum-pesan") return n === 0;
        if (tab === "ganda") return duplicateIds.has(c.id);
        return true;
      })
      .filter(
        (c) =>
          !q ||
          c.name.toLowerCase().includes(q) ||
          c.phone.replace(/\D/g, "").includes(q.replace(/\D/g, "") || "-"),
      )
      .sort(
        (a, b) =>
          (stats.get(b.id)?.totalSpend ?? 0) - (stats.get(a.id)?.totalSpend ?? 0),
      );
  }, [active, tab, query, stats, duplicateIds]);

  const selected = useMemo(
    () => active.find((c) => c.id === selectedId) ?? null,
    [active, selectedId],
  );
  const selectedStats = selected ? stats.get(selected.id) ?? null : null;
  const selectedGroup = selected
    ? groups.find((g) => g.ids.includes(selected.id)) ?? null
    : null;

  const merges = state.merges ?? [];
  const nameOf = (id: string) =>
    state.customers.find((c) => c.id === id)?.name ?? "Pelanggan dihapus";

  const startMerge = (ids: string[]) => {
    navigate(`/pelanggan/gabung?ids=${ids.join(",")}`);
  };

  const undo = (mergeId: string) => {
    repo.undoMerge(mergeId);
    refresh();
  };

  const copyPhone = async (phone: string) => {
    try {
      await navigator.clipboard.writeText(phone);
      setCopiedPhone(true);
      setTimeout(() => setCopiedPhone(false), 1800);
    } catch {
      setCopiedPhone(false);
    }
  };

  const duplicateRecordCount = groups.reduce((n, g) => n + g.ids.length, 0);
  const repeatPct =
    metrics.totalCustomers > 0
      ? Math.round((metrics.repeatCustomers / metrics.totalCustomers) * 100)
      : 0;

  return (
    <>
      <div className="page-head">
        <div>
          <div className="page-title-row">
            <h1 className="page-title">Pelanggan</h1>
            <span className="page-count">{active.length}</span>
          </div>
          <p className="page-sub">
            {groups.length > 0
              ? `${groups.length} kelompok kemungkinan ganda terdeteksi`
              : "Semua data pelanggan bersih tanpa duplikat"}
          </p>
        </div>
      </div>

      {/* Unified KPI Strip */}
      <section className="kpi-strip" aria-label="Ringkasan pelanggan">
        <div className="kpi-cell">
          <div>
            <div className="kpi-label">Pelanggan Tercatat</div>
            <div className="kpi-value">{active.length}</div>
            <div className="kpi-note">aktif lintas 6 kanal</div>
          </div>
        </div>
        <div className="kpi-cell">
          <div>
            <div className="kpi-label">Kemungkinan Ganda</div>
            <div className={`kpi-value${duplicateRecordCount > 0 ? " warn" : ""}`}>
              {duplicateRecordCount}
            </div>
            <div className="kpi-note">{groups.length} kelompok</div>
          </div>
        </div>
        <div className="kpi-cell">
          <div>
            <div className="kpi-label">Pelanggan Berulang</div>
            <div className="kpi-value">{metrics.repeatCustomers}</div>
            <div className="kpi-note">2 pesanan atau lebih</div>
          </div>
        </div>
        <div className="kpi-cell">
          <div>
            <div className="kpi-label">Porsi Berulang</div>
            <div className="kpi-value">{repeatPct}%</div>
            <div className="kpi-note">retensi keseluruhan</div>
          </div>
        </div>
      </section>

      {/* Compact Collapsible Duplicate Alert Strip */}
      {groups.length > 0 ? (
        <section className="panel" style={{ marginBottom: 16 }}>
          <div
            className="panel-head"
            style={{ marginBottom: dupOpen ? 12 : 0 }}
          >
            <h2 className="panel-title">
              Kemungkinan Pelanggan Ganda{" "}
              <Badge kind="warn">{groups.length} kelompok</Badge>
            </h2>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setDupOpen((v) => !v)}
              aria-expanded={dupOpen}
            >
              {dupOpen ? (
                <>
                  Sembunyikan <ChevronUp size={14} strokeWidth={1.5} />
                </>
              ) : (
                <>
                  Tinjau <ChevronDown size={14} strokeWidth={1.5} />
                </>
              )}
            </button>
          </div>

          {dupOpen ? (
            <div className="card-grid">
              {groups.map((group) => {
                const members = group.ids
                  .map((id) => state.customers.find((c) => c.id === id))
                  .filter((c): c is NonNullable<typeof c> => Boolean(c));
                const orderCount = members.reduce(
                  (n, m) => n + (stats.get(m.id)?.orders.length ?? 0),
                  0,
                );
                const suggestedId = defaultSurvivor(
                  group.ids,
                  state.customers,
                  state.orders,
                );
                const suggestedName =
                  state.customers.find((c) => c.id === suggestedId)?.name ?? "pelanggan";

                return (
                  <div className="dup-card" key={group.ids.join("-")}>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 8,
                      }}
                    >
                      <span className="dup-title">
                        {suggestedName} ({members.length} baris)
                      </span>
                      <Badge kind={group.confidence === "kuat" ? "ok" : "warn"}>
                        {group.confidence === "kuat" ? "Nomor sama" : "Perlu cek"}
                      </Badge>
                    </div>
                    <div className="dup-names">
                      {members.map((m) => (
                        <span className="dup-chip" key={m.id}>
                          {m.name}
                          {m.phone ? ` • ${m.phone}` : " • tanpa nomor"}
                        </span>
                      ))}
                    </div>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 8,
                        marginTop: 2,
                      }}
                    >
                      <span className="inline-note">{orderCount} pesanan disatukan</span>
                      <button
                        className="btn btn-primary btn-sm"
                        type="button"
                        onClick={() => startMerge(group.ids)}
                      >
                        Gabungkan <ArrowRight size={13} strokeWidth={1.5} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : null}
        </section>
      ) : null}

      {/* Horizontal Underline Tabs */}
      <div className="tabs" role="tablist" aria-label="Segmen pelanggan">
        {(
          [
            ["semua", "Semua"],
            ["berulang", "Berulang"],
            ["baru", "Baru"],
            ["belum-pesan", "Belum Pesan"],
            ["ganda", "Kemungkinan Ganda"],
          ] as [CustomerTab, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            className={`tab${tab === id ? " active" : ""}`}
            onClick={() => setTab(id)}
          >
            {label} <span className="tab-count">{tabCounts[id]}</span>
          </button>
        ))}
      </div>

      <div className="toolbar">
        <div className="toolbar-left">
          <div className="search-wrap">
            <Search size={14} strokeWidth={1.5} className="search-icon" aria-hidden="true" />
            <input
              type="search"
              placeholder="Cari nama atau nomor telepon..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Cari pelanggan"
            />
          </div>
        </div>
        <span className="inline-note mono">{rows.length} tampil</span>
      </div>

      {rows.length === 0 ? (
        <div className="state">
          <div className="state-icon">
            <Users size={24} strokeWidth={1.5} />
          </div>
          <h3>Tidak ada pelanggan yang cocok</h3>
          <p>Ubah tab segmen atau kata kunci pencarian.</p>
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Pelanggan</th>
                <th>Telepon</th>
                <th>Kanal</th>
                <th>Varian Favorit</th>
                <th className="num">Pesanan</th>
                <th className="num">Total Belanja</th>
                <th>Retensi</th>
                <th className="num">Terakhir Pesan</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((c) => {
                const s = stats.get(c.id);
                const orderCount = s?.orders.length ?? 0;
                const meter = loyaltyMeter(orderCount, s?.averageRating ?? 0);
                return (
                  <tr
                    key={c.id}
                    className={`row-clickable${selectedId === c.id ? " row-selected" : ""}`}
                    onClick={() => {
                      setSelectedId(c.id);
                      setDrawerTab("pesanan");
                      setCopiedPhone(false);
                    }}
                  >
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <span className="cell-primary">{c.name}</span>
                        {duplicateIds.has(c.id) ? <Badge kind="warn">Ganda</Badge> : null}
                      </div>
                    </td>
                    <td className="mono">{c.phone || "-"}</td>
                    <td style={{ color: "var(--muted)" }}>{c.channel}</td>
                    <td>{c.favoriteFlavor ?? "-"}</td>
                    <td className="num mono">{orderCount}</td>
                    <td className="num mono" style={{ color: "var(--charcoal)", fontWeight: 600 }}>
                      {rupiah(s?.totalSpend ?? 0)}
                    </td>
                    <td>
                      <TickMeter filled={meter.filled} tone={meter.tone} label={meter.label} />
                    </td>
                    <td className="num mono">
                      {s?.lastOrderAt ? shortDate(s.lastOrderAt) : "-"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {merges.length > 0 ? (
        <section className="panel" style={{ marginTop: 16 }}>
          <div className="panel-head">
            <h2 className="panel-title">Riwayat Penggabungan</h2>
            <span className="inline-note mono">{merges.length} catatan</span>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Waktu</th>
                  <th>Induk</th>
                  <th>Diserap</th>
                  <th>Dipindahkan</th>
                  <th style={{ textAlign: "right" }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {[...merges].reverse().map((m) => (
                  <tr key={m.id}>
                    <td className="mono">{shortDate(m.at)}</td>
                    <td className="cell-primary">{nameOf(m.survivorId)}</td>
                    <td>{m.absorbed.length} pelanggan</td>
                    <td className="mono">
                      {m.moved.orders.length} pesanan, {m.moved.tickets.length} tiket,{" "}
                      {m.moved.feedback.length} feedback
                    </td>
                    <td style={{ textAlign: "right" }}>
                      {m.revertedAt ? (
                        <Badge kind="mute">Dibatalkan</Badge>
                      ) : (
                        <button
                          className="btn btn-sm"
                          type="button"
                          onClick={() => undo(m.id)}
                        >
                          <Undo2 size={13} strokeWidth={1.5} /> Batalkan
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      {/* Floating Customer Profile Drawer (Conceptzilla Signature Pattern) */}
      <Drawer
        open={Boolean(selected && selectedStats)}
        title={selected?.name ?? ""}
        subtitle={
          selected
            ? `${selected.channel} • Terdaftar ${shortDate(selected.createdAt)}`
            : undefined
        }
        onClose={() => setSelectedId(null)}
        footer={
          selected ? (
            <>
              <Link className="btn btn-sm btn-primary" to={`/pelanggan/${selected.id}`}>
                Profil Penuh <ArrowUpRight size={13} strokeWidth={1.5} />
              </Link>
              {selectedGroup ? (
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => startMerge(selectedGroup.ids)}
                >
                  Gabungkan ({selectedGroup.ids.length})
                </button>
              ) : null}
            </>
          ) : null
        }
      >
        {selected && selectedStats ? (
          <>
            <div className="title-row">
              {selectedStats.orders.length > 1 ? <Badge kind="ok">Berulang</Badge> : null}
              {!selected.phone ? <Badge kind="warn">Tanpa nomor</Badge> : null}
              {selectedGroup ? <Badge kind="warn">Kemungkinan ganda</Badge> : null}
              {selected.favoriteFlavor ? (
                <Badge kind="mute">Favorit: {selected.favoriteFlavor}</Badge>
              ) : null}
            </div>

            <div className="kv">
              <div className="kv-row">
                <span>Nomor Telepon</span>
                <strong style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                  <span className="mono">{selected.phone || "Belum ada"}</span>
                  {selected.phone ? (
                    <button
                      type="button"
                      className="icon-btn"
                      aria-label="Salin nomor telepon"
                      onClick={() => copyPhone(selected.phone)}
                    >
                      {copiedPhone ? (
                        <Check size={13} strokeWidth={1.5} />
                      ) : (
                        <Copy size={13} strokeWidth={1.5} />
                      )}
                    </button>
                  ) : null}
                </strong>
              </div>
              <div className="kv-row">
                <span>Kanal Awal</span>
                <strong>{selected.channel}</strong>
              </div>
            </div>

            <div className="mini-stats">
              <div className="mini-stat">
                <div className="v">{rupiah(selectedStats.totalSpend)}</div>
                <div className="l">Total belanja</div>
              </div>
              <div className="mini-stat">
                <div className="v">{selectedStats.orders.length}</div>
                <div className="l">Pesanan</div>
              </div>
              <div className="mini-stat">
                <div className="v">{selectedStats.averageRating || "-"}</div>
                <div className="l">Rating CSAT</div>
              </div>
            </div>

            <div className="tabs" role="tablist" style={{ marginBottom: 4 }}>
              <button
                type="button"
                role="tab"
                aria-selected={drawerTab === "pesanan"}
                className={`tab${drawerTab === "pesanan" ? " active" : ""}`}
                onClick={() => setDrawerTab("pesanan")}
              >
                Pesanan <span className="tab-count">{selectedStats.orders.length}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={drawerTab === "tiket"}
                className={`tab${drawerTab === "tiket" ? " active" : ""}`}
                onClick={() => setDrawerTab("tiket")}
              >
                Tiket <span className="tab-count">{selectedStats.tickets.length}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={drawerTab === "feedback"}
                className={`tab${drawerTab === "feedback" ? " active" : ""}`}
                onClick={() => setDrawerTab("feedback")}
              >
                Feedback <span className="tab-count">{selectedStats.feedback.length}</span>
              </button>
            </div>

            {drawerTab === "pesanan" ? (
              selectedStats.orders.length === 0 ? (
                <p className="inline-note">Belum ada pesanan tercatat.</p>
              ) : (
                <div className="priority-list">
                  {selectedStats.orders.map((o) => (
                    <div key={o.id} className="priority-item">
                      <div>
                        <div className="mono" style={{ fontWeight: 600, color: "var(--charcoal)" }}>
                          {o.code} • {rupiah(o.total)}
                        </div>
                        <div className="cell-sub">{dateTime(o.createdAt)}</div>
                      </div>
                      <OrderStatusBadge status={o.status} />
                    </div>
                  ))}
                </div>
              )
            ) : drawerTab === "tiket" ? (
              selectedStats.tickets.length === 0 ? (
                <p className="inline-note">Belum ada tiket keluhan.</p>
              ) : (
                <div className="priority-list">
                  {selectedStats.tickets.map((t) => (
                    <Link key={t.id} to={`/tiket/${t.id}`} className="priority-item">
                      <div style={{ minWidth: 0 }}>
                        <div className="mono" style={{ fontWeight: 600, color: "var(--olive)" }}>
                          {t.code}
                        </div>
                        <div className="cell-sub" style={{ color: "var(--charcoal)" }}>
                          {t.summary}
                        </div>
                      </div>
                      <TicketStatusBadge status={t.status} />
                    </Link>
                  ))}
                </div>
              )
            ) : selectedStats.feedback.length === 0 ? (
              <p className="inline-note">Belum ada feedback pelanggan.</p>
            ) : (
              <div className="priority-list">
                {selectedStats.feedback.map((f) => (
                  <div key={f.id} className="priority-item" style={{ alignItems: "flex-start" }}>
                    <div>
                      <div className="mono" style={{ fontWeight: 600, color: "var(--olive-deep)" }}>
                        Rating {f.rating}/5
                      </div>
                      <div style={{ fontSize: 13, marginTop: 3 }}>{f.comment}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        ) : null}
      </Drawer>
    </>
  );
}
