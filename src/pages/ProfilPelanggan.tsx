import { useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, Undo2, Users } from "lucide-react";
import { useCrm } from "../data/useCrm";
import { repo } from "../data/repository";
import { customerStats, findDuplicateGroups } from "../domain/customers";
import { Badge, OrderStatusBadge, TicketStatusBadge } from "../components/Badges";
import { dateTime, rupiah, shortDate } from "../lib/format";

export function ProfilPelanggan() {
  const { id } = useParams<{ id: string }>();
  const { state, refresh } = useCrm();

  const customer = state.customers.find((c) => c.id === id);
  const stats = useMemo(
    () => (customer ? customerStats(state, customer.id) : null),
    [customer, state],
  );
  const group = useMemo(
    () => findDuplicateGroups(state.customers).find((g) => g.ids.includes(id ?? "")),
    [state.customers, id],
  );
  const lastMerge = useMemo(
    () =>
      [...(state.merges ?? [])]
        .reverse()
        .find((m) => m.survivorId === id && !m.revertedAt),
    [state.merges, id],
  );

  if (!customer || !stats) {
    return (
      <>
        <Link to="/pelanggan" className="back-link">
          <ArrowLeft size={13} strokeWidth={1.5} /> Kembali ke Pelanggan
        </Link>
        <div className="state">
          <div className="state-icon">
            <Users size={26} strokeWidth={1.5} />
          </div>
          <h3>Pelanggan tidak ditemukan</h3>
          <p>Pelanggan yang kamu buka tidak ada di data tersimpan.</p>
          <Link className="btn" to="/pelanggan">
            Lihat daftar pelanggan
          </Link>
        </div>
      </>
    );
  }

  const survivor = customer.mergedInto
    ? state.customers.find((c) => c.id === customer.mergedInto)
    : null;
  const repeat = stats.orders.length > 1;

  const undo = () => {
    if (!lastMerge) return;
    repo.undoMerge(lastMerge.id);
    refresh();
  };

  return (
    <>
      <Link to="/pelanggan" className="back-link">
        <ArrowLeft size={13} strokeWidth={1.5} /> Kembali ke Pelanggan
      </Link>

      <div className="page-head">
        <div>
          <h1 className="page-title">{customer.name}</h1>
          <div className="title-row" style={{ marginTop: 8 }}>
            {repeat ? <Badge kind="ok">pelanggan berulang</Badge> : null}
            {!customer.phone ? <Badge kind="warn">nomor belum ada</Badge> : null}
            {customer.mergedInto ? <Badge kind="mute">sudah digabung</Badge> : null}
          </div>
          <div className="meta-row">
            <span>Kanal awal {customer.channel}</span>
            <span>Nomor {customer.phone || "belum ada"}</span>
            <span>Terdaftar {shortDate(customer.createdAt)}</span>
          </div>
        </div>
        <div className="actions">
          {group ? (
            <Link
              className="btn btn-primary"
              to={`/pelanggan/gabung?ids=${group.ids.join(",")}`}
            >
              <ArrowRight size={14} strokeWidth={1.5} /> Gabungkan
            </Link>
          ) : null}
        </div>
      </div>

      {survivor ? (
        <div className="notice warn" style={{ marginBottom: 14 }}>
          <strong>Pelanggan ini sudah digabung</strong>
          Datanya sudah dipindahkan ke{" "}
          <Link className="link-strong" to={`/pelanggan/${survivor.id}`}>
            {survivor.name}
          </Link>
          . Baris ini disimpan supaya bisa dibatalkan, bukan dihapus.
        </div>
      ) : null}

      <section className="panel" style={{ marginBottom: 14 }}>
        <div className="mini-stats">
          <div className="mini-stat">
            <div className="v">{rupiah(stats.totalSpend)}</div>
            <div className="l">Total belanja</div>
          </div>
          <div className="mini-stat">
            <div className="v">{stats.orders.length}</div>
            <div className="l">Pesanan</div>
          </div>
          <div className="mini-stat">
            <div className="v">{stats.tickets.length}</div>
            <div className="l">Tiket keluhan</div>
          </div>
          <div className="mini-stat">
            <div className="v">
              {stats.feedback.length ? stats.averageRating : "Belum ada"}
            </div>
            <div className="l">
              {stats.feedback.length
                ? `Rating dari ${stats.feedback.length} feedback`
                : "Feedback"}
            </div>
          </div>
        </div>
      </section>

      <div className="split">
        <div className="stack">
          <section className="panel">
            <div className="panel-head">
              <h2 className="panel-title">Riwayat pesanan</h2>
              <span className="inline-note">
                {stats.lastOrderAt
                  ? `Terakhir ${dateTime(stats.lastOrderAt)}`
                  : "Belum pernah memesan"}
              </span>
            </div>
            {stats.orders.length === 0 ? (
              <p className="inline-note">
                Pelanggan ini belum punya pesanan. Biasanya karena baru bertanya
                lewat kanal, belum sampai memesan.
              </p>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table>
                  <thead>
                    <tr>
                      <th>Kode</th>
                      <th>Item</th>
                      <th>Total</th>
                      <th>Status</th>
                      <th>Tanggal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.orders.map((o) => (
                      <tr key={o.id}>
                        <td className="mono">{o.code}</td>
                        <td>
                          {o.items.map((it) => `${it.qty}x ${it.product}`).join(", ")}
                        </td>
                        <td className="num">{rupiah(o.total)}</td>
                        <td>
                          <OrderStatusBadge status={o.status} />
                        </td>
                        <td className="num mono">{shortDate(o.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="panel">
            <div className="panel-head">
              <h2 className="panel-title">Tiket keluhan</h2>
              <span className="inline-note">{stats.tickets.length} tiket</span>
            </div>
            {stats.tickets.length === 0 ? (
              <p className="inline-note">
                Belum pernah membuka keluhan. Untuk usaha kecil ini kabar baik.
              </p>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>Kode</th>
                    <th>Keluhan</th>
                    <th>Status</th>
                    <th>Tanggal</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.tickets.map((t) => (
                    <tr key={t.id}>
                      <td>
                        <Link className="link-strong mono" to={`/tiket/${t.id}`}>
                          {t.code}
                        </Link>
                      </td>
                      <td>{t.summary}</td>
                      <td>
                        <TicketStatusBadge status={t.status} />
                      </td>
                      <td className="num mono">{shortDate(t.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>

          <section className="panel">
            <div className="panel-head">
              <h2 className="panel-title">Feedback</h2>
              <span className="inline-note">{stats.feedback.length} catatan</span>
            </div>
            {stats.feedback.length === 0 ? (
              <p className="inline-note">Belum ada rating dari pelanggan ini.</p>
            ) : (
              <ul className="timeline">
                {stats.feedback.map((f) => (
                  <li key={f.id} className="solid">
                    <div className="when">
                      {dateTime(f.createdAt)}
                      {f.orderCode ? `, pesanan ${f.orderCode}` : ""}
                    </div>
                    <div className="what">
                      <span style={{ color: "var(--golden)", letterSpacing: 2 }}>
                        {"★".repeat(f.rating)}
                        <span style={{ color: "var(--line-strong)" }}>
                          {"☆".repeat(Math.max(0, 5 - f.rating))}
                        </span>
                      </span>{" "}
                      {f.comment || "tanpa komentar"}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <div className="stack">
          <section className="panel">
            <div className="panel-head">
              <h2 className="panel-title">Ringkasan pelanggan</h2>
            </div>
            <div className="kv">
              <div className="kv-row">
                <span>Nama</span>
                <strong>{customer.name}</strong>
              </div>
              <div className="kv-row">
                <span>Nomor</span>
                <strong className="mono">{customer.phone || "belum ada"}</strong>
              </div>
              <div className="kv-row">
                <span>Kanal awal</span>
                <strong>{customer.channel}</strong>
              </div>
              <div className="kv-row">
                <span>Varian favorit</span>
                <strong>{customer.favoriteFlavor ?? "belum diketahui"}</strong>
              </div>
              <div className="kv-row">
                <span>Nilai belanja</span>
                <strong className="num">{rupiah(stats.totalSpend)}</strong>
              </div>
              <div className="kv-row">
                <span>Rata-rata per pesanan</span>
                <strong className="num">
                  {stats.orders.length
                    ? rupiah(Math.round(stats.totalSpend / stats.orders.length))
                    : "-"}
                </strong>
              </div>
            </div>
          </section>

          {lastMerge ? (
            <section className="panel">
              <div className="panel-head">
                <h2 className="panel-title">Penggabungan terakhir</h2>
              </div>
              <p className="inline-note" style={{ marginTop: 0 }}>
                {lastMerge.absorbed.length} pelanggan diserap pada{" "}
                {dateTime(lastMerge.at)}
                {lastMerge.by ? ` oleh ${lastMerge.by}` : ""}.
              </p>
              <div className="kv" style={{ marginBottom: 12 }}>
                <div className="kv-row">
                  <span>Pesanan dipindahkan</span>
                  <strong>{lastMerge.moved.orders.length}</strong>
                </div>
                <div className="kv-row">
                  <span>Tiket dipindahkan</span>
                  <strong>{lastMerge.moved.tickets.length}</strong>
                </div>
                <div className="kv-row">
                  <span>Feedback dipindahkan</span>
                  <strong>{lastMerge.moved.feedback.length}</strong>
                </div>
              </div>
              <button className="btn w-full" type="button" onClick={undo}>
                <Undo2 size={14} strokeWidth={1.5} /> Batalkan penggabungan
              </button>
            </section>
          ) : null}
        </div>
      </div>
    </>
  );
}
