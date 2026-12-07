import { useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, Check } from "lucide-react";
import { useCrm } from "../data/useCrm";
import { repo } from "../data/repository";
import { customerStats, defaultSurvivor } from "../domain/customers";
import { rupiah, shortDate } from "../lib/format";

export function GabungPelanggan() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { state, refresh } = useCrm();
  const [chosen, setChosen] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");

  const ids = useMemo(
    () => (params.get("ids") ?? "").split(",").filter(Boolean),
    [params],
  );

  const members = useMemo(
    () => state.customers.filter((c) => ids.includes(c.id) && !c.mergedInto),
    [state.customers, ids],
  );

  const suggested = useMemo(
    () => defaultSurvivor(ids, state.customers, state.orders) ?? members[0]?.id ?? "",
    [ids, state.customers, state.orders, members],
  );

  const survivorId = members.some((m) => m.id === chosen) ? chosen : suggested;

  const stats = useMemo(() => {
    const map = new Map<string, ReturnType<typeof customerStats>>();
    for (const m of members) map.set(m.id, customerStats(state, m.id));
    return map;
  }, [state, members]);

  const nameOptions = useMemo(
    () => [...new Set(members.map((m) => m.name))],
    [members],
  );
  const phoneOptions = useMemo(
    () => [...new Set(members.map((m) => m.phone).filter(Boolean))],
    [members],
  );

  if (members.length < 2) {
    return (
      <>
        <Link to="/pelanggan" className="back-link">
          <ArrowLeft size={13} strokeWidth={1.5} /> Kembali ke Pelanggan
        </Link>
        <div className="state">
          <div className="state-icon">
            <Check size={26} strokeWidth={1.5} />
          </div>
          <h3>Pilih minimal dua pelanggan</h3>
          <p>
            Halaman ini butuh dua pelanggan atau lebih untuk digabungkan. Salah
            satunya mungkin sudah digabung sebelumnya.
          </p>
          <Link className="btn" to="/pelanggan">
            Lihat daftar pelanggan
          </Link>
        </div>
      </>
    );
  }

  const survivorStats = stats.get(survivorId);
  const totalOrders = members.reduce((n, m) => n + (stats.get(m.id)?.orders.length ?? 0), 0);
  const totalTickets = members.reduce((n, m) => n + (stats.get(m.id)?.tickets.length ?? 0), 0);
  const totalFeedback = members.reduce((n, m) => n + (stats.get(m.id)?.feedback.length ?? 0), 0);
  const movedOrders = totalOrders - (survivorStats?.orders.length ?? 0);
  const movedTickets = totalTickets - (survivorStats?.tickets.length ?? 0);
  const movedFeedback = totalFeedback - (survivorStats?.feedback.length ?? 0);

  const appliedName =
    name || state.customers.find((c) => c.id === survivorId)?.name || "";
  const appliedPhone =
    phone ||
    state.customers.find((c) => c.id === survivorId)?.phone ||
    phoneOptions[0] ||
    "";

  const confirm = () => {
    const absorbed = members.filter((m) => m.id !== survivorId).map((m) => m.id);
    repo.mergeCustomers(survivorId, absorbed, {
      name: name || undefined,
      phone: phone || undefined,
    });
    refresh();
    navigate(`/pelanggan/${survivorId}`);
  };

  return (
    <>
      <Link to="/pelanggan" className="back-link">
        <ArrowLeft size={13} strokeWidth={1.5} /> Kembali ke Pelanggan
      </Link>

      <div className="page-head">
        <div>
          <h1 className="page-title">Gabungkan pelanggan</h1>
          <p className="page-sub">
            Pilih data mana yang dipakai sebagai induk, lalu periksa apa saja yang
            akan dipindahkan.
          </p>
        </div>
      </div>

      <div className="split">
        <div className="stack">
          <section className="panel">
            <div className="panel-head">
              <h2 className="panel-title">Pilih induk</h2>
              <span className="inline-note">
                Disarankan: pesanan terbanyak, lalu yang paling lama terdaftar
              </span>
            </div>
            <div className="card-grid">
              {members.map((m) => {
                const s = stats.get(m.id);
                const isPicked = m.id === survivorId;
                return (
                  <button
                    key={m.id}
                    type="button"
                    className="pick"
                    aria-pressed={isPicked}
                    onClick={() => setChosen(m.id)}
                  >
                    <span className="name">{m.name}</span>
                    <span className="line">
                      <span>Nomor</span>
                      <span>{m.phone || "belum ada"}</span>
                    </span>
                    <span className="line">
                      <span>Kanal</span>
                      <span>{m.channel}</span>
                    </span>
                    <span className="line">
                      <span>Terdaftar</span>
                      <span>{shortDate(m.createdAt)}</span>
                    </span>
                    <span className="line">
                      <span>Pesanan</span>
                      <span>{s?.orders.length ?? 0}</span>
                    </span>
                    <span className="line">
                      <span>Belanja</span>
                      <span>{rupiah(s?.totalSpend ?? 0)}</span>
                    </span>
                    {isPicked ? (
                      <span className="tag">induk terpilih</span>
                    ) : (
                      <span className="tag" style={{ color: "var(--muted-soft)" }}>
                        akan diserap
                      </span>
                    )}
                    {m.id === suggested ? (
                      <span className="inline-note" style={{ fontSize: 11 }}>
                        saran sistem
                      </span>
                    ) : null}
                    {!m.phone && (s?.orders.length ?? 0) === 0 ? (
                      <span className="tag" style={{ color: "var(--muted-soft)" }}>
                        tanpa nomor dan tanpa pesanan
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        <div className="stack">
          <section className="panel">
            <div className="panel-head">
              <h2 className="panel-title">Setelah digabung</h2>
            </div>
            <div className="kv">
              <div className="kv-row">
                <span>Jadi</span>
                <strong>1 pelanggan</strong>
              </div>
              <div className="kv-row">
                <span>Total pesanan</span>
                <strong>{totalOrders}</strong>
              </div>
              <div className="kv-row">
                <span>Total belanja</span>
                <strong className="num">
                  {rupiah(
                    members.reduce((n, m) => n + (stats.get(m.id)?.totalSpend ?? 0), 0),
                  )}
                </strong>
              </div>
              <div className="kv-row">
                <span>Total tiket</span>
                <strong>{totalTickets}</strong>
              </div>
              <div className="kv-row">
                <span>Total feedback</span>
                <strong>{totalFeedback}</strong>
              </div>
            </div>
            <div className="notice" style={{ marginTop: 14 }}>
              <strong>Yang dipindahkan</strong>
              {movedOrders} pesanan, {movedTickets} tiket, dan {movedFeedback}{" "}
              feedback akan pindah ke induk. Data aslinya tetap disimpan, jadi bisa
              dibatalkan kapan saja.
              <ul style={{ margin: "8px 0 0", paddingLeft: 16 }}>
                {members
                  .filter((m) => m.id !== survivorId)
                  .map((m) => {
                    const s = stats.get(m.id);
                    return (
                      <li key={m.id}>
                        {m.name}: {s?.orders.length ?? 0} pesanan,{" "}
                        {s?.tickets.length ?? 0} tiket, {s?.feedback.length ?? 0}{" "}
                        feedback
                      </li>
                    );
                  })}
              </ul>
            </div>
          </section>

          <section className="panel">
            <div className="panel-head">
              <h2 className="panel-title">Data yang dipakai</h2>
            </div>
            <div className="field">
              <label htmlFor="nama-induk">Nama</label>
              <select
                id="nama-induk"
                className="select-mini"
                style={{ width: "100%", borderRadius: 8, padding: "9px 10px" }}
                value={name}
                onChange={(e) => setName(e.target.value)}
              >
                <option value="">Pakai nama induk: {appliedName}</option>
                {nameOptions.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="nomor-induk">Nomor telepon</label>
              <select
                id="nomor-induk"
                className="select-mini"
                style={{ width: "100%", borderRadius: 8, padding: "9px 10px" }}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              >
                <option value="">
                  {appliedPhone ? `Pakai nomor: ${appliedPhone}` : "Belum ada nomor"}
                </option>
                {phoneOptions.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div className="notice warn" style={{ marginBottom: 12 }}>
              <strong>Periksa dulu</strong>
              Pastikan ini memang orang yang sama. Nama mirip saja tidak cukup.
              Kalau ragu, batalkan dan periksa nomor teleponnya.
            </div>

            <button className="btn btn-primary w-full" type="button" onClick={confirm}>
              <Check size={14} strokeWidth={1.5} /> Gabungkan {members.length} data jadi 1
              pelanggan
            </button>
            <Link
              className="btn w-full"
              to="/pelanggan"
              style={{ marginTop: 8, justifyContent: "center" }}
            >
              Batal
            </Link>
          </section>
        </div>
      </div>
    </>
  );
}
