import { SISWA_PER_KELAS } from "./siswa";

/** Kelas 12: satu-satunya kelas yang punya jadwal terkoordinasi. */
export const KELAS_JADWAL: string[] = [
  "XII-A",
  "XII-B",
  "XII-C",
  "XII-D",
  "XII-E",
  "XII-F",
  "XII-G",
  "XII-H",
  "XII-I",
  "XII-J",
  "XII-K",
  "XII-L",
];

/**
 * Semua kelas dari roster Excel. Urutan mengikuti kunci `SISWA_PER_KELAS`
 * (XII dulu) agar ID siswa kelas 12 tetap stabil.
 */
export const KELAS_SISWA: string[] = Object.keys(SISWA_PER_KELAS);
