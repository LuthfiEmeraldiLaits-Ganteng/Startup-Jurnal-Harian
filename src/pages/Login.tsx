import { useState } from "react";
import logoSmk from "../assets/logo-smk-tth.webp";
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

  const now = new Date();
  const tahunAwal = now.getMonth() >= 6 ? now.getFullYear() : now.getFullYear() - 1;
  const tahunAjaran = `${tahunAwal}/${tahunAwal + 1}`;
  const semester = now.getMonth() >= 6 ? "Ganjil" : "Genap";

  return (
    <div className="login">
      <section className="login-art">
        <div className="login-brand">
          <div className="brand-mark brand-mark-lg">
            <img src={logoSmk} alt="Logo SMK Telekomunikasi Tunas Harapan" />
          </div>
          <div>
            <div className="login-school">SMK Telekomunikasi</div>
            <div className="login-school-sub">Tunas Harapan</div>
          </div>
        </div>

        <div className="login-art-body">
          <span className="login-doc-label">Buku kerja sekolah</span>
          <h1>Jurnal Harian</h1>
          <div className="login-doc-meta">
            <span>Tahun Ajaran {tahunAjaran}</span>
            <span>Semester {semester}</span>
          </div>

          <div className="login-index" aria-label="Isi jurnal">
            <div className="login-index-row">
              <span className="li-no">01</span>
              <span className="li-title">Jurnal KBM</span>
              <span className="li-desc">Materi dan kegiatan per kelas</span>
            </div>
            <div className="login-index-row">
              <span className="li-no">02</span>
              <span className="li-title">Absensi</span>
              <span className="li-desc">Kehadiran murid dan guru</span>
            </div>
            <div className="login-index-row">
              <span className="li-no">03</span>
              <span className="li-title">Kedisiplinan</span>
              <span className="li-desc">Poin pelanggaran dan tindak lanjut</span>
            </div>
          </div>

          <p className="login-art-note">
            Catatan harian guru dan murid SMK Telekomunikasi Tunas Harapan.
          </p>
        </div>

        <div className="login-art-foot">
          <div className="login-foot-label">Rekap data sekolah</div>
          <div className="login-stats-row">
            <div className="login-stat"><b>{db.students.length}</b><span>Murid terdata</span></div>
            <div className="login-stat"><b>{db.teachers.length}</b><span>Guru aktif</span></div>
            <div className="login-stat"><b>{kelasList(db).length}</b><span>Kelas terdata</span></div>
          </div>
        </div>
      </section>

      <section className="login-panel">
        <div className="login-form-wrap">
          <div className="login-welcome">Akun sekolah</div>
          <h2>Masuk ke Jurnal Harian</h2>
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
