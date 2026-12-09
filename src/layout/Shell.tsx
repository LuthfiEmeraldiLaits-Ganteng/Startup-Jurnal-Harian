import { useState, type ReactNode } from "react";
import { Icon, type IconName } from "../components/ui";
import { useStore } from "../store";
import { HARI, BULAN, labelMapelGuru, parseISO, todayISO } from "../lib/utils";

export interface NavItem {
  id: string;
  label: string;
  icon: IconName;
  group: string;
}

export function Shell({
  nav, active, onNavigate, children,
}: {
  nav: NavItem[]; active: string; onNavigate: (id: string) => void; children: ReactNode;
}) {
  const { guru, murid, currentAccount, logout, resetData } = useStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const nama = guru?.nama ?? murid?.nama ?? "Pengguna";
  const roleLabel = currentAccount?.role === "guru" ? "Guru" : "Murid";
  const detail = guru ? labelMapelGuru(guru) : murid ? murid.kelas : "";
  const now = parseISO(todayISO());
  const groups = Array.from(new Set(nav.map((n) => n.group)));

  const go = (id: string) => {
    onNavigate(id);
    setMobileOpen(false);
  };

  return (
    <div className="app">
      <aside className={`sidebar ${mobileOpen ? "open" : ""}`}>
        <div className="brand">
          <div className="brand-mark">
            <svg viewBox="0 0 40 40" width="26" height="26" fill="none" aria-hidden="true">
              <path d="M7 29V13l13 8 13-8v16" stroke="#f0e6cc" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="20" cy="31" r="2.4" fill="#f0e6cc" />
            </svg>
          </div>
          <div>
            <div className="brand-name">SMK Tunas Harapan</div>
            <div className="brand-sub">Telekomunikasi · Jurnal Harian</div>
          </div>
        </div>

        <nav className="nav">
          {groups.map((group) => (
            <div key={group} className="nav-group">
              <div className="nav-label">{group}</div>
              {nav.filter((n) => n.group === group).map((item) => (
                <button
                  key={item.id}
                  className={`nav-item ${active === item.id ? "active" : ""}`}
                  onClick={() => go(item.id)}
                >
                  <Icon name={item.icon} size={18} />
                  <span>{item.label}</span>
                  {active === item.id && <span className="nav-dot" />}
                </button>
              ))}
            </div>
          ))}
        </nav>

        <div className="sidebar-foot">
          <div className="school-card">
            <div className="school-card-icon"><Icon name="school" size={18} /></div>
            <div>
              <div className="school-card-title">Tahun Ajaran 2026/2027</div>
              <div className="school-card-sub">Semester Ganjil</div>
            </div>
          </div>
          <div className="user-card">
            <div className="user-avatar">{nama.slice(0, 1)}</div>
            <div className="user-meta">
              <div className="user-name" title={nama}>{nama}</div>
              <div className="user-role">{roleLabel} · {detail}</div>
            </div>
          </div>
          <button className="btn btn-sidebar" onClick={logout}>
            <Icon name="logout" size={16} /> Keluar dari akun
          </button>
          <button className="link-muted" onClick={resetData}>Kembalikan data demo</button>
        </div>
      </aside>

      {mobileOpen && <div className="scrim" onClick={() => setMobileOpen(false)} />}

      <div className="main">
        <div className="mobile-bar">
          <button className="icon-btn" onClick={() => setMobileOpen(true)} aria-label="Buka menu">
            <Icon name="menu" size={20} />
          </button>
          <span className="mobile-brand">Jurnal Harian · SMK TTH</span>
        </div>

        <div className="topbar">
          <div className="topbar-date">
            <div className="date-chip">
              <Icon name="calendar" size={16} />
              <span>{HARI[now.getDay()]}, {now.getDate()} {BULAN[now.getMonth()]} {now.getFullYear()}</span>
            </div>
            <div className={`role-chip role-${currentAccount?.role}`}>
              <Icon name={currentAccount?.role === "guru" ? "shield" : "user"} size={14} />
              Akses {currentAccount?.role === "guru" ? "Guru" : "Murid"}
            </div>
          </div>
          <div className="topbar-user">
            <div className="topbar-avatar">{nama.slice(0, 1)}</div>
            <div>
              <div className="topbar-name">{nama}</div>
              <div className="topbar-sub">{currentAccount?.email}</div>
            </div>
          </div>
        </div>

        {children}

        <div className="app-foot">
          SMK Telekomunikasi Tunas Harapan · Sistem Jurnal Harian &amp; Kedisiplinan Siswa
        </div>
      </div>
    </div>
  );
}

export function Toast() {
  const { toast } = useStore();
  if (!toast) return null;
  return (
    <div className={`toast toast-${toast.tone}`}>
      <span className="toast-icon">
        <Icon name={toast.tone === "success" ? "check" : "alert"} size={16} />
      </span>
      {toast.message}
    </div>
  );
}
