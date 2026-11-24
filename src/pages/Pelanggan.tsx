import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Users } from "lucide-react";
import { useCrm } from "../data/useCrm";
import { computeMetrics, repo } from "../data/repository";
import {
  activeCustomers,
  customerStats,
  defaultSurvivor,
  findDuplicateGroups,
} from "../domain/customers";
import { Badge } from "../components/Badges";
import { rupiah, shortDate } from "../lib/format";

export function Pelanggan() {
  const { state, refresh } = useCrm();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");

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

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return active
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
  }, [active, query, stats]);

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

  const duplicateRecordCount = groups.reduce((n, g) => n + g.ids.length, 0);

  return (
    <>
      <div className="crumb">Penjualan</div>
      <div className="page-head">
        <div>
          <h1 className="page-title">Pelanggan</h1>
          <p className="page-sub">
            Satu pelanggan bisa masuk dari beberapa kanal dengan ejaan nomor yang
            berbeda. Halaman ini menemukan yang kemungkinan sama, lalu
            menggabungkannya tanpa menghilangkan riwayat.
          </p>
        </div>
      </div>

      <section className="panel" style={{ marginBottom: 14 }}>
        <div className="mini-stats">
          <div className="mini-stat">
            <div className="v">{active.length}</div>
            <div className="l">Pelanggan tercatat</div>
          </div>
          <div className="mini-stat">
            <div className="v">{duplicateRecordCount}</div>
            <div className="l">Baris kemungkinan ganda</div>
          </div>
          <div className="mini-stat">
            <div className="v">{metrics.repeatCustomers}</div>
            <div className="l">Pelanggan berulang</div>
          </div>
          <div className="mini-stat">
            <div className="v">
              {metrics.totalCustomers > 0
                ? Math.round((metrics.repeatCustomers / metrics.totalCustomers) * 100)
                : 0}
              %
            </div>
            <div className="l">Porsi pelanggan berulang</div>
          </div>
        </div>
      </section>

      <section className="panel" style={{ marginBottom: 14 }}>
        <div className="panel-head">
          <h2 className="panel-title">Kemungkinan pelanggan ganda</h2>
          <span className="inline-note">
            {groups.length > 0
              ? `${groups.length} kelompok ditemukan`
              : "Tidak ada yang perlu digabung"}
          </span>
        </div>

        {groups.length === 0 ? (
          <div className="notice">
            <strong>Tidak ada pelanggan ganda terdeteksi.</strong>
            Setiap pelanggan punya nomor yang berbeda setelah dinormalkan, atau
            namanya tidak cukup mirip untuk dianggap orang yang sama.
          </div>
        ) : (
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
              const weakNames = group.weakIds
                .map((id) => state.customers.find((c) => c.id === id)?.name)
                .filter((n): n is string => Boolean(n));

              return (
                <div className="dup-card" key={group.ids.join("-")}>
                  <div className="dup-title">
                    Kelompok {suggestedName}{" "}
                    <span className="inline-note">({members.length} baris)</span>
                  </div>
                  <div className="dup-names">
                    {members.map((m) => (
                      <span className="dup-chip" key={m.id}>
                        {m.name}
                        {m.phone ? `, ${m.phone}` : ", tanpa nomor"}
                      </span>
                    ))}
                  </div>
                  <div className="summary-line">
                    <span className="inline-note">
                      {group.reason.charAt(0).toUpperCase() + group.reason.slice(1)}
                    </span>
                  </div>
                  {weakNames.length > 0 ? (
                    <div style={{ fontSize: 11, color: "var(--warn-ink)", fontWeight: 600 }}>
                      Tanpa nomor, dicocokkan dari nama: {weakNames.join(", ")}
                    </div>
                  ) : null}
                  <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                    <Badge kind={group.confidence === "kuat" ? "ok" : "warn"}>
                      {group.confidence === "kuat"
                        ? "bukti kuat"
                        : "sebagian perlu diperiksa"}
                    </Badge>
                    <span className="inline-note">
                      {orderCount} pesanan akan disatukan
                    </span>
                  </div>
                  <button
                    className="btn btn-primary"
                    type="button"
                    style={{ justifySelf: "start" }}
                    onClick={() => startMerge(group.ids)}
                  >
                    <ArrowRight size={14} strokeWidth={2} /> Gabungkan{" "}
                    {members.length} pelanggan
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="panel">
        <div className="panel-head">
          <h2 className="panel-title">Semua pelanggan</h2>
          <span className="inline-note">{rows.length} pelanggan ditampilkan</span>
        </div>

        <div className="field" style={{ maxWidth: 320, marginBottom: 12 }}>
          <input
            type="search"
            placeholder="Cari nama atau nomor"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Cari pelanggan"
          />
        </div>

        {rows.length === 0 ? (
          <div className="state">
            <div className="state-icon">
              <Users size={26} strokeWidth={1.8} />
            </div>
            <h3>Tidak ada pelanggan yang cocok</h3>
            <p>Coba ubah kata kunci pencarian.</p>
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table>
              <thead>
                <tr>
                  <th>Pelanggan</th>
                  <th>Kanal awal</th>
                  <th>Pesanan</th>
                  <th>Belanja</th>
                  <th>Tiket</th>
                  <th>Terakhir pesan</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((c) => {
                  const s = stats.get(c.id);
                  const orderCount = s?.orders.length ?? 0;
                  return (
                    <tr key={c.id}>
                      <td>
                        <Link to={`/pelanggan/${c.id}`} className="link-strong">
                          {c.name}
                        </Link>
                        <div className="mono" style={{ fontSize: 10 }}>
                          {c.phone || "nomor belum ada"}
                        </div>
                        <div style={{ display: "flex", gap: 6, marginTop: 4 }}>
                          {duplicateIds.has(c.id) ? (
                            <Badge kind="warn">kemungkinan ganda</Badge>
                          ) : null}
                          {orderCount > 1 ? <Badge kind="ok">berulang</Badge> : null}
                        </div>
                      </td>
                      <td>{c.channel}</td>
                      <td className="num">{orderCount}</td>
                      <td className="num">{rupiah(s?.totalSpend ?? 0)}</td>
                      <td className="num">{s?.tickets.length ?? 0}</td>
                      <td className="num mono">
                        {s?.lastOrderAt ? shortDate(s.lastOrderAt) : "-"}
                      </td>
                      <td>
                        <Link
                          className="btn"
                          style={{ padding: "5px 12px" }}
                          to={`/pelanggan/${c.id}`}
                        >
                          Buka
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {merges.length > 0 ? (
        <section className="panel" style={{ marginTop: 14 }}>
          <div className="panel-head">
            <h2 className="panel-title">Riwayat penggabungan</h2>
            <span className="inline-note">{merges.length} catatan</span>
          </div>
          <table>
            <thead>
              <tr>
                <th>Waktu</th>
                <th>Induk</th>
                <th>Diserap</th>
                <th>Dipindahkan</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {[...merges].reverse().map((m) => (
                <tr key={m.id}>
                  <td className="mono">{shortDate(m.at)}</td>
                  <td>{nameOf(m.survivorId)}</td>
                  <td>{m.absorbed.length} pelanggan</td>
                  <td className="num">
                    {m.moved.orders.length} pesanan, {m.moved.tickets.length} tiket,{" "}
                    {m.moved.feedback.length} feedback
                  </td>
                  <td>
                    {m.revertedAt ? (
                      <span className="inline-note">sudah dibatalkan</span>
                    ) : (
                      <button
                        className="btn"
                        type="button"
                        style={{ padding: "5px 12px" }}
                        onClick={() => undo(m.id)}
                      >
                        Batalkan
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : null}

      <p className="hint">
        Penggabungan tidak menghapus data. Pelanggan yang diserap hanya ditandai,
        seluruh pesanan, tiket, dan feedback dipindahkan ke induk, dan setiap
        penggabungan bisa dibatalkan dari tabel di atas.
      </p>
    </>
  );
}
