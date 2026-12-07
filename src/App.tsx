import { useEffect, useState } from "react";
import { Shell, Toast, type NavItem } from "./layout/Shell";
import { Login } from "./pages/Login";
import { useStore } from "./store";
import { GuruDashboard } from "./pages/guru/Dashboard";
import { AbsensiMurid } from "./pages/guru/AbsensiMurid";
import { AbsensiGuru } from "./pages/guru/AbsensiGuru";
import { AbsensiSesi } from "./pages/guru/AbsensiSesi";
import { JurnalPage } from "./pages/guru/Jurnal";
import { PelanggaranPage } from "./pages/guru/Pelanggaran";
import { SiswaPage } from "./pages/guru/Siswa";
import { MapelPage } from "./pages/guru/Mapel";
import { JadwalPage } from "./pages/guru/Jadwal";
import { JadwalSayaPage } from "./pages/guru/JadwalSaya";
import { MuridDashboard } from "./pages/murid/Dashboard";
import { MuridKehadiran } from "./pages/murid/Kehadiran";
import { MuridRiwayatSesi } from "./pages/murid/RiwayatSesi";
import { MuridPelanggaran } from "./pages/murid/PelanggaranSaya";
import { MuridJurnal } from "./pages/murid/JurnalKelas";
import { MuridJadwal } from "./pages/murid/JadwalKelas";

const GURU_NAV: NavItem[] = [
  { id: "dashboard", label: "Dashboard", icon: "grid", group: "Utama" },
  { id: "absensi-murid", label: "Absensi Murid", icon: "clipboard", group: "Kegiatan Belajar" },
  { id: "absensi-sesi", label: "Absensi per Jam", icon: "clock", group: "Kegiatan Belajar" },
  { id: "absensi-guru", label: "Absensi Guru", icon: "users", group: "Kegiatan Belajar" },
  { id: "jurnal", label: "Jurnal Harian", icon: "book", group: "Kegiatan Belajar" },
  { id: "mapel", label: "Mata Pelajaran", icon: "file", group: "Kegiatan Belajar" },
  { id: "jadwal", label: "Jadwal Pelajaran", icon: "calendar", group: "Kegiatan Belajar" },
  { id: "jadwal-saya", label: "Jadwal Saya", icon: "clock", group: "Kegiatan Belajar" },
  { id: "pelanggaran", label: "Pelanggaran Siswa", icon: "alert", group: "Kedisiplinan" },
  { id: "siswa", label: "Data Siswa", icon: "file", group: "Kedisiplinan" },
];

const MURID_NAV: NavItem[] = [
  { id: "dashboard", label: "Dashboard", icon: "grid", group: "Utama" },
  { id: "kehadiran", label: "Kehadiran Saya", icon: "calendar", group: "Akun Saya" },
  { id: "riwayat-sesi", label: "Absensi per Jam", icon: "clock", group: "Akun Saya" },
  { id: "pelanggaran-saya", label: "Kedisiplinan Saya", icon: "shield", group: "Akun Saya" },
  { id: "jurnal-kelas", label: "Jurnal Kelas", icon: "book", group: "Kelas" },
  { id: "jadwal-kelas", label: "Jadwal Kelas", icon: "calendar", group: "Kelas" },
];

export default function App() {
  const { session, currentAccount, journalDraft } = useStore();
  const [page, setPage] = useState("dashboard");
  const role = currentAccount?.role;

  useEffect(() => {
    setPage("dashboard");
  }, [session?.accountId, role]);

  useEffect(() => {
    if (journalDraft) setPage("jurnal");
  }, [journalDraft]);

  if (!session || !currentAccount) {
    return (
      <>
        <Login />
        <Toast />
      </>
    );
  }

  const nav = role === "guru" ? GURU_NAV : MURID_NAV;

  const renderPage = () => {
    if (role === "guru") {
      switch (page) {
        case "absensi-murid": return <AbsensiMurid />;
        case "absensi-sesi": return <AbsensiSesi />;
        case "absensi-guru": return <AbsensiGuru />;
        case "jurnal": return <JurnalPage />;
        case "pelanggaran": return <PelanggaranPage />;
        case "siswa": return <SiswaPage />;
        case "mapel": return <MapelPage />;
        case "jadwal": return <JadwalPage />;
        case "jadwal-saya": return <JadwalSayaPage />;
        default: return <GuruDashboard onNavigate={setPage} />;
      }
    }
    switch (page) {
      case "kehadiran": return <MuridKehadiran />;
      case "riwayat-sesi": return <MuridRiwayatSesi />;
      case "pelanggaran-saya": return <MuridPelanggaran />;
      case "jurnal-kelas": return <MuridJurnal />;
      case "jadwal-kelas": return <MuridJadwal />;
      default: return <MuridDashboard onNavigate={setPage} />;
    }
  };

  return (
    <>
      <Shell nav={nav} active={page} onNavigate={setPage}>
        {renderPage()}
      </Shell>
      <Toast />
    </>
  );
}
