import { useState } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Shell } from "./components/Shell";
import { Login } from "./pages/Login";
import { Ringkasan } from "./pages/Ringkasan";
import { Pesanan } from "./pages/Pesanan";
import { Tiket } from "./pages/Tiket";
import { DetailTiket } from "./pages/DetailTiket";
import { Pelanggan } from "./pages/Pelanggan";
import { GabungPelanggan } from "./pages/GabungPelanggan";
import { ProfilPelanggan } from "./pages/ProfilPelanggan";
import { Broadcast } from "./pages/Broadcast";
import { BelumDikerjakan } from "./pages/BelumDikerjakan";
import { repo } from "./data/repository";
import type { Staff } from "./domain/types";

export default function App() {
  const [staff, setStaff] = useState<Staff | null>(() => repo.currentStaff());

  if (!staff) {
    return <Login onSuccess={setStaff} />;
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Shell staff={staff} onLogout={() => setStaff(null)} />}>
          <Route index element={<Ringkasan />} />
          <Route path="pesanan" element={<Pesanan />} />
          <Route path="tiket" element={<Tiket />} />
          <Route path="tiket/:id" element={<DetailTiket />} />
          <Route path="pelanggan" element={<Pelanggan />} />
          <Route path="pelanggan/gabung" element={<GabungPelanggan />} />
          <Route path="pelanggan/:id" element={<ProfilPelanggan />} />
          <Route path="broadcast" element={<Broadcast />} />
          <Route
            path="kotak-masuk"
            element={
              <BelumDikerjakan
                title="Kotak Masuk"
                description="Kotak masuk menyatukan percakapan dari WhatsApp dan Instagram, dan itu butuh integrasi kanal yang belum dipasang."
                planned={[
                  "Daftar percakapan per kanal",
                  "Panel chat dan info pelanggan",
                  "Eskalasi percakapan menjadi tiket",
                ]}
              />
            }
          />
          <Route
            path="broadcast"
            element={
              <BelumDikerjakan
                title="Broadcast"
                description="Pengiriman pesan massal bergantung pada kanal yang belum terhubung."
                planned={[
                  "Pilih segmen pelanggan",
                  "Template pesan dan pratinjau",
                  "Jadwal kirim dan riwayat",
                ]}
              />
            }
          />
          <Route
            path="pengaturan"
            element={
              <BelumDikerjakan
                title="Pengaturan"
                description="Pengaturan akun, peran staf, dan pengelolaan data belum dibuat."
                planned={[
                  "Kelola akun staf dan peran",
                  "Cadangkan dan pulihkan data",
                  "Reset data contoh",
                ]}
              />
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
