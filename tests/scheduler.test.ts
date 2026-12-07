import { test, expect } from "bun:test";
import { KELAS_LIST } from "../src/data/kelas";
import { jadwalKelas } from "../src/lib/jadwal";
import { guruUntuk } from "../src/lib/jadwal";
import { guruSeed } from "../src/data/seed";

const HARI = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat"];

test("setiap kelas memiliki 48 jam pelajaran", () => {
  for (const kelas of KELAS_LIST) {
    const jadwal = jadwalKelas(kelas);
    const total = Object.values(jadwal).flat().length;
    expect(total).toBe(48);
  }
});

test("tidak ada guru yang bentrok pada hari dan jam yang sama", () => {
  const teachers = guruSeed();
  for (const hari of HARI) {
    const maxJam = hari === "Jumat" ? 8 : 10;
    for (let jam = 0; jam < maxJam; jam += 1) {
      const terpakai = new Set<string>();
      for (const kelas of KELAS_LIST) {
        const mapel = jadwalKelas(kelas)[hari]?.[jam];
        if (!mapel) continue;
        const guru = guruUntuk(teachers, kelas, mapel);
        const kunci = guru?.id ?? mapel;
        expect(terpakai.has(kunci)).toBe(false);
        terpakai.add(kunci);
      }
    }
  }
});