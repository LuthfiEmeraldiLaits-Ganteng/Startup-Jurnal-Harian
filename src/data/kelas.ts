/** Struktur jurusan: 4 jurusan, masing-masing 3 kelas (30 murid per kelas). */
export const JURUSAN: Array<{ nama: string; huruf: string[] }> = [
  { nama: "RPL", huruf: ["A", "B", "C"] },
  { nama: "TJKT", huruf: ["D", "E", "F"] },
  { nama: "DKV", huruf: ["G", "H", "I"] },
  { nama: "TKR", huruf: ["J", "K", "L"] },
];

export const KELAS_LIST: string[] = JURUSAN.flatMap((j) =>
  j.huruf.map((h) => `${j.nama} ${h}`),
);

export const MURID_PER_KELAS = 30;
