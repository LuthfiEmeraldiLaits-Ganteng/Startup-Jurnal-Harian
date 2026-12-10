import { test, expect } from "bun:test";
import { createSeed, akunSeed } from "../src/data/seed";
import { selaraskanDB } from "../src/store";

test("migrasi sesi menambah KIK tanpa menghapus sesi lama", () => {
  const db = createSeed();
  const tanpaKik = {
    ...db,
    sessionAttendance: db.sessionAttendance.filter(
      (a) => a.mapel !== "Projek Kreatif dan Kewirausahaan",
    ),
  };

  const { db: hasil } = selaraskanDB(tanpaKik);

  expect(hasil.sessionAttendance.length).toBeGreaterThan(tanpaKik.sessionAttendance.length);
  for (const sesi of tanpaKik.sessionAttendance) {
    expect(hasil.sessionAttendance.some((x) => x.id === sesi.id)).toBe(true);
  }
  expect(hasil.sessionAttendance.some((x) => x.mapel === "Projek Kreatif dan Kewirausahaan")).toBe(true);
});

test("migrasi akun demo lama menjadi Luthfi", () => {
  const db = createSeed();
  const lama = {
    ...db,
    accounts: db.accounts
      .filter((a) => a.id === "a1" || a.id === "a2")
      .map((a) =>
        a.id === "a2"
          ? { ...a, email: "aditya@smktth.sch.id", refId: "s1" }
          : a,
      ),
  };

  const { db: hasil } = selaraskanDB(lama);
  const a2 = hasil.accounts.find((a) => a.id === "a2");
  const luthfi = db.students.find((s) => s.nama === "LUTHFI EMERALDI LAITS");

  expect(a2?.email).toBe("luthfi@smktth.sch.id");
  expect(a2?.refId).toBe(luthfi?.id);
  expect(hasil.accounts.some((a) => a.id === "a3")).toBe(true);
  expect(hasil.accounts.some((a) => a.id === "a4")).toBe(true);
  expect(hasil.accounts.some((a) => a.id === "a5")).toBe(true);
});

test("migrasi tidak menimpa akun yang sudah diubah pengguna", () => {
  const db = createSeed();
  const ubah = {
    ...db,
    accounts: db.accounts.map((a) =>
      a.id === "a2"
        ? { ...a, email: "custom@example.com", refId: "s999" }
        : a,
    ),
  };

  const { db: hasil } = selaraskanDB(ubah);
  const a2 = hasil.accounts.find((a) => a.id === "a2");

  expect(a2?.email).toBe("custom@example.com");
  expect(a2?.refId).toBe("s999");
});