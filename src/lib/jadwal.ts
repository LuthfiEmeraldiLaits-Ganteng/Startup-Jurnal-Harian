import {
  GURU_SAMA, KURIKULUM, MAPEL_GURU_PARALEL, MAPEL_KIK, MAPEL_UMUM, jamMapelKejuruan,
  jurusanDariKelas,
} from "../data/mapel";
import { KELAS_JADWAL } from "../data/kelas";
import { addDays, dayOfWeek, tanggalSekolahTerakhir } from "./utils";

export const HARI_JADWAL = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat"];
/** Jam pelajaran per hari: Senin–Kamis 10 jam, Jumat 8 jam. */
export const JAM_HARI = [10, 10, 10, 10, 8];
export const JAM_KEJURUAN = 4;
/**
 * Mapel pilihan 6 jam/pekan: 2 jam sisanya dari Projek Kreatif dan Kewirausahaan
 * (2 jam/pekan). Jam kejuruan+pilihan tetap 20 agar lima guru umum per kelompok
 * masih punya kelonggaran untuk enam kelas.
 */
export const JAM_PILIHAN = 6;

/** Tanggal terakhir (<= acuan) yang jatuh pada hari jadwal tertentu, mis. "Senin". */
export function tanggalTerakhirUntukHari(hari: string, dari = tanggalSekolahTerakhir()) {
  const target = HARI_JADWAL.indexOf(hari);
  if (target < 0) return dari;
  const selisih = (((dayOfWeek(dari) - (target + 1)) % 7) + 7) % 7;
  return addDays(dari, -selisih);
}

/** Nama hari jadwal untuk sebuah tanggal, atau null saat akhir pekan. */
export function hariJadwal(tanggal: string) {
  const hariKe = dayOfWeek(tanggal);
  return hariKe >= 1 && hariKe <= 5 ? HARI_JADWAL[hariKe - 1] : null;
}

export type KategoriMapel = "umum" | "pilihan" | "kejuruan";

export interface JamWaktu {
  jam: number;
  mulai: string;
  selesai: string;
}

/** Waktu tiap jam pelajaran (1 jam = 45 menit). */
export const JAM_WAKTU: JamWaktu[] = [
  { jam: 1, mulai: "07.00", selesai: "07.45" },
  { jam: 2, mulai: "07.45", selesai: "08.30" },
  { jam: 3, mulai: "08.30", selesai: "09.15" },
  { jam: 4, mulai: "09.30", selesai: "10.15" },
  { jam: 5, mulai: "10.15", selesai: "11.00" },
  { jam: 6, mulai: "11.00", selesai: "11.45" },
  { jam: 7, mulai: "12.15", selesai: "13.00" },
  { jam: 8, mulai: "13.00", selesai: "13.45" },
  { jam: 9, mulai: "13.45", selesai: "14.30" },
  { jam: 10, mulai: "14.30", selesai: "15.15" },
];

export interface WaktuIstirahat {
  setelahJam: number;
  label: string;
  mulai: string;
  selesai: string;
}

/** Istirahat disisipkan setelah jam ke-3 dan jam ke-6. */
export const ISTIRAHAT: WaktuIstirahat[] = [
  { setelahJam: 3, label: "Istirahat", mulai: "09.15", selesai: "09.30" },
  { setelahJam: 6, label: "Istirahat (ISHOMA)", mulai: "11.45", selesai: "12.15" },
];

export interface KurikulumKelas {
  umum: string[];
  pilihan: string;
  kejuruan: string[];
}

export function kurikulumKelas(kelas: string): KurikulumKelas {
  const k = KURIKULUM[jurusanDariKelas(kelas)];
  return {
    umum: MAPEL_UMUM,
    pilihan: k?.pilihan ?? "Membuat Game",
    kejuruan: k?.kejuruan ?? KURIKULUM.RPL.kejuruan,
  };
}

export function kategoriMapel(kelas: string, mapel: string): KategoriMapel {
  const k = kurikulumKelas(kelas);
  if (k.kejuruan.includes(mapel)) return "kejuruan";
  if (k.pilihan === mapel) return "pilihan";
  return "umum";
}

/**
 * Kelas dibagi dua kelompok menurut urutan `KELAS_JADWAL` (6 kelas pertama dan 6
 * berikutnya). Tiap mapel umum punya dua guru paralel, satu untuk tiap kelompok,
 * sehingga 12 kelas tidak berebut satu guru pada jam yang sama.
 */
export function guruKelompok(kelas: string) {
  return KELAS_JADWAL.indexOf(kelas) < KELAS_JADWAL.length / 2 ? 0 : 1;
}

/**
 * Indeks guru paralel: mapel umum dan mapel di `MAPEL_GURU_PARALEL` punya
 * dua guru, satu untuk tiap kelompok 6 kelas. Mapel lain diampu satu guru.
 */
function indeksParalel(kelas: string, mapel: string) {
  const dibagi =
    kategoriMapel(kelas, mapel) === "umum" || MAPEL_GURU_PARALEL.includes(mapel);
  if (!dibagi) return 0;
  // Projek Kreatif dan Kewirausahaan dibagi ke 3 guru, 4 kelas per guru.
  if (mapel === MAPEL_KIK) {
    return Math.floor(KELAS_JADWAL.indexOf(kelas) / 4);
  }
  return guruKelompok(kelas);
}

/**
 * Kunci bentrok guru pengampu sebuah mapel di satu kelas. Mapel yang diampu guru
 * yang sama (`GURU_SAMA`) memakai kunci yang sama agar jamnya tidak bertabrakan.
 */
export function kunciGuru(kelas: string, mapel: string) {
  const grup = GURU_SAMA.find((g) => g.includes(mapel));
  return `${grup ? grup[0] : mapel}#${indeksParalel(kelas, mapel)}`;
}

/** Guru pengampu mapel untuk kelas tertentu (mapel umum memakai guru paralel). */
export function guruUntuk<T extends { mapel: string; mapelLain?: string[] }>(
  teachers: T[],
  kelas: string,
  mapel: string,
): T | undefined {
  const daftar = teachers.filter(
    (t) => t.mapel === mapel || t.mapelLain?.includes(mapel),
  );
  if (!daftar.length) return undefined;
  return daftar[Math.min(indeksParalel(kelas, mapel), daftar.length - 1)];
}

/** Bagi total jam ke sejumlah bagian, selisihnya ditaruh di bagian-bagian awal. */
function bagiRata(total: number, bagian: number) {
  const dasar = Math.floor(total / bagian);
  const lebih = total % bagian;
  return Array.from({ length: bagian }, (_, i) => dasar + (i < lebih ? 1 : 0));
}

/** Sebar total jam ke hari sesuai kapasitasnya, sedekat mungkin dengan proporsi. */
function sebar(total: number, kapasitas: number[]) {
  const hasil = kapasitas.map(() => 0);
  for (let i = 0; i < total; i += 1) {
    let pilih = 0;
    for (let h = 1; h < kapasitas.length; h += 1) {
      if ((hasil[h] + 1) / kapasitas[h] < (hasil[pilih] + 1) / kapasitas[pilih]) pilih = h;
    }
    hasil[pilih] += 1;
  }
  return hasil;
}

/** Pola umum/kejuruan untuk penyusun cadangan (tanpa koordinasi guru). */
function polaHari(kapasitas: number, jumlahKejuruan: number) {
  const pola: boolean[] = [];
  let akumulasi = Math.floor(kapasitas / 2);
  for (let jam = 0; jam < kapasitas; jam += 1) {
    akumulasi += jumlahKejuruan;
    const kejuruan = akumulasi >= kapasitas;
    if (kejuruan) akumulasi -= kapasitas;
    pola.push(!kejuruan);
  }
  return pola;
}

const TOTAL_JAM_PEKAN = JAM_HARI.reduce((a, b) => a + b, 0);
/** Jam kejuruan + pilihan per pekan untuk satu kelas. */
function kejuruanPekan(kelas: string) {
  const jam = kurikulumKelas(kelas).kejuruan.reduce(
    (total, mapel) => total + jamMapelKejuruan(mapel),
    0,
  );
  return jam + JAM_PILIHAN;
}
const KELOMPOK = KELAS_JADWAL.length / 2;

/** Jumlah jam tiap mapel dalam satu pekan untuk satu kelas (total 48 jam). */
function totalMapel(kelas: string) {
  const k = kurikulumKelas(kelas);
  const hasil: Record<string, number> = {};
  const jamUmum = TOTAL_JAM_PEKAN - kejuruanPekan(kelas);
  bagiRata(jamUmum, k.umum.length).forEach((jam, i) => { hasil[k.umum[i]] = jam; });
  k.kejuruan.forEach((m) => { hasil[m] = jamMapelKejuruan(m); });
  hasil[k.pilihan] = JAM_PILIHAN;
  return hasil;
}

/**
 * Slot kejuruan satu kelas pada satu hari. Dalam satu kelompok (6 kelas) slotnya
 * digeser sehingga setiap jam selalu ada minimal satu kelas berkejuruan, jadi
 * lima guru umum kelompok itu cukup untuk lima kelas lainnya.
 */
function slotKejuruan(kelas: string, kelasIdx: number, hariKe: number) {
  const kapasitas = JAM_HARI[hariKe];
  const dalamKelompok = kelasIdx % KELOMPOK;
  const geser = dalamKelompok + hariKe * 2;
  const jumlah = sebar(kejuruanPekan(kelas), JAM_HARI)[hariKe];
  const hasil = new Set<number>();
  for (let j = 0; j < jumlah; j += 1) {
    hasil.add((geser + j * KELOMPOK) % kapasitas);
  }
  return hasil;
}

/** PRNG deterministik agar jadwal sama setiap kali dibuka. */
function acak(seed: number) {
  let a = seed >>> 0;
  return () => {
    a += 0x6d2b79f5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Susun jadwal seluruh kelas sekaligus untuk satu pekan. Tiap slot diisi lewat
 * pencocokan kelas ↔ mapel sehingga satu guru (`kunciGuru`) hanya mengajar satu
 * kelas pada hari dan jam yang sama.
 */
export function susunPekan(seed: number): Record<string, Record<string, string[]>> | null {
  const rnd = acak(seed);
  const sisa: Record<string, Record<string, number>> = {};
  const jadwal: Record<string, Record<string, string[]>> = {};
  KELAS_JADWAL.forEach((kelas) => {
    sisa[kelas] = totalMapel(kelas);
    jadwal[kelas] = {};
  });

  for (let hariKe = 0; hariKe < HARI_JADWAL.length; hariKe += 1) {
    const hari = HARI_JADWAL[hariKe];
    const kapasitas = JAM_HARI[hariKe];
    const pola: Record<string, boolean[]> = {};
    const perHari: Record<string, Record<string, number>> = {};

    KELAS_JADWAL.forEach((kelas, ki) => {
      const kejuruan = slotKejuruan(kelas, ki, hariKe);
      pola[kelas] = Array.from({ length: kapasitas }, (_, slot) => !kejuruan.has(slot));
      perHari[kelas] = {};
    });

    const hasilHari: Record<string, string[]> = {};

    const kandidatMapel = (kelas: string, slot: number) => {
      const sebelumnya = hasilHari[kelas]?.[slot - 1];
      const umumSlot = pola[kelas][slot];
      return Object.keys(sisa[kelas])
        .filter(
          (m) =>
            sisa[kelas][m] > 0 &&
            (kategoriMapel(kelas, m) === "umum") === umumSlot &&
            (perHari[kelas][m] ?? 0) < 3,
        )
        .sort((a, b) => {
          if (a === sebelumnya && b !== sebelumnya) return 1;
          if (b === sebelumnya && a !== sebelumnya) return -1;
          return sisa[kelas][b] - sisa[kelas][a] || rnd() - 0.5;
        });
    };

    const isiSlot = (slot: number): boolean => {
      if (slot === kapasitas) return true;
      const kelasKeKunci = new Map<string, string>();
      const kunciKeKelas = new Map<string, string>();
      const kelasKeMapel = new Map<string, string>();

      const cocokkan = (kelas: string, dilihat: Set<string>): boolean => {
        for (const mapel of kandidatMapel(kelas, slot)) {
          const kunci = kunciGuru(kelas, mapel);
          if (dilihat.has(kunci)) continue;
          dilihat.add(kunci);
          const pemilik = kunciKeKelas.get(kunci);
          if (pemilik === undefined || cocokkan(pemilik, dilihat)) {
            const lama = kelasKeKunci.get(kelas);
            if (lama) kunciKeKelas.delete(lama);
            kelasKeKunci.set(kelas, kunci);
            kunciKeKelas.set(kunci, kelas);
            kelasKeMapel.set(kelas, mapel);
            return true;
          }
        }
        return false;
      };

      for (const kelas of KELAS_JADWAL) {
        if (!kelasKeKunci.has(kelas) && !cocokkan(kelas, new Set())) return false;
      }

      KELAS_JADWAL.forEach((kelas) => {
        const mapel = kelasKeMapel.get(kelas) ?? "";
        sisa[kelas][mapel] -= 1;
        perHari[kelas][mapel] = (perHari[kelas][mapel] ?? 0) + 1;
        (hasilHari[kelas] ??= [])[slot] = mapel;
      });
      return isiSlot(slot + 1);
    };

    if (!isiSlot(0)) return null;
    KELAS_JADWAL.forEach((kelas) => { jadwal[kelas][hari] = hasilHari[kelas]; });
  }

  return jadwal;
}

/** Cadangan bila penyusunan koordinatif gagal: susun per kelas tanpa koordinasi. */
function susunDasar(kelas: string): Record<string, string[]> {
  const k = kurikulumKelas(kelas);
  const sisa = totalMapel(kelas);
  const kejuruanPerHari = sebar(kejuruanPekan(kelas), JAM_HARI);
  const geser = Array.from(kelas).reduce((jumlah, huruf) => jumlah + huruf.charCodeAt(0), 0);
  const putar = (daftar: string[]) => {
    const titik = geser % daftar.length;
    return [...daftar.slice(titik), ...daftar.slice(0, titik)];
  };
  const umumUrut = putar(k.umum);
  const kejuruanUrut = putar([k.pilihan, ...k.kejuruan]);
  const pilih = (daftar: string[], terakhir: string, dipakai: Record<string, number>) => {
    const urut = daftar
      .filter((m) => (sisa[m] ?? 0) > 0)
      .sort((a, b) => (sisa[b] ?? 0) - (sisa[a] ?? 0));
    return (
      urut.find((m) => m !== terakhir && (dipakai[m] ?? 0) < 2) ??
      urut.find((m) => m !== terakhir) ??
      urut[0]
    );
  };

  const jadwal: Record<string, string[]> = {};
  HARI_JADWAL.forEach((hari, hariKe) => {
    const dipakai: Record<string, number> = {};
    const hasil: string[] = [];
    let terakhir = "";
    polaHari(JAM_HARI[hariKe], kejuruanPerHari[hariKe]).forEach((umum) => {
      const mapel = pilih(umum ? umumUrut : kejuruanUrut, terakhir, dipakai);
      hasil.push(mapel);
      sisa[mapel] -= 1;
      dipakai[mapel] = (dipakai[mapel] ?? 0) + 1;
      terakhir = mapel;
    });
    jadwal[hari] = hasil;
  });
  return jadwal;
}

let cacheJadwal: Record<string, Record<string, string[]>> | null = null;

function bangunJadwal() {
  if (cacheJadwal) return cacheJadwal;
  for (let percobaan = 0; percobaan < 80; percobaan += 1) {
    const hasil = susunPekan(20261206 + percobaan * 7919);
    if (hasil) {
      cacheJadwal = hasil;
      return hasil;
    }
  }
  cacheJadwal = Object.fromEntries(KELAS_JADWAL.map((kelas) => [kelas, susunDasar(kelas)]));
  return cacheJadwal;
}

/** Jadwal pekanan satu kelas (disusun global agar tidak ada guru yang bentrok). */
export function jadwalKelas(kelas: string): Record<string, string[]> {
  // Jadwal kelas 10 dan 11 belum disusun bersama kelas 12.
  // Kosongkan dulu agar tidak ada guru yang tampil mengajar di dua kelas sekaligus.
  if (!KELAS_JADWAL.includes(kelas)) {
    return Object.fromEntries(HARI_JADWAL.map((hari) => [hari, []]));
  }
  return bangunJadwal()[kelas] ?? susunDasar(kelas);
}
