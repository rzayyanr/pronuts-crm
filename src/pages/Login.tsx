import type { FormEvent } from "react";
import { useState } from "react";
import { LogIn, ShoppingBag } from "lucide-react";
import { DEMO_PASSWORD, repo } from "../data/repository";
import type { Staff } from "../domain/types";

export function Login({ onSuccess }: { onSuccess: (staff: Staff) => void }) {
  const [email, setEmail] = useState("cs@pronuts.id");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const staff = repo.login(email, password);
    if (!staff) {
      setError("Email atau kata sandi tidak cocok.");
      return;
    }
    setError(null);
    onSuccess(staff);
  };

  return (
    <div className="login-wrap">
      <form className="login-card" onSubmit={submit}>
        <div className="brand" style={{ borderBottom: "none", paddingBottom: 0 }}>
          <div className="brand-mark">
            <ShoppingBag size={18} strokeWidth={2} />
          </div>
          <div>
            <div className="brand-name">PRONUTS</div>
            <div className="brand-sub">Sistem CRM Layanan Pelanggan</div>
          </div>
        </div>

        <h1 style={{ fontSize: 18, margin: "18px 0 4px" }}>Masuk ke PRONUTS CRM</h1>
        <p className="page-sub" style={{ marginBottom: 18 }}>
          Khusus untuk tim internal PRONUTS.
        </p>

        {error && <div className="form-error">{error}</div>}

        <div className="field">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="username"
            required
          />
        </div>

        <div className="field">
          <label htmlFor="password">Kata sandi</label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            required
          />
        </div>

        <button type="submit" className="btn btn-primary w-full" style={{ marginTop: 6 }}>
          <LogIn size={15} strokeWidth={2} />
          Masuk
        </button>

        <p className="hint">
          Mode demo: kata sandi <strong>{DEMO_PASSWORD}</strong>. Data disimpan di
          peramban ini saja, belum terhubung ke server.
        </p>
      </form>
    </div>
  );
}
