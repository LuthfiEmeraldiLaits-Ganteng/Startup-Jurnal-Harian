import type { DB, Kategori, StatusAbsen, StatusGuru, StatusSesi, Student } from "../types";
import { KELAS_SISWA } from "../data/kelas";

export const HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
export const BULAN = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];
export const BULAN_SINGKAT = [
  "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
  "Jul", "Agu", "Sep", "Okt", "Nov", "Des",
];

export function pad(n: number) {
  return n < 10 ? `0${n}` : String(n);
}

export function toISO(d: Date) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function parseISO(iso: string) {
  return new Date(`${iso}T00:00:00`);
}

export function todayISO() {
  return toISO(new Date());
}

export function addDays(iso: string, n: number) {
  const d = parseISO(iso);
  d.setDate(d.getDate() + n);
  return toISO(d);
}

export function dayOfWeek(iso: string) {
  return parseISO(iso).getDay();
}

export function schoolDaysBack(count: number, from = todayISO()) {
  const out: string[] = [];
  let d = from;
  while (out.length < count) {
    const dow = dayOfWeek(d);
    if (dow !== 0 && dow !== 6) out.push(d);
    d = addDays(d, -1);
  }
  return out.reverse();
}

/** Tanggal sekolah terakhir: hari ini jika hari kerja, jika tidak mundur ke Jumat. */
export function tanggalSekolahTerakhir(from = todayISO()) {
  let tanggal = from;
  while (dayOfWeek(tanggal) === 0 || dayOfWeek(tanggal) === 6) tanggal = addDays(tanggal, -1);
  return tanggal;
}

export function fmtTanggal(iso: string) {
  const d = parseISO(iso);
  return `${d.getDate()} ${BULAN_SINGKAT[d.getMonth()]} ${d.getFullYear()}`;
}

export function fmtTanggalPanjang(iso: string) {
  const d = parseISO(iso);
  return `${HARI[d.getDay()]}, ${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()}`;
}

export function fmtTanggalPendek(iso: string) {
  const d = parseISO(iso);
  return `${d.getDate()}/${d.getMonth() + 1}`;
}

export function initials(nama: string) {
  return nama
    .replace(/[^A-Za-z\s]/g, "")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}

export interface StatusMeta {
  label: string;
  short: string;
  tone: "green" | "blue" | "amber" | "red" | "slate" | "violet";
}

export const STATUS_ABSEN: Record<StatusAbsen, StatusMeta> = {
  hadir: { label: "Hadir", short: "H", tone: "green" },
  izin: { label: "Izin", short: "I", tone: "blue" },
  sakit: { label: "Sakit", short: "S", tone: "amber" },
  alpa: { label: "Alpa", short: "A", tone: "red" },
};

export const STATUS_SESI: Record<StatusSesi, StatusMeta> = {
  hadir: { label: "Hadir", short: "H", tone: "green" },
  terlambat: { label: "Terlambat", short: "T", tone: "violet" },
  izin: { label: "Izin", short: "I", tone: "blue" },
  sakit: { label: "Sakit", short: "S", tone: "amber" },
  alpa: { label: "Alpa", short: "A", tone: "red" },
};

export const STATUS_GURU: Record<StatusGuru, StatusMeta> = {
  hadir: { label: "Hadir", short: "H", tone: "green" },
  izin: { label: "Izin", short: "I", tone: "blue" },
  sakit: { label: "Sakit", short: "S", tone: "amber" },
  tugas_luar: { label: "Tugas Luar", short: "T", tone: "violet" },
};

export const KATEGORI_META: Record<Kategori, { label: string; tone: "amber" | "red"; desc: string }> = {
  ringan: { label: "Pelanggaran Ringan", tone: "amber", desc: "Poin 5 – 15" },
  berat: { label: "Pelanggaran Berat", tone: "red", desc: "Poin 25 – 100" },
};

export interface PoinStatus {
  label: string;
  tone: "green" | "blue" | "amber" | "red";
  note: string;
}

export function poinStatus(poin: number): PoinStatus {
  if (poin >= 75) return { label: "Sanksi Berat", tone: "red", note: "Pemanggilan orang tua & skorsing" };
  if (poin >= 50) return { label: "Peringatan Keras", tone: "red", note: "Surat peringatan tertulis" };
  if (poin >= 25) return { label: "Perlu Perhatian", tone: "amber", note: "Pembinaan wali kelas" };
  if (poin > 10) return { label: "Cukup Baik", tone: "blue", note: "Pemantauan ringan" };
  return { label: "Baik", tone: "green", note: "Tidak ada catatan serius" };
}

export function kelasList(db: DB) {
  return Array.from(new Set([...KELAS_SISWA, ...db.students.map((s) => s.kelas)])).sort();
}

export function studentById(db: DB, id: string) {
  return db.students.find((s) => s.id === id);
}

/** Seluruh mapel yang diampu satu guru (mapel utama + mapel tambahan). */
export function mapelGuru(t: { mapel: string; mapelLain?: string[] }): string[] {
  return [t.mapel, ...(t.mapelLain ?? [])];
}

export function labelMapelGuru(t: { mapel: string; mapelLain?: string[] }): string {
  return mapelGuru(t).join(" · ");
}

export function teacherById(db: DB, id: string) {
  return db.teachers.find((t) => t.id === id);
}

export interface InfoSemester {
  label: string;
  tahunAjaran: string;
  awal: string;
  akhir: string;
}

/** Semester aktif berdasarkan tanggal (ganjil Juli–Desember, genap Januari–Juni). */
export function semesterSekarang(from: Date = new Date()): InfoSemester {
  const y = from.getFullYear();
  const m = from.getMonth(); // 0-based
  if (m >= 6) {
    return {
      label: "Semester Ganjil",
      tahunAjaran: `${y}/${y + 1}`,
      awal: `${y}-07-01`,
      akhir: `${y}-12-31`,
    };
  }
  return {
    label: "Semester Genap",
    tahunAjaran: `${y - 1}/${y}`,
    awal: `${y}-01-01`,
    akhir: `${y}-06-30`,
  };
}

export function dalamSemesterAktif(iso: string): boolean {
  const s = semesterSekarang();
  return iso >= s.awal && iso <= s.akhir;
}

export function studentTotalPoin(db: DB, studentId: string) {
  const s = semesterSekarang();
  return db.violations
    .filter((v) => v.studentId === studentId && v.tanggal >= s.awal && v.tanggal <= s.akhir)
    .reduce((sum, v) => sum + v.poin, 0);
}

export interface RekapKehadiran {
  hadir: number;
  izin: number;
  sakit: number;
  alpa: number;
  total: number;
  persen: number;
}

export function rekapSiswa(db: DB, studentId: string): RekapKehadiran {
  const s = semesterSekarang();
  const rows = db.studentAttendance.filter(
    (a) => a.studentId === studentId && a.tanggal >= s.awal && a.tanggal <= s.akhir,
  );
  const base = { hadir: 0, izin: 0, sakit: 0, alpa: 0, total: rows.length, persen: 0 };
  for (const r of rows) base[r.status] += 1;
  base.persen = rows.length ? Math.round((base.hadir / rows.length) * 100) : 100;
  return base;
}

export function rekapKelasHari(db: DB, kelas: string, tanggal: string): RekapKehadiran {
  const ids = new Set(studentsOfKelas(db, kelas).map((s) => s.id));
  const rows = db.studentAttendance.filter((a) => a.tanggal === tanggal && ids.has(a.studentId));
  const base = { hadir: 0, izin: 0, sakit: 0, alpa: 0, total: rows.length, persen: 0 };
  for (const r of rows) base[r.status] += 1;
  base.persen = rows.length ? Math.round((base.hadir / rows.length) * 100) : 0;
  return base;
}

export function studentsOfKelas(db: DB, kelas: string): Student[] {
  return db.students.filter((s) => s.kelas === kelas);
}

/** Tanggal terakhir yang memiliki data absensi (untuk rekap "terakhir"). */
export function tanggalRekapTerakhir(db: DB) {
  const dates = Array.from(new Set(db.studentAttendance.map((a) => a.tanggal))).sort();
  return dates[dates.length - 1] ?? todayISO();
}

export interface RentangTanggal {
  awal: string;
  akhir: string;
  jumlahHari: number;
}

/** Tanggal paling awal dan akhir dari kumpulan tanggal (null bila kosong). */
export function rentangTanggal(tanggal: string[]): RentangTanggal | null {
  if (!tanggal.length) return null;
  const urut = [...tanggal].sort();
  return {
    awal: urut[0],
    akhir: urut[urut.length - 1],
    jumlahHari: new Set(urut).size,
  };
}

export function datesWithData(db: DB, limit = 7) {
  const dates = Array.from(new Set(db.studentAttendance.map((a) => a.tanggal))).sort();
  return dates.slice(-limit);
}

export function uid(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}
