export const MAPEL_UMUM = [
  "PPKn",
  "Bahasa Indonesia",
  "Bahasa Inggris",
  "Matematika",
  "Bahasa Jawa",
];

/** Nama resmi mapel kewirausahaan SMK (sebelumnya ditulis "KIK (Kewirausahaan)"). */
export const MAPEL_KIK = "Projek Kreatif dan Kewirausahaan";

/** Nama mapel lama yang masih bisa tersimpan di data pengguna. */
export const MAPEL_LAMA: Record<string, string> = {
  "KIK (Kewirausahaan)": MAPEL_KIK,
};

/** Jam per pekan untuk mapel kejuruan yang tidak memakai 4 jam bawaan. */
export const JAM_MAPEL: Record<string, number> = {
  [MAPEL_KIK]: 2,
};

/** Jam per pekan satu mapel kejuruan (bawaan 4 jam). */
export function jamMapelKejuruan(mapel: string) {
  return JAM_MAPEL[mapel] ?? 4;
}

export interface KurikulumJurusan {
  jurusan: string;
  pilihan: string;
  kejuruan: string[];
}

export const KURIKULUM: Record<string, KurikulumJurusan> = {
  RPL: {
    jurusan: "RPL",
    pilihan: "Membuat Game",
    kejuruan: [
      "Coding Web Fullstack",
      "Analisis Codingan",
      "SQL dan Database",
      MAPEL_KIK,
    ],
  },
  TJKT: {
    jurusan: "TJKT",
    pilihan: "Membuat Jaringan IoT",
    kejuruan: [
      "Jaringan Komputer",
      "Konfigurasi Router & Switch",
      "Administrasi Server",
      MAPEL_KIK,
    ],
  },
  DKV: {
    jurusan: "DKV",
    pilihan: "Fotografi & Videografi",
    kejuruan: [
      "Desain Grafis",
      "Tipografi & Tata Letak",
      "Editing Video",
      MAPEL_KIK,
    ],
  },
  TKR: {
    jurusan: "TKR",
    pilihan: "Sepeda Motor Listrik",
    kejuruan: [
      "Teknik Otomotif",
      "Pemeliharaan Mesin",
      "Kelistrikan Otomotif",
      MAPEL_KIK,
    ],
  },
};

/**
 * Mapel yang diampu guru yang sama. Dipakai penyusun jadwal agar jam mengajar
 * guru tersebut tidak pernah bertabrakan walau nama mapelnya berbeda.
 */
export const GURU_SAMA: string[][] = [
  ["Coding Web Fullstack", MAPEL_KIK],
];

/**
 * Mapel yang dibagi paralel walau bukan mapel umum. Projek Kreatif dan
 * Kewirausahaan diampu tiga guru, 4 kelas per guru.
 */
export const MAPEL_GURU_PARALEL = [MAPEL_KIK];

/** Huruf kelas menentukan jurusan. Semua angkatan memakai urutan yang sama. */
const JURUSAN_PER_HURUF: Record<string, string> = {
  A: "RPL", B: "RPL", C: "RPL",
  D: "TJKT", E: "TJKT", F: "TJKT",
  G: "DKV", H: "DKV", I: "DKV",
  J: "TKR", K: "TKR", L: "TKR", M: "TKR", N: "TKR",
};

export function jurusanDariKelas(kelas: string) {
  const huruf = kelas.split("-")[1];
  return huruf ? JURUSAN_PER_HURUF[huruf] ?? "" : "";
}

/** Mapel yang dipelajari satu kelas: umum + pilihan + kejuruan sesuai jurusan. */
export function mapelKelas(kelas: string): string[] {
  const k = KURIKULUM[jurusanDariKelas(kelas)];
  if (!k) return [...MAPEL_UMUM];
  return [...MAPEL_UMUM, k.pilihan, ...k.kejuruan];
}
