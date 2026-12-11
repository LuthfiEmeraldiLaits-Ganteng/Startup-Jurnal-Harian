export type Role = "guru" | "murid";

export type StatusAbsen = "hadir" | "izin" | "sakit" | "alpa";
export type StatusGuru = "hadir" | "izin" | "sakit" | "tugas_luar";
export type Kategori = "ringan" | "berat";
export type StatusSesi = "hadir" | "terlambat" | "izin" | "sakit" | "alpa";

export interface Student {
  id: string;
  nis: string;
  nama: string;
  kelas: string;
  gender: "L" | "P";
  noAbsen: number;
}

export interface Teacher {
  id: string;
  nip: string;
  nama: string;
  mapel: string;
  /** Mapel tambahan yang juga diampu guru ini (mis. kewirausahaan Bu Rini). */
  mapelLain?: string[];
  waliKelas?: string;
  /** Jurusan yang dipimpin guru ini, mis. "RPL". Hanya untuk guru kejuruan. */
  ketuaJurusan?: string;
}

export interface Account {
  id: string;
  email: string;
  password: string;
  role: Role;
  refId: string;
}

export interface StudentAttendance {
  id: string;
  tanggal: string;
  studentId: string;
  status: StatusAbsen;
  catatan?: string;
}

export interface TeacherAttendance {
  id: string;
  tanggal: string;
  teacherId: string;
  status: StatusGuru;
  catatan?: string;
}

export interface SessionAttendance {
  id: string;
  tanggal: string;
  kelas: string;
  jamKe: string;
  mapel: string;
  studentId: string;
  status: StatusSesi;
  catatan?: string;
}

export interface Journal {
  id: string;
  tanggal: string;
  jamKe: string;
  kelas: string;
  mapel: string;
  materi: string;
  kegiatan: string;
  catatan?: string;
  hadir: number;
  jumlah: number;
  teacherId: string;
}

export interface Violation {
  id: string;
  studentId: string;
  tanggal: string;
  kategori: Kategori;
  jenis: string;
  poin: number;
  tindakLanjut: string;
  keterangan?: string;
  teacherId: string;
}

export interface DB {
  students: Student[];
  teachers: Teacher[];
  accounts: Account[];
  studentAttendance: StudentAttendance[];
  sessionAttendance: SessionAttendance[];
  teacherAttendance: TeacherAttendance[];
  journals: Journal[];
  violations: Violation[];
}

export interface Session {
  accountId: string;
}
