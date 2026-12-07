import { useEffect, useMemo, useState } from "react";
import { Avatar, Badge, Card, Icon, PageHead } from "../../components/ui";
import { useStore } from "../../store";
import {
  STATUS_ABSEN, fmtTanggal, fmtTanggalPanjang, kelasList, rekapSiswa, rentangTanggal,
  semesterSekarang, studentsOfKelas, todayISO,
} from "../../lib/utils";
import { downloadCsv, toCsv } from "../../lib/csv";
import type { StatusAbsen } from "../../types";

const OPTIONS: StatusAbsen[] = ["hadir", "izin", "sakit", "alpa"];

export function AbsensiMurid() {
  const { db, guru, saveStudentAttendance, notify } = useStore();
  const daftarKelas = kelasList(db);
  const [kelas, setKelas] = useState(guru?.waliKelas ?? daftarKelas[0] ?? "");
  const [tanggal, setTanggal] = useState(todayISO());
  const [rows, setRows] = useState<Record<string, { status: StatusAbsen; catatan: string }>>({});

  const siswa = useMemo(() => studentsOfKelas(db, kelas), [db, kelas]);
  const semester = semesterSekarang();

  const periode = useMemo(() => {
    const idSiswa = new Set(siswa.map((s) => s.id));
    return rentangTanggal(
      db.studentAttendance
        .filter((a) => idSiswa.has(a.studentId) && a.tanggal >= semester.awal && a.tanggal <= semester.akhir)
        .map((a) => a.tanggal),
    );
  }, [db.studentAttendance, siswa, semester]);

  useEffect(() => {
    const next: Record<string, { status: StatusAbsen; catatan: string }> = {};
    siswa.forEach((s) => {
      const found = db.studentAttendance.find(
        (a) => a.tanggal === tanggal && a.studentId === s.id,
      );
      next[s.id] = { status: found?.status ?? "hadir", catatan: found?.catatan ?? "" };
    });
    setRows(next);
  }, [siswa, tanggal, db.studentAttendance]);

  const sudahTercatat = siswa.some((s) =>
    db.studentAttendance.some((a) => a.tanggal === tanggal && a.studentId === s.id),
  );

  const rekap = useMemo(() => {
    const out = { hadir: 0, izin: 0, sakit: 0, alpa: 0 };
    siswa.forEach((s) => {
      const status = rows[s.id]?.status ?? "hadir";
      out[status] += 1;
    });
    return out;
  }, [rows, siswa]);

  const setStatus = (id: string, status: StatusAbsen) =>
    setRows((prev) => ({
      ...prev,
      [id]: { status, catatan: status === "hadir" ? "" : prev[id]?.catatan ?? "" },
    }));

  const setCatatan = (id: string, catatan: string) =>
    setRows((prev) => ({ ...prev, [id]: { status: prev[id]?.status ?? "hadir", catatan } }));

  const simpan = () => {
    saveStudentAttendance(
      tanggal,
      siswa.map((s) => ({
        studentId: s.id,
        status: rows[s.id]?.status ?? "hadir",
        catatan: rows[s.id]?.catatan,
      })),
    );
  };

  const eksporRekap = () => {
    if (!siswa.length) return;
    if (!periode) {
      notify(
        `Kelas ${kelas} belum punya data absensi harian, jadi rekap tidak diekspor. Isi absensi minimal satu hari terlebih dahulu.`,
        "error",
      );
      return;
    }

    const periodeAwal = periode.awal;
    const periodeAkhir = periode.akhir;

    const rows = siswa.map((s, i) => {
      const r = rekapSiswa(db, s.id);
      const terlambat = db.sessionAttendance.filter(
        (a) => a.studentId === s.id && a.status === "terlambat" && a.tanggal >= semester.awal && a.tanggal <= semester.akhir,
      ).length;
      return [
        i + 1, s.nis, s.nama, s.kelas,
        r.hadir, r.izin, r.sakit, r.alpa, r.total, `${r.persen}%`, terlambat,
        periodeAwal, periodeAkhir,
      ];
    });
    const csv = toCsv(
      [
        "No", "NIS", "Nama", "Kelas", "Hadir", "Izin", "Sakit", "Alpa",
        "Hari Tercatat", "Persen Hadir", "Terlambat (jam pelajaran)",
        "Periode Awal", "Periode Akhir",
      ],
      rows,
    );
    downloadCsv(
      `rekap-kehadiran-${kelas.replace(/\s+/g, "-")}-${periodeAwal}_sd_${periodeAkhir}.csv`,
      csv,
    );
    notify(
      `Rekap kehadiran ${kelas} diunduh (${siswa.length} murid, periode ${periodeAwal} s.d. ${periodeAkhir}).`,
    );
  };

  return (
    <>
      <PageHead
        title="Absensi Murid"
        sub="Tandai kehadiran murid per kelas. Guru dapat mengisi absensi hanya untuk kelas yang dipilih."
        action={
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button
              className="btn btn-ghost"
              onClick={eksporRekap}
              disabled={!siswa.length}
              title="Butuh minimal satu hari absensi tersimpan untuk kelas ini"
            >
              <Icon name="download" size={15} /> Ekspor rekap CSV
            </button>
            <button className="btn btn-primary" onClick={simpan} disabled={!siswa.length}>
              <Icon name="check" size={15} /> Simpan absensi
            </button>
          </div>
        }
      />

      {periode ? (
        <div className="info-box blue" style={{ marginBottom: 16 }}>
          <span className="ib-icon tone-blue"><Icon name="calendar" size={15} /></span>
          Rekap CSV akan memuat absensi harian <b>{kelas}</b> ({siswa.length} murid) periode{" "}
          <b>{fmtTanggal(periode.awal)}</b> sampai <b>{fmtTanggal(periode.akhir)}</b> —{" "}
          {periode.jumlahHari} hari tercatat.
        </div>
      ) : (
        <div className="info-box amber" style={{ marginBottom: 16 }}>
          <span className="ib-icon tone-amber"><Icon name="alert" size={15} /></span>
          Kelas <b>{kelas}</b> belum punya data absensi harian, jadi rekap CSV belum bisa
          diekspor. Isi absensi minimal satu hari terlebih dahulu.
        </div>
      )}

      <Card className="section">
        <div className="toolbar">
          <label className="field">
            <span className="field-label">Kelas</span>
            <select value={kelas} onChange={(e) => setKelas(e.target.value)}>
              {daftarKelas.map((k) => (
                <option key={k} value={k}>{k}{k === guru?.waliKelas ? " · kelas binaan" : ""}</option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="field-label">Tanggal</span>
            <input type="date" value={tanggal} onChange={(e) => setTanggal(e.target.value)} />
          </label>
          <div className="spacer" />
          <div className="toolbar-actions">
            {sudahTercatat
              ? <Badge tone="green">Sudah tercatat</Badge>
              : <Badge tone="amber">Belum diisi</Badge>}
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => {
                const next: typeof rows = {};
                siswa.forEach((s) => { next[s.id] = { status: "hadir", catatan: "" }; });
                setRows(next);
              }}
            >
              Tandai semua hadir
            </button>
          </div>
        </div>

        <div className="card-body row-between" style={{ paddingBottom: 14 }}>
          <div>
            <div className="card-title">{kelas}</div>
            <div className="card-sub">{siswa.length} murid · {fmtTanggalPanjang(tanggal)}</div>
          </div>
          <div className="summary-strip">
            <span className="summary-pill dot-green"><b>{rekap.hadir}</b> Hadir</span>
            <span className="summary-pill dot-blue"><b>{rekap.izin}</b> Izin</span>
            <span className="summary-pill dot-amber"><b>{rekap.sakit}</b> Sakit</span>
            <span className="summary-pill dot-red"><b>{rekap.alpa}</b> Alpa</span>
          </div>
        </div>

        <div className="absensi-list">
          {siswa.map((s) => {
            const row = rows[s.id] ?? { status: "hadir" as StatusAbsen, catatan: "" };
            return (
              <div className="absensi-row" key={s.id}>
                <div className="cell-user">
                  <Avatar nama={s.nama} tone={s.gender === "P" ? "violet" : "blue"} />
                  <div>
                    <div className="cell-name">{s.nama}</div>
                    <div className="cell-sub">No. Absen {s.noAbsen} · NIS {s.nis}</div>
                  </div>
                </div>
                <div className="seg" role="group" aria-label={`Status kehadiran ${s.nama}`}>
                  {OPTIONS.map((opt) => (
                    <button
                      key={opt}
                      className={`seg-btn ${row.status === opt ? "active" : ""}`}
                      data-tone={STATUS_ABSEN[opt].tone}
                      onClick={() => setStatus(s.id, opt)}
                    >
                      {STATUS_ABSEN[opt].label}
                    </button>
                  ))}
                </div>
                {row.status !== "hadir" && (
                  <div className="absensi-note">
                    <input
                      type="text"
                      placeholder={`Keterangan ${STATUS_ABSEN[row.status].label.toLowerCase()} (opsional)`}
                      value={row.catatan}
                      onChange={(e) => setCatatan(s.id, e.target.value)}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </Card>

      <div className="info-box blue">
        <span className="ib-icon tone-blue"><Icon name="alert" size={15} /></span>
        Absensi yang sudah tersimpan dapat diperbarui kapan saja. Data akan langsung memperbarui
        rekap kehadiran murid dan dashboard.
      </div>
    </>
  );
}
