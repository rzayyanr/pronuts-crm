import type { FormEvent } from "react";
import { useState } from "react";
import { Eye, EyeOff, LogIn } from "lucide-react";
import { DEMO_PASSWORD, repo } from "../data/repository";
import type { Staff } from "../domain/types";

export function Login({ onSuccess }: { onSuccess: (staff: Staff) => void }) {
  const [email, setEmail] = useState("cs@pronuts.id");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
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
        <div className="brand" style={{ marginBottom: 20 }}>
          <img
            src="/pronuts-logo.svg"
            alt="Logo PRONUTS"
            className="brand-logo brand-logo-lg"
          />
          <div>
            <div className="brand-name">PRONUTS</div>
            <div className="brand-sub">CRM Layanan Pelanggan</div>
          </div>
        </div>

        <h1 className="page-title" style={{ marginBottom: 4 }}>
          Masuk ke dashboard
        </h1>
        <p className="page-sub" style={{ marginBottom: 20 }}>
          Khusus tim internal PRONUTS.
        </p>

        {error ? (
          <div className="form-error" role="alert">
            {error}
          </div>
        ) : null}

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
          <div className="input-password-wrap">
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
            <button
              type="button"
              className="icon-btn input-password-toggle"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
            >
              {showPassword ? (
                <EyeOff size={15} strokeWidth={1.5} />
              ) : (
                <Eye size={15} strokeWidth={1.5} />
              )}
            </button>
          </div>
        </div>

        <button type="submit" className="btn btn-primary w-full" style={{ marginTop: 6 }}>
          <LogIn size={15} strokeWidth={1.5} />
          Masuk
        </button>

        <p className="hint" style={{ marginBottom: 0 }}>
          Kata sandi demo: <strong className="mono">{DEMO_PASSWORD}</strong> (tersimpan lokal di peramban).
        </p>
      </form>
    </div>
  );
}
