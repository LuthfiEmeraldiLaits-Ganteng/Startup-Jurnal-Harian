import {
  createContext, useCallback, useContext, useEffect, useMemo, useRef, useState,
  type ReactNode,
} from "react";
import type {
  DB, Journal, Session, StatusAbsen, StatusGuru, StatusSesi, Violation,
} from "./types";
import { MAPEL_TAMBAHAN_GURU, akunSeed, createSeed, guruSeed } from "./data/seed";
import { KELAS_SISWA } from "./data/kelas";
import { MAPEL_KIK, MAPEL_LAMA } from "./data/mapel";
import { hariJadwal, jadwalKelas } from "./lib/jadwal";
import { idbGet, idbSet } from "./lib/idb";

/**
 * Database v12 memakai roster Excel. Data v11 dibaca sekali karena roster dan
 * ID-nya sama. Kunci yang lebih lama tidak dibaca karena ID siswa berbeda.
 */
const DB_KEY = "smktth-jurnal-db-v12";
const DB_KEY_SEBELUMNYA = "smktth-jurnal-db-v11";
const DB_UPDATED_KEY = "smktth-jurnal-updated-at";

/** Isian awal form jurnal saat dibuat dari satu jam pada jadwal kelas. */
export interface JournalDraft {
  tanggal: string;
  kelas: string;
  mapel: string;
  jamKe: string;
  jamSesi: string;
  guruPengampu?: string;
}
const SESSION_KEY = "smktth-jurnal-session-v1";

function parseDB(raw: string | null): DB | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown> | null;
    if (!parsed || typeof parsed !== "object") return null;
    if (!Array.isArray(parsed.students) || parsed.students.length === 0) return null;
    return {
      students: parsed.students,
      teachers: Array.isArray(parsed.teachers) ? parsed.teachers : [],
      accounts: Array.isArray(parsed.accounts) ? parsed.accounts : [],
      studentAttendance: Array.isArray(parsed.studentAttendance) ? parsed.studentAttendance : [],
      sessionAttendance: Array.isArray(parsed.sessionAttendance) ? parsed.sessionAttendance : [],
      teacherAttendance: Array.isArray(parsed.teacherAttendance) ? parsed.teacherAttendance : [],
      journals: Array.isArray(parsed.journals) ? parsed.journals : [],
      violations: Array.isArray(parsed.violations) ? parsed.violations : [],
    } as DB;
  } catch {
    return null;
  }
}

function selaraskanSesiJadwal(db: DB): { db: DB; diubah: number } {
  let diubah = 0;
  const sessionAttendance = db.sessionAttendance.map((a) => {
    const hari = hariJadwal(a.tanggal);
    const mapelJadwal = hari ? jadwalKelas(a.kelas)[hari]?.[Number(a.jamKe) - 1] : undefined;
    if (!mapelJadwal || mapelJadwal === a.mapel) return a;
    diubah += 1;
    return { ...a, mapel: mapelJadwal };
  });

  // Tambah sesi jam pelajaran yang belum tercatat (mis. KIK) untuk tanggal/kelas
  // yang sudah memiliki data sesi, tanpa menimpa data yang sudah ada.
  const kunciAda = new Set(
    sessionAttendance.map((a) => `${a.tanggal}|${a.kelas}|${a.jamKe}|${a.studentId}`),
  );
  const grup = new Set(sessionAttendance.map((a) => `${a.tanggal}|${a.kelas}`));
  const tambahan: DB["sessionAttendance"] = [];
  for (const g of grup) {
    const [tanggal, ...kelasParts] = g.split("|");
    const kelas = kelasParts.join("|");
    const hari = hariJadwal(tanggal);
    if (!hari) continue;
    const jadwalHari = jadwalKelas(kelas)[hari];
    if (!jadwalHari) continue;
    const siswa = db.students.filter((s) => s.kelas === kelas);
    jadwalHari.forEach((mapel, idx) => {
      if (mapel !== MAPEL_KIK) return;
      const jamKe = String(idx + 1);
      for (const s of siswa) {
        const kunci = `${tanggal}|${kelas}|${jamKe}|${s.id}`;
        if (kunciAda.has(kunci)) continue;
        kunciAda.add(kunci);
        tambahan.push({
          id: `ss-${tanggal}-${jamKe}-${s.id}`,
          tanggal,
          kelas,
          jamKe,
          mapel,
          studentId: s.id,
          status: "hadir",
        });
      }
    });
  }
  if (tambahan.length) {
    sessionAttendance.push(...tambahan);
    diubah += tambahan.length;
  }

  return diubah ? { db: { ...db, sessionAttendance }, diubah } : { db, diubah };
}

/** Nama mapel yang berubah (mis. KIK) diselaraskan di guru dan jurnal tersimpan. */
function selaraskanNamaMapel(db: DB): { db: DB; diubah: number } {
  let diubah = 0;
  const teachers = db.teachers.map((t) => {
    const mapel = MAPEL_LAMA[t.mapel] ?? t.mapel;
    const lain = (t.mapelLain ?? []).map((m) => MAPEL_LAMA[m] ?? m);
    const berubah =
      mapel !== t.mapel || lain.some((m, i) => m !== t.mapelLain?.[i]);
    if (!berubah) return t;
    diubah += 1;
    return { ...t, mapel, mapelLain: [...new Set(lain)] };
  });
  const journals = db.journals.map((j) => {
    const mapel = MAPEL_LAMA[j.mapel] ?? j.mapel;
    if (mapel === j.mapel) return j;
    diubah += 1;
    return { ...j, mapel };
  });
  return diubah ? { db: { ...db, teachers, journals }, diubah } : { db, diubah };
}

/**
 * Guru lama ikut mendapat mapel tambahan terbaru, dan guru baru (mis. guru
 * kewirausahaan paralel) ditambahkan, tanpa kehilangan data lain.
 */
function selaraskanGuru(db: DB): { db: DB; diubah: number } {
  let diubah = 0;
  const seed = guruSeed();
  const idSeed = new Set(seed.map((g) => g.id));
  const seedById = new Map(seed.map((g) => [g.id, g]));
  const teachers = db.teachers
    .filter((t) => idSeed.has(t.id))
    .map((t) => {
      let next = t;
      const tambahan = MAPEL_TAMBAHAN_GURU[t.id];
      if (tambahan?.length) {
        const ada = new Set(next.mapelLain ?? []);
        const kurang = tambahan.filter((m) => !ada.has(m));
        if (kurang.length) {
          diubah += 1;
          next = { ...next, mapelLain: [...(next.mapelLain ?? []), ...kurang] };
        }
      }
      const ketua = seedById.get(t.id)?.ketuaJurusan;
      if (ketua && next.ketuaJurusan !== ketua) {
        diubah += 1;
        next = { ...next, ketuaJurusan: ketua };
      }
      return next;
    });
  if (teachers.length !== db.teachers.length) diubah += 1;
  const ada = new Set(teachers.map((t) => t.id));
  for (const guru of seed) {
    if (ada.has(guru.id)) continue;
    teachers.push(guru);
    diubah += 1;
  }
  return diubah ? { db: { ...db, teachers }, diubah } : { db, diubah };
}

function selaraskanAkun(db: DB): { db: DB; diubah: number } {
  let diubah = 0;
  const accounts = [...db.accounts];
  const ada = new Set(accounts.map((a) => a.id));

  // Migrasi akun demo lama (Aditya) ke Luthfi hanya jika masih akun demo asli.
  const akunLama = accounts.find((a) => a.id === "a2");
  const luthfi = db.students.find((s) => s.nama === "LUTHFI EMERALDI LAITS");
  if (akunLama && akunLama.email === "aditya@smktth.sch.id" && akunLama.refId === "s1") {
    akunLama.email = "luthfi@smktth.sch.id";
    akunLama.refId = luthfi?.id ?? akunLama.refId;
    diubah += 1;
  }
  if (!ada.has("a2")) {
    const baru = akunSeed(db.students).find((a) => a.id === "a2");
    if (baru) {
      accounts.push(baru);
      diubah += 1;
    }
  }

  // Tambah akun demo baru tanpa menimpa akun yang sudah ada.
  for (const a of akunSeed(db.students)) {
    if (a.id === "a2" || ada.has(a.id)) continue;
    accounts.push(a);
    diubah += 1;
  }

  return diubah ? { db: { ...db, accounts }, diubah } : { db, diubah };
}

export function selaraskanDB(db: DB): { db: DB; diubah: number } {
  const nama = selaraskanNamaMapel(db);
  const guru = selaraskanGuru(nama.db);
  const akun = selaraskanAkun(guru.db);
  const sesi = selaraskanSesiJadwal(akun.db);
  return { db: sesi.db, diubah: nama.diubah + guru.diubah + akun.diubah + sesi.diubah };
}

function loadDB(): DB {
  const tersimpan = parseDB(localStorage.getItem(DB_KEY));
  if (tersimpan) {
    const { db, diubah } = selaraskanDB(tersimpan);
    if (diubah) localStorage.setItem(DB_KEY, JSON.stringify(db));
    if (!localStorage.getItem(DB_UPDATED_KEY)) localStorage.setItem(DB_UPDATED_KEY, String(Date.now()));
    return db;
  }

  const sebelumnya = parseDB(localStorage.getItem(DB_KEY_SEBELUMNYA));
  const kelasLama = new Set(sebelumnya?.students.map((s) => s.kelas) ?? []);
  const rosterSama = kelasLama.size === KELAS_SISWA.length
    && KELAS_SISWA.every((kelas) => kelasLama.has(kelas));
  if (sebelumnya && rosterSama) {
    const { db } = selaraskanDB(sebelumnya);
    localStorage.setItem(DB_KEY, JSON.stringify(db));
    localStorage.setItem(DB_UPDATED_KEY, String(Date.now()));
    return db;
  }

  const fresh = createSeed();
  localStorage.setItem(DB_KEY, JSON.stringify(fresh));
  localStorage.setItem(DB_UPDATED_KEY, String(Date.now()));
  return fresh;
}

function loadSession(): Session | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
}

interface StoreValue {
  db: DB;
  session: Session | null;
  currentAccount: DB["accounts"][number] | null;
  guru: DB["teachers"][number] | null;
  murid: DB["students"][number] | null;
  login: (email: string, password: string) => string | null;
  loginAs: (email: string) => void;
  logout: () => void;
  resetData: () => void;
  saveStudentAttendance: (
    tanggal: string,
    rows: Array<{ studentId: string; status: StatusAbsen; catatan?: string }>,
  ) => void;
  saveTeacherAttendance: (
    tanggal: string,
    rows: Array<{ teacherId: string; status: StatusGuru; catatan?: string }>,
  ) => void;
  saveSessionAttendance: (
    tanggal: string,
    kelas: string,
    jamKe: string,
    mapel: string,
    rows: Array<{ studentId: string; status: StatusSesi; catatan?: string }>,
  ) => void;
  journalDraft: JournalDraft | null;
  buatJurnalDariJadwal: (draft: JournalDraft) => void;
  selesaikanJournalDraft: () => void;
  addJournal: (journal: Journal) => void;
  deleteJournal: (id: string) => void;
  addViolation: (violation: Violation) => void;
  deleteViolation: (id: string) => void;
  toast: { message: string; tone: "success" | "error" } | null;
  notify: (message: string, tone?: "success" | "error") => void;
}

const StoreContext = createContext<StoreValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [db, setDb] = useState<DB>(() => loadDB());
  const [session, setSession] = useState<Session | null>(() => loadSession());
  const [toast, setToast] = useState<StoreValue["toast"]>(null);
  const [journalDraft, setJournalDraft] = useState<JournalDraft | null>(null);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
  }, [db]);

  // Sinkronisasi IndexedDB: muat data yang lebih baru saat aplikasi dibuka.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const record = await idbGet<{ db: DB; updatedAt: number }>("db");
      if (cancelled || !record?.db) return;
      const localUpdatedAt = Number(localStorage.getItem(DB_UPDATED_KEY) || 0);
      if (record.updatedAt > localUpdatedAt) {
        setDb(record.db);
        localStorage.setItem(DB_KEY, JSON.stringify(record.db));
        localStorage.setItem(DB_UPDATED_KEY, String(record.updatedAt));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Sinkronisasi IndexedDB: simpan snapshot terbaru setiap data berubah.
  useEffect(() => {
    const updatedAt = Date.now();
    localStorage.setItem(DB_UPDATED_KEY, String(updatedAt));
    void idbSet("db", { db, updatedAt });
  }, [db]);

  useEffect(() => {
    if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    else localStorage.removeItem(SESSION_KEY);
  }, [session]);

  const notify = useCallback((message: string, tone: "success" | "error" = "success") => {
    setToast({ message, tone });
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  const login = useCallback(
    (email: string, password: string) => {
      const account = db.accounts.find(
        (a) => a.email.toLowerCase() === email.trim().toLowerCase(),
      );
      if (!account) return "Email tidak terdaftar. Gunakan akun demo di bawah.";
      if (account.password !== password) return "Kata sandi salah. Periksa kembali.";
      setSession({ accountId: account.id });
      return null;
    },
    [db.accounts],
  );

  const loginAs = useCallback(
    (email: string) => {
      const account = db.accounts.find((a) => a.email === email);
      if (account) setSession({ accountId: account.id });
    },
    [db.accounts],
  );

  const logout = useCallback(() => setSession(null), []);

  const resetData = useCallback(() => {
    const fresh = createSeed();
    setDb(fresh);
    notify("Data demo dikembalikan ke kondisi awal.");
  }, [notify]);

  const saveStudentAttendance = useCallback<StoreValue["saveStudentAttendance"]>(
    (tanggal, rows) => {
      setDb((prev) => {
        const ids = new Set(rows.map((r) => r.studentId));
        const kept = prev.studentAttendance.filter(
          (a) => !(a.tanggal === tanggal && ids.has(a.studentId)),
        );
        const next = rows.map((r) => ({
          id: `sa-${tanggal}-${r.studentId}`,
          tanggal,
          studentId: r.studentId,
          status: r.status,
          catatan: r.catatan?.trim() ? r.catatan.trim() : undefined,
        }));
        return { ...prev, studentAttendance: [...kept, ...next] };
      });
      const tidakHadir = rows.filter((r) => r.status !== "hadir").length;
      notify(`Absensi murid tersimpan · ${rows.length - tidakHadir} hadir, ${tidakHadir} tidak hadir.`);
    },
    [notify],
  );

  const saveTeacherAttendance = useCallback<StoreValue["saveTeacherAttendance"]>(
    (tanggal, rows) => {
      setDb((prev) => {
        const ids = new Set(rows.map((r) => r.teacherId));
        const kept = prev.teacherAttendance.filter(
          (a) => !(a.tanggal === tanggal && ids.has(a.teacherId)),
        );
        const next = rows.map((r) => ({
          id: `ta-${tanggal}-${r.teacherId}`,
          tanggal,
          teacherId: r.teacherId,
          status: r.status,
          catatan: r.catatan?.trim() ? r.catatan.trim() : undefined,
        }));
        return { ...prev, teacherAttendance: [...kept, ...next] };
      });
      notify("Absensi guru tersimpan.");
    },
    [notify],
  );

  const saveSessionAttendance = useCallback<StoreValue["saveSessionAttendance"]>(
    (tanggal, kelas, jamKe, mapel, rows) => {
      setDb((prev) => {
        const kept = prev.sessionAttendance.filter(
          (a) => !(a.tanggal === tanggal && a.kelas === kelas && a.jamKe === jamKe),
        );
        const kunci = `${kelas}-${jamKe}`.replace(/\s+/g, "_");
        const next = rows.map((r) => ({
          id: `ss-${tanggal}-${kunci}-${r.studentId}`,
          tanggal,
          kelas,
          jamKe,
          mapel,
          studentId: r.studentId,
          status: r.status,
          catatan: r.catatan?.trim() ? r.catatan.trim() : undefined,
        }));
        return { ...prev, sessionAttendance: [...kept, ...next] };
      });
      const hadir = rows.filter((r) => r.status === "hadir" || r.status === "terlambat").length;
      notify(`Absensi jam ${jamKe} (${mapel}) tersimpan · ${hadir} hadir dari ${rows.length} murid.`);
    },
    [notify],
  );

  const buatJurnalDariJadwal = useCallback<StoreValue["buatJurnalDariJadwal"]>(
    (draft) => setJournalDraft(draft),
    [],
  );
  const selesaikanJournalDraft = useCallback(() => setJournalDraft(null), []);

  const addJournal = useCallback<StoreValue["addJournal"]>(
    (journal) => {
      setDb((prev) => ({ ...prev, journals: [journal, ...prev.journals] }));
      notify("Jurnal harian berhasil disimpan.");
    },
    [notify],
  );

  const deleteJournal = useCallback<StoreValue["deleteJournal"]>(
    (id) => {
      setDb((prev) => ({ ...prev, journals: prev.journals.filter((j) => j.id !== id) }));
      notify("Jurnal dihapus.");
    },
    [notify],
  );

  const addViolation = useCallback<StoreValue["addViolation"]>(
    (violation) => {
      setDb((prev) => ({ ...prev, violations: [violation, ...prev.violations] }));
      notify("Pelanggaran siswa tercatat.");
    },
    [notify],
  );

  const deleteViolation = useCallback<StoreValue["deleteViolation"]>(
    (id) => {
      setDb((prev) => ({ ...prev, violations: prev.violations.filter((v) => v.id !== id) }));
      notify("Catatan pelanggaran dihapus.", "error");
    },
    [notify],
  );

  const currentAccount = useMemo(
    () => (session ? db.accounts.find((a) => a.id === session.accountId) ?? null : null),
    [session, db.accounts],
  );

  const guru = useMemo(
    () => (currentAccount?.role === "guru"
      ? db.teachers.find((t) => t.id === currentAccount.refId) ?? null
      : null),
    [currentAccount, db.teachers],
  );

  const murid = useMemo(
    () => (currentAccount?.role === "murid"
      ? db.students.find((s) => s.id === currentAccount.refId) ?? null
      : null),
    [currentAccount, db.students],
  );

  const value: StoreValue = {
    db, session, currentAccount, guru, murid,
    login, loginAs, logout, resetData,
    saveStudentAttendance, saveTeacherAttendance, saveSessionAttendance,
    journalDraft, buatJurnalDariJadwal, selesaikanJournalDraft,
    addJournal, deleteJournal, addViolation, deleteViolation,
    toast, notify,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore harus dipakai di dalam StoreProvider");
  return ctx;
}
