import type {
  Account, DB, Journal, SessionAttendance, StatusAbsen, StatusGuru, StatusSesi,
  Student, StudentAttendance, Teacher, TeacherAttendance, Violation,
} from "../types";
import { schoolDaysBack, addDays, dayOfWeek } from "../lib/utils";
import { HARI_JADWAL, jadwalKelas } from "../lib/jadwal";
import { KELAS_SISWA } from "./kelas";
import { MAPEL_KIK } from "./mapel";
import { SISWA_PER_KELAS } from "./siswa";

function rand(seed: number) {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Guru pengampu tiap mapel. Mapel kejuruan/pilihan satu guru per mapel. Mapel
 * umum dua guru paralel (6 kelas per guru); KIK tiga guru (4 kelas per guru).
 */
const RAW_TEACHERS: Array<[string, string, string?]> = [
  ["Rini Kusumawati, S.Kom.", "Coding Web Fullstack", "XII-A"],
  ["Bagus Setiawan, S.Pd.", "Matematika", "XII-B"],
  ["Siti Nurhaliza, S.Pd.", "Bahasa Indonesia", "XII-C"],
  ["Andi Prasetyo, S.Kom.", "Jaringan Komputer", "XII-D"],
  ["Dewi Anggraini, S.Pd.", "Bahasa Inggris", "XII-E"],
  ["Hendro Wibowo, S.Pd.", "PPKn", "XII-F"],
  ["Maya Kartika, S.Ds.", "Desain Grafis", "XII-G"],
  ["Rizki Hidayat, S.Kom.", "SQL dan Database", "XII-H"],
  ["Nur Aini, S.Pd.", "Bahasa Jawa", "XII-I"],
  ["Agus Suryana, S.T.", "Teknik Otomotif", "XII-J"],
  ["Bayu Prakoso, S.Pd.", "Pemeliharaan Mesin", "XII-K"],
  ["Lestari Handayani, S.Pd.", "Kelistrikan Otomotif", "XII-L"],
  ["Fajar Nugraha, S.Kom.", "Analisis Codingan"],
  ["Intan Permatasari, S.Kom.", "Membuat Game"],
  ["Dimas Aryo, S.Kom.", "Membuat Jaringan IoT"],
  ["Rani Kusuma, S.Kom.", "Konfigurasi Router & Switch"],
  ["Sigit Prabowo, S.Kom.", "Administrasi Server"],
  ["Tika Maharani, S.Ds.", "Tipografi & Tata Letak"],
  ["Yoga Pratama, S.Ds.", "Editing Video"],
  ["Wulan Sari, S.Ds.", "Fotografi & Videografi"],
  ["Ari Wibowo, S.T.", "Sepeda Motor Listrik"],
  ["Sri Wahyuni, S.Pd.", "PPKn"],
  ["Ahmad Fauzi, S.Pd.", "Bahasa Indonesia"],
  ["Ratna Dewi, S.Pd.", "Bahasa Inggris"],
  ["Joko Susilo, S.Pd.", "Matematika"],
  ["Slamet Riyadi, S.Pd.", "Bahasa Jawa"],
  ["Nadia Rahmawati, S.E.", MAPEL_KIK],
  ["Budi Santoso, S.E.", MAPEL_KIK],
];

/** Satu ketua jurusan untuk tiap jurusan kejuruan, memakai id guru. */
export const KETUA_JURUSAN: Record<string, string> = {
  RPL: "t1",
  TJKT: "t4",
  DKV: "t7",
  TKR: "t10",
};

const JURUSAN_KETUA: Record<string, string> = Object.fromEntries(
  Object.entries(KETUA_JURUSAN).map(([jurusan, id]) => [id, jurusan]),
);

/** Mapel tambahan di luar `mapel` utama, dipetakan menurut id guru. */
export const MAPEL_TAMBAHAN_GURU: Record<string, string[]> = {
  t1: [MAPEL_KIK],
};

/** Daftar guru bawaan (dipakai seed dan untuk melengkapi data tersimpan). */
export function guruSeed(): Teacher[] {
  return RAW_TEACHERS.map(([nama, mapel, waliKelas], i) => ({
    id: `t${i + 1}`,
    nip: `1987${String(10020 + i * 7)}`,
    nama,
    mapel,
    mapelLain: MAPEL_TAMBAHAN_GURU[`t${i + 1}`],
    waliKelas,
    ketuaJurusan: JURUSAN_KETUA[`t${i + 1}`],
  }));
}

export const JENIS_RINGAN = [
  "Terlambat masuk kelas",
  "Tidak mengerjakan tugas",
  "Atribut seragam tidak lengkap",
  "Ribut di dalam kelas",
  "Membuang sampah sembarangan",
  "Menggunakan HP saat pembelajaran",
  "Tidak mengikuti upacara",
];

export const JENIS_BERAT = [
  "Membolos / tidak masuk tanpa izin",
  "Merokok di lingkungan sekolah",
  "Berkelahi dengan siswa lain",
  "Merusak fasilitas sekolah",
  "Mencuri barang milik orang lain",
  "Membawa senjata tajam",
  "Mengakses konten terlarang",
];

export const POIN_JENIS: Record<string, number> = {
  "Terlambat masuk kelas": 5,
  "Tidak mengerjakan tugas": 5,
  "Atribut seragam tidak lengkap": 5,
  "Ribut di dalam kelas": 10,
  "Membuang sampah sembarangan": 10,
  "Menggunakan HP saat pembelajaran": 15,
  "Tidak mengikuti upacara": 10,
  "Membolos / tidak masuk tanpa izin": 25,
  "Merokok di lingkungan sekolah": 50,
  "Berkelahi dengan siswa lain": 50,
  "Merusak fasilitas sekolah": 75,
  "Mencuri barang milik orang lain": 100,
  "Membawa senjata tajam": 100,
  "Mengakses konten terlarang": 75,
};


export function akunSeed(students?: Student[]): Account[] {
  const idSiswa = (nama: string, cadangan: string) =>
    students?.find((s) => s.nama === nama)?.id ?? cadangan;
  return [
    { id: "a1", email: "rini@smktth.sch.id", password: "guru123", role: "guru", refId: "t1" },
    { id: "a2", email: "luthfi@smktth.sch.id", password: "murid123", role: "murid", refId: idSiswa("LUTHFI EMERALDI LAITS", "s73") },
    { id: "a3", email: "hidayat@smktth.sch.id", password: "murid123", role: "murid", refId: idSiswa("HIDAYAT NUR WAHID", "s71") },
    { id: "a4", email: "jasonnie@smktth.sch.id", password: "murid123", role: "murid", refId: idSiswa("JASONNIE GRACE CHRISTIAN.JR", "s72") },
    { id: "a5", email: "nathanael@smktth.sch.id", password: "murid123", role: "murid", refId: idSiswa("NATHANAEL PUTRA PRASETYA", "s79") },
  ];
}

export function createSeed(): DB {
  const students: Student[] = [];
  let nomor = 0;
  for (const kelas of KELAS_SISWA) {
    const daftar = SISWA_PER_KELAS[kelas] ?? [];
    for (const [posisi, { nama, gender }] of daftar.entries()) {
      students.push({
        id: `s${nomor + 1}`,
        nis: `2425${String(1001 + nomor)}`,
        nama,
        kelas,
        gender,
        noAbsen: posisi + 1,
      });
      nomor += 1;
    }
  }

  const teachers = guruSeed();

  const accounts = akunSeed(students);

  const days = schoolDaysBack(9);
  const studentAttendance: StudentAttendance[] = [];
  const catatanAbsen: Record<StatusAbsen, string[]> = {
    hadir: [],
    izin: ["Acara keluarga", "Keperluan administrasi", "Mengikuti lomba"],
    sakit: ["Demam", "Sakit kepala", "Surat dokter"],
    alpa: ["Tanpa keterangan", "Belum ada konfirmasi orang tua", "Tidak ada kabar"],
  };

  days.forEach((tanggal, di) => {
    students.forEach((s, si) => {
      const r = rand(di * 41 + si * 13 + 7);
      let status: StatusAbsen = "hadir";
      if (r > 0.965) status = "alpa";
      else if (r > 0.935) status = "sakit";
      else if (r > 0.89) status = "izin";
      const pool = catatanAbsen[status];
      studentAttendance.push({
        id: `sa-${tanggal}-${s.id}`,
        tanggal,
        studentId: s.id,
        status,
        catatan: pool.length ? pool[Math.floor(rand(si + di * 3) * pool.length)] : undefined,
      });
    });
  });

  const teacherAttendance: TeacherAttendance[] = [];
  const statusGuruPool: StatusGuru[] = [
    "hadir", "hadir", "hadir", "hadir", "hadir", "tugas_luar", "izin", "sakit",
  ];
  days.forEach((tanggal, di) => {
    teachers.forEach((t, ti) => {
      const r = rand(di * 23 + ti * 17 + 3);
      let status: StatusGuru = "hadir";
      if (r > 0.88) status = statusGuruPool[Math.floor(r * statusGuruPool.length) % statusGuruPool.length];
      const catatan =
        status === "izin" ? "Izin keperluan keluarga"
        : status === "sakit" ? "Surat keterangan dokter"
        : status === "tugas_luar" ? "Pendampingan lomba siswa"
        : undefined;
      teacherAttendance.push({
        id: `ta-${tanggal}-${t.id}`,
        tanggal,
        teacherId: t.id,
        status,
        catatan,
      });
    });
  });

  // Absensi per jam pelajaran mengikuti jadwal, untuk kelas RPL A (2 hari terakhir).
  const sessionAttendance: SessionAttendance[] = [];
  const siswaRplA = students.filter((s) => s.kelas === "XII-A");
  const catatanSesi: Partial<Record<StatusSesi, string[]>> = {
    terlambat: ["Terlambat 10 menit", "Terlambat 15 menit, sudah ditegur"],
    izin: ["Keperluan keluarga", "Mengikuti lomba"],
    sakit: ["Demam", "Surat dokter"],
    alpa: ["Tanpa keterangan", "Tidak ada konfirmasi orang tua"],
  };

  days.slice(-2).forEach((tanggal, di) => {
    const hari = HARI_JADWAL[dayOfWeek(tanggal) - 1];
    const jadwalHari = hari ? jadwalKelas("XII-A")[hari] ?? [] : [];
    jadwalHari.slice(0, 8).forEach((mapel, jam) => {
      siswaRplA.forEach((s, si) => {
        const r = rand(di * 31 + jam * 17 + si * 5 + 3);
        let status: StatusSesi = "hadir";
        if (r > 0.97) status = "alpa";
        else if (r > 0.94) status = "sakit";
        else if (r > 0.91) status = "izin";
        else if (r > 0.85) status = "terlambat";
        const pool = catatanSesi[status];
        sessionAttendance.push({
          id: `ss-${tanggal}-${jam + 1}-${s.id}`,
          tanggal,
          kelas: "XII-A",
          jamKe: String(jam + 1),
          mapel,
          studentId: s.id,
          status,
          catatan: pool?.length ? pool[Math.floor(rand(si + jam) * pool.length)] : undefined,
        });
      });
    });
  });

  const journalDates = days.slice(-3);
  const journals: Journal[] = [
    {
      id: "j1",
      tanggal: journalDates[2],
      jamKe: "1 - 2",
      kelas: "XII-A",
      mapel: "Coding Web Fullstack",
      materi: "Algoritma dan pemrograman dasar",
      kegiatan: "Praktik menulis pseudocode sederhana, diskusi kelompok 4 orang, lalu presentasi alur program.",
      catatan: "3 siswa belum menyelesaikan latihan, diberi tugas tambahan.",
      hadir: 28,
      jumlah: 30,
      teacherId: "t1",
    },
    {
      id: "j2",
      tanggal: journalDates[2],
      jamKe: "3 - 4",
      kelas: "XII-D",
      mapel: "Jaringan Komputer",
      materi: "Konfigurasi VLAN pada switch",
      kegiatan: "Demonstrasi konfigurasi VLAN, siswa melakukan praktik berpasangan di lab jaringan.",
      catatan: "Lab jaringan 2 unit switch dipinjam kegiatan lain.",
      hadir: 29,
      jumlah: 30,
      teacherId: "t4",
    },
    {
      id: "j3",
      tanggal: journalDates[1],
      jamKe: "1 - 2",
      kelas: "XII-B",
      mapel: "Matematika",
      materi: "Barisan dan deret aritmetika",
      kegiatan: "Penjelasan rumus, latihan soal bertingkat, lalu pembahasan bersama di papan tulis.",
      hadir: 27,
      jumlah: 30,
      teacherId: "t2",
    },
    {
      id: "j4",
      tanggal: journalDates[1],
      jamKe: "5 - 6",
      kelas: "XII-G",
      mapel: "Desain Grafis",
      materi: "Prinsip tata letak dan tipografi",
      kegiatan: "Studi kasus poster sekolah, siswa membuat sketsa tata letak di kertas kerja.",
      hadir: 29,
      jumlah: 30,
      teacherId: "t7",
    },
    {
      id: "j5",
      tanggal: journalDates[0],
      jamKe: "3 - 4",
      kelas: "XII-J",
      mapel: "Teknik Otomotif",
      materi: "Identifikasi komponen mesin bensin",
      kegiatan: "Demonstrasi pembongkaran komponen, siswa mengidentifikasi bagian mesin secara berkelompok.",
      catatan: "Kelas cukup kondusif, 2 siswa perlu pendampingan tambahan.",
      hadir: 28,
      jumlah: 30,
      teacherId: "t10",
    },
  ];

  const d = days[days.length - 1];
  const violations: Violation[] = [
    {
      id: "v1",
      studentId: "s1",
      tanggal: addDays(d, -1),
      kategori: "ringan",
      jenis: "Terlambat masuk kelas",
      poin: 5,
      tindakLanjut: "Teguran lisan oleh wali kelas",
      keterangan: "Datang pukul 07.20, gerbang sudah ditutup.",
      teacherId: "t1",
    },
    {
      id: "v2",
      studentId: "s1",
      tanggal: addDays(d, -4),
      kategori: "ringan",
      jenis: "Atribut seragam tidak lengkap",
      poin: 5,
      tindakLanjut: "Diingatkan dan melengkapi atribut",
      keterangan: "Tidak memakai dasi saat upacara.",
      teacherId: "t3",
    },
    {
      id: "v3",
      studentId: "s34",
      tanggal: addDays(d, -3),
      kategori: "berat",
      jenis: "Membolos / tidak masuk tanpa izin",
      poin: 25,
      tindakLanjut: "Orang tua dipanggil, surat pernyataan",
      keterangan: "Tidak masuk 2 hari tanpa keterangan.",
      teacherId: "t2",
    },
    {
      id: "v4",
      studentId: "s67",
      tanggal: addDays(d, -2),
      kategori: "berat",
      jenis: "Merokok di lingkungan sekolah",
      poin: 50,
      tindakLanjut: "Surat peringatan I dan pembinaan BK",
      keterangan: "Kedapatan di belakang kantin saat jam istirahat.",
      teacherId: "t5",
    },
    {
      id: "v5",
      studentId: "s95",
      tanggal: addDays(d, -2),
      kategori: "ringan",
      jenis: "Ribut di dalam kelas",
      poin: 10,
      tindakLanjut: "Dipindahkan tempat duduk",
      teacherId: "t3",
    },
    {
      id: "v6",
      studentId: "s128",
      tanggal: addDays(d, -5),
      kategori: "ringan",
      jenis: "Menggunakan HP saat pembelajaran",
      poin: 15,
      tindakLanjut: "HP dititipkan sampai pulang sekolah",
      teacherId: "t7",
    },
    {
      id: "v7",
      studentId: "s176",
      tanggal: addDays(d, -6),
      kategori: "berat",
      jenis: "Berkelahi dengan siswa lain",
      poin: 50,
      tindakLanjut: "Pemanggilan orang tua & konseling BK",
      keterangan: "Perselisihan setelah jam olahraga.",
      teacherId: "t6",
    },
    {
      id: "v8",
      studentId: "s212",
      tanggal: addDays(d, -3),
      kategori: "ringan",
      jenis: "Tidak mengerjakan tugas",
      poin: 5,
      tindakLanjut: "Tugas susulan minggu depan",
      teacherId: "t8",
    },
    {
      id: "v9",
      studentId: "s284",
      tanggal: addDays(d, -4),
      kategori: "berat",
      jenis: "Merusak fasilitas sekolah",
      poin: 75,
      tindakLanjut: "Wajib mengganti & skorsing 3 hari",
      keterangan: "Merusak kursi di ruang kelas.",
      teacherId: "t11",
    },
    {
      id: "v10",
      studentId: "s318",
      tanggal: addDays(d, -5),
      kategori: "ringan",
      jenis: "Tidak mengikuti upacara",
      poin: 10,
      tindakLanjut: "Pembinaan oleh wali kelas",
      teacherId: "t10",
    },
  ];

  return {
    students,
    teachers,
    accounts,
    studentAttendance,
    sessionAttendance,
    teacherAttendance,
    journals,
    violations,
  };
}
