import { useState } from "react";
import { Icon } from "../components/ui";
import { useStore } from "../store";
import { kelasList } from "../lib/utils";

const DEMO = [
  {
    role: "guru" as const,
    title: "Akun Guru",
    email: "rini@smktth.sch.id",
    password: "guru123",
    desc: "Absensi murid & guru, jurnal harian, catat pelanggaran",
  },
  {
    role: "murid" as const,
    title: "Akun Murid",
    email: "luthfi@smktth.sch.id",
    password: "murid123",
    desc: "Lihat kehadiran, poin pelanggaran, dan jurnal kelas",
  },
];

export function Login() {
  const { login, db } = useStore();
  const [mode, setMode] = useState<"guru" | "murid">("guru");
  const [email, setEmail] = useState("rini@smktth.sch.id");
  const [password, setPassword] = useState("guru123");
  const [error, setError] = useState<string | null>(null);

  const pick = (role: "guru" | "murid") => {
    const demo = DEMO.find((d) => d.role === role)!;
    setMode(role);
    setEmail(demo.email);
    setPassword(demo.password);
    setError(null);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const err = login(email, password);
    setError(err);
  };

  return (
    <div className="login">
      <section className="login-art">
        <div className="login-art-glow" />
        <div className="login-brand">
          <div className="brand-mark brand-mark-lg">
            <svg viewBox="0 0 40 40" width="30" height="30" fill="none" aria-hidden="true">
              <path d="M7 29V13l13 8 13-8v16" stroke="#38bdf8" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="20" cy="31" r="2.4" fill="#38bdf8" />
            </svg>
          </div>
          <div>
            <div className="login-school">SMK Telekomunikasi</div>
            <div className="login-school-sub">Tunas Harapan</div>
          </div>
        </div>

        <div className="login-art-body">
          <span className="login-eyebrow">Sistem Informasi Sekolah</span>
          <h1>Jurnal harian,<br />absensi, dan kedisiplinan<br /><em>dalam satu tempat.</em></h1>
          <p>
            Catat kegiatan belajar mengajar, pantau kehadiran murid dan guru,
            serta kelola pelanggaran ringan dan berat secara transparan.
          </p>

          <div className="login-features">
            <div className="login-feature">
              <span className="lf-icon"><Icon name="clipboard" size={17} /></span>
              Absensi murid &amp; guru real-time
            </div>
            <div className="login-feature">
              <span className="lf-icon"><Icon name="book" size={17} /></span>
              Jurnal KBM per kelas &amp; mapel
            </div>
            <div className="login-feature">
              <span className="lf-icon"><Icon name="shield" size={17} /></span>
              Poin pelanggaran ringan &amp; berat
            </div>
          </div>
        </div>

        <div className="login-art-foot">
          <div className="login-stat"><b>{db.students.length}</b><span>Murid terdata</span></div>
          <div className="login-stat"><b>{db.teachers.length}</b><span>Guru aktif</span></div>
          <div className="login-stat"><b>{kelasList(db).length}</b><span>Kelas terdata</span></div>
        </div>
      </section>

      <section className="login-panel">
        <div className="login-form-wrap">
          <div className="login-welcome">Selamat datang kembali 👋</div>
          <h2>Masuk ke jurnal harian</h2>
          <p className="login-desc">Pilih jenis akun, lalu masukkan email dan kata sandi sekolah.</p>

          <div className="role-picker">
            {DEMO.map((d) => (
              <button
                key={d.role}
                type="button"
                className={`role-card ${mode === d.role ? "selected" : ""}`}
                onClick={() => pick(d.role)}
              >
                <span className={`role-icon tone-${d.role === "guru" ? "blue" : "green"}`}>
                  <Icon name={d.role === "guru" ? "shield" : "user"} size={18} />
                </span>
                <span>
                  <span className="role-title">{d.title}</span>
                  <span className="role-desc">{d.desc}</span>
                </span>
                {mode === d.role && <span className="role-check"><Icon name="check" size={13} /></span>}
              </button>
            ))}
          </div>

          <form onSubmit={submit} className="login-form">
            <label className="field">
              <span className="field-label">Email sekolah</span>
              <div className="input-icon">
                <Icon name="mail" size={16} />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@smktth.sch.id"
                  required
                />
              </div>
            </label>

            <label className="field">
              <span className="field-label">Kata sandi</span>
              <div className="input-icon">
                <Icon name="lock" size={16} />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                />
              </div>
            </label>

            {error && (
              <div className="login-error">
                <Icon name="alert" size={15} /> {error}
              </div>
            )}

            <button type="submit" className="btn btn-primary btn-block">
              Masuk sebagai {mode === "guru" ? "Guru" : "Murid"}
              <Icon name="chevron" size={16} />
            </button>
          </form>

          <div className="demo-box">
            <div className="demo-title">Akun demo</div>
            {DEMO.map((d) => (
              <div className="demo-row" key={d.role}>
                <span className={`demo-tag role-${d.role}`}>{d.role}</span>
                <code>{d.email}</code>
                <span className="demo-pass">{d.password}</span>
              </div>
            ))}
          </div>

          <p className="login-legal">
            Data pada demo ini tersimpan di perangkat Anda (localStorage).
          </p>
        </div>
      </section>
    </div>
  );
}
