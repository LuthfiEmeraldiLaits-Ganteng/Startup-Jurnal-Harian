import { useEffect, useMemo, useState } from "react";
import { Badge, Card, CardHead, EmptyState, Field, Icon, PageHead } from "../../components/ui";
import { useStore } from "../../store";
import { mapelKelas } from "../../data/mapel";
import { guruUntuk } from "../../lib/jadwal";
import {
  fmtTanggal, fmtTanggalPanjang, kelasList, studentsOfKelas, todayISO, uid,
} from "../../lib/utils";

const JAM = ["1 - 2", "3 - 4", "5 - 6", "7 - 8", "9 - 10"];

export function JurnalPage() {
  const {
    db, guru, journalDraft, selesaikanJournalDraft, addJournal, deleteJournal, notify,
  } = useStore();
  const [jamSesi, setJamSesi] = useState<string | null>(null);
  const daftarKelas = kelasList(db);
  const kelasAwal = guru?.waliKelas ?? daftarKelas[0] ?? "";
  const [filterKelas, setFilterKelas] = useState("semua");
  const [form, setForm] = useState({
    tanggal: todayISO(),
    jamKe: JAM[0],
    kelas: kelasAwal,
    mapel: mapelKelas(kelasAwal)[0],
    materi: "",
    kegiatan: "",
    catatan: "",
    hadir: studentsOfKelas(db, guru?.waliKelas ?? daftarKelas[0] ?? "").length,
    jumlah: studentsOfKelas(db, guru?.waliKelas ?? daftarKelas[0] ?? "").length,
  });

  const set = (key: keyof typeof form, value: string | number) => {
    if (key === "tanggal" || key === "jamKe" || key === "mapel") setJamSesi(null);
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const pilihKelas = (kelas: string) => {
    setJamSesi(null);
    const jumlah = studentsOfKelas(db, kelas).length;
    const mapel = mapelKelas(kelas);
    setForm((prev) => ({
      ...prev,
      kelas,
      jumlah,
      hadir: Math.min(prev.hadir || jumlah, jumlah),
      mapel: mapel.includes(prev.mapel) ? prev.mapel : mapel[0],
    }));
  };

  useEffect(() => {
    if (!journalDraft) return;
    const jumlah = studentsOfKelas(db, journalDraft.kelas).length;
    setForm((prev) => ({
      ...prev,
      tanggal: journalDraft.tanggal,
      kelas: journalDraft.kelas,
      mapel: journalDraft.mapel,
      jamKe: journalDraft.jamKe,
      jumlah,
      hadir: jumlah,
      materi: "",
      kegiatan: "",
      catatan: "",
    }));
    setJamSesi(journalDraft.jamSesi);
    selesaikanJournalDraft();
  }, [journalDraft, db, selesaikanJournalDraft]);

  const opsiMapel = mapelKelas(form.kelas);
  const guruPengampu = guruUntuk(db.teachers, form.kelas, form.mapel);
  const jamPertama = jamSesi ?? form.jamKe.split(" - ")[0];
  const sesiSumber = db.sessionAttendance.filter(
    (a) =>
      a.tanggal === form.tanggal &&
      a.kelas === form.kelas &&
      a.jamKe === jamPertama &&
      a.mapel === form.mapel,
  );

  useEffect(() => {
    if (!sesiSumber.length) return;
    const hadir = sesiSumber.filter(
      (a) => a.status === "hadir" || a.status === "terlambat",
    ).length;
    setForm((prev) => ({ ...prev, hadir, jumlah: sesiSumber.length }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.tanggal, form.kelas, form.jamKe, form.mapel, jamSesi, db.sessionAttendance]);

  const daftar = useMemo(() => {
    return [...db.journals]
      .filter((j) => filterKelas === "semua" || j.kelas === filterKelas)
      .sort((a, b) => b.tanggal.localeCompare(a.tanggal));
  }, [db.journals, filterKelas]);

  const simpan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.materi.trim() || !form.kegiatan.trim()) {
      notify("Materi dan kegiatan pembelajaran wajib diisi.", "error");
      return;
    }
    addJournal({
      id: uid("j"),
      tanggal: form.tanggal,
      jamKe: form.jamKe,
      kelas: form.kelas,
      mapel: form.mapel,
      materi: form.materi.trim(),
      kegiatan: form.kegiatan.trim(),
      catatan: form.catatan.trim() || undefined,
      hadir: Number(form.hadir) || 0,
      jumlah: Number(form.jumlah) || 0,
      teacherId: guru?.id ?? "t1",
    });
    setForm((prev) => ({ ...prev, materi: "", kegiatan: "", catatan: "" }));
    setJamSesi(null);
  };

  return (
    <>
      <PageHead
        title="Jurnal Harian Mengajar"
        sub="Catat materi, kegiatan pembelajaran, dan kendala setiap pertemuan."
      />

      <div className="grid grid-main">
        <Card>
          <CardHead
            title="Riwayat jurnal"
            sub={`${daftar.length} catatan`}
            action={
              <select
                value={filterKelas}
                onChange={(e) => setFilterKelas(e.target.value)}
                style={{ width: "auto" }}
              >
                <option value="semua">Semua kelas</option>
                {daftarKelas.map((k) => <option key={k} value={k}>{k}</option>)}
              </select>
            }
          />
          {daftar.length === 0 && (
            <EmptyState icon="book" title="Belum ada jurnal" sub="Jurnal yang Anda tulis akan muncul di sini." />
          )}
          {daftar.map((j) => (
            <div className="journal-card" key={j.id}>
              <div className="journal-top">
                <div>
                  <div className="journal-title">{j.materi}</div>
                  <div className="journal-meta">
                    <Badge tone="blue">{j.kelas}</Badge>
                    <Badge tone="slate">{j.mapel}</Badge>
                    <Badge tone="violet">Jam ke-{j.jamKe}</Badge>
                  </div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div className="txt-small txt-muted nowrap">{fmtTanggal(j.tanggal)}</div>
                  <button
                    className="icon-btn danger"
                    aria-label="Hapus jurnal"
                    onClick={() => deleteJournal(j.id)}
                    style={{ marginTop: 2 }}
                  >
                    <Icon name="trash" size={15} />
                  </button>
                </div>
              </div>
              <div className="journal-text">{j.kegiatan}</div>
              {j.catatan && <div className="journal-note">Catatan: {j.catatan}</div>}
              <div className="journal-foot">
                <span className="txt-small txt-muted">
                  {db.teachers.find((t) => t.id === j.teacherId)?.nama ?? "Guru"}
                </span>
                <span className="txt-small txt-muted">{j.hadir}/{j.jumlah} murid hadir</span>
              </div>
            </div>
          ))}
        </Card>

        <Card>
          <CardHead title="Tulis jurnal baru" sub={fmtTanggalPanjang(form.tanggal)} />
          <form className="card-body form-grid" onSubmit={simpan}>
            {jamSesi && (
              <div className="fill-note full">
                <Icon name="calendar" size={14} />
                <span>
                  Terisi dari jadwal: jam {jamSesi} · {form.mapel} · {fmtTanggalPanjang(form.tanggal)} · guru
                  pengampu {guruPengampu?.nama ?? "belum diatur"}
                </span>
              </div>
            )}
            <Field label="Tanggal">
              <input type="date" value={form.tanggal} onChange={(e) => set("tanggal", e.target.value)} />
            </Field>
            <Field label="Jam ke">
              <select value={form.jamKe} onChange={(e) => set("jamKe", e.target.value)}>
                {JAM.map((j) => <option key={j} value={j}>{j}</option>)}
              </select>
            </Field>
            <Field label="Kelas">
              <select value={form.kelas} onChange={(e) => pilihKelas(e.target.value)}>
                {daftarKelas.map((k) => <option key={k} value={k}>{k}</option>)}
              </select>
            </Field>
            <Field
              label="Mata pelajaran"
              hint={`Guru pengampu: ${guruPengampu?.nama ?? "belum diatur"}`}
            >
              <select value={form.mapel} onChange={(e) => set("mapel", e.target.value)}>
                {opsiMapel.map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
            </Field>
            <Field label="Materi pokok" className="full">
              <input
                type="text"
                placeholder="Contoh: Perulangan (looping) dalam pemrograman"
                value={form.materi}
                onChange={(e) => set("materi", e.target.value)}
              />
            </Field>
            <Field label="Kegiatan pembelajaran" className="full">
              <textarea
                placeholder="Ceritakan aktivitas kelas: praktik, diskusi, presentasi…"
                value={form.kegiatan}
                onChange={(e) => set("kegiatan", e.target.value)}
              />
            </Field>
            <Field
              label="Murid hadir"
              hint={sesiSumber.length
                ? `Terisi otomatis dari absensi jam ${jamPertama} (${sesiSumber.length} murid)`
                : undefined}
            >
              <input type="number" min={0} max={form.jumlah} value={form.hadir} onChange={(e) => set("hadir", Number(e.target.value))} />
            </Field>
            <Field label="Jumlah murid">
              <input type="number" value={form.jumlah} onChange={(e) => set("jumlah", Number(e.target.value))} />
            </Field>
            <Field label="Catatan / kendala" className="full" hint="Opsional — misalnya siswa yang perlu pendampingan.">
              <textarea
                placeholder="Kendala selama pembelajaran…"
                value={form.catatan}
                onChange={(e) => set("catatan", e.target.value)}
                style={{ minHeight: 60 }}
              />
            </Field>
            <div className="full row" style={{ justifyContent: "flex-end" }}>
              <button type="submit" className="btn btn-primary">
                <Icon name="plus" size={15} /> Simpan jurnal
              </button>
            </div>
          </form>
        </Card>
      </div>
    </>
  );
}
