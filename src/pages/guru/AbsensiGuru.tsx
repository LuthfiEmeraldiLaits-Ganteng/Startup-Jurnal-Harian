import { useEffect, useMemo, useState } from "react";
import { Avatar, Badge, Card, Icon, PageHead } from "../../components/ui";
import { useStore } from "../../store";
import { STATUS_GURU, fmtTanggalPanjang, labelMapelGuru, todayISO } from "../../lib/utils";
import type { StatusGuru } from "../../types";

const OPTIONS: StatusGuru[] = ["hadir", "izin", "sakit", "tugas_luar"];

export function AbsensiGuru() {
  const { db, saveTeacherAttendance, notify } = useStore();
  const [tanggal, setTanggal] = useState(todayISO());
  const [rows, setRows] = useState<Record<string, { status: StatusGuru; catatan: string }>>({});

  useEffect(() => {
    const next: Record<string, { status: StatusGuru; catatan: string }> = {};
    db.teachers.forEach((t) => {
      const found = db.teacherAttendance.find(
        (a) => a.tanggal === tanggal && a.teacherId === t.id,
      );
      next[t.id] = { status: found?.status ?? "hadir", catatan: found?.catatan ?? "" };
    });
    setRows(next);
  }, [tanggal, db.teachers, db.teacherAttendance]);

  const rekap = useMemo(() => {
    const out: Record<StatusGuru, number> = { hadir: 0, izin: 0, sakit: 0, tugas_luar: 0 };
    db.teachers.forEach((t) => { out[rows[t.id]?.status ?? "hadir"] += 1; });
    return out;
  }, [rows, db.teachers]);

  const sudahTercatat = db.teacherAttendance.some((a) => a.tanggal === tanggal);

  return (
    <>
      <PageHead
        title="Absensi Guru"
        sub="Rekap guru yang tidak masuk beserta alasannya. Diisi oleh guru piket setiap hari."
        action={
          <button
            className="btn btn-primary"
            onClick={() =>
              saveTeacherAttendance(
                tanggal,
                db.teachers.map((t) => ({
                  teacherId: t.id,
                  status: rows[t.id]?.status ?? "hadir",
                  catatan: rows[t.id]?.catatan,
                })),
              )
            }
          >
            <Icon name="check" size={15} /> Simpan absensi guru
          </button>
        }
      />

      <Card>
        <div className="toolbar">
          <label className="field">
            <span className="field-label">Tanggal</span>
            <input type="date" value={tanggal} onChange={(e) => setTanggal(e.target.value)} />
          </label>
          <div className="spacer" />
          <div className="toolbar-actions">
            {sudahTercatat ? <Badge tone="green">Sudah tercatat</Badge> : <Badge tone="amber">Belum diisi</Badge>}
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => {
                const next: typeof rows = {};
                db.teachers.forEach((t) => { next[t.id] = { status: "hadir", catatan: "" }; });
                setRows(next);
                notify("Semua guru ditandai hadir, jangan lupa simpan.");
              }}
            >
              Tandai semua hadir
            </button>
          </div>
        </div>

        <div className="card-body row-between" style={{ paddingBottom: 14 }}>
          <div>
            <div className="card-title">Dewan Guru</div>
            <div className="card-sub">{db.teachers.length} guru · {fmtTanggalPanjang(tanggal)}</div>
          </div>
          <div className="summary-strip">
            <span className="summary-pill dot-green"><b>{rekap.hadir}</b> Hadir</span>
            <span className="summary-pill dot-blue"><b>{rekap.izin}</b> Izin</span>
            <span className="summary-pill dot-amber"><b>{rekap.sakit}</b> Sakit</span>
            <span className="summary-pill dot-violet">
              <b>{rekap.tugas_luar}</b> Tugas Luar
            </span>
          </div>
        </div>

        <div className="table-wrap">
          <table className="data stack-mobile">
            <thead>
              <tr>
                <th>Guru</th>
                <th>Mata pelajaran</th>
                <th>Status</th>
                <th>Keterangan</th>
              </tr>
            </thead>
            <tbody>
              {db.teachers.map((t) => {
                const row = rows[t.id] ?? { status: "hadir" as StatusGuru, catatan: "" };
                return (
                  <tr key={t.id}>
                    <td data-label="Guru">
                      <div className="cell-user">
                        <Avatar nama={t.nama} tone="violet" />
                        <div>
                          <div className="cell-name">{t.nama}</div>
                          <div className="cell-sub">
                            NIP {t.nip}{t.waliKelas ? ` · Wali ${t.waliKelas}` : ""}
                            {t.ketuaJurusan ? ` · Ketua ${t.ketuaJurusan}` : ""}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="txt-muted" data-label="Mata pelajaran">{labelMapelGuru(t)}</td>
                    <td data-label="Status">
                      <div className="seg" role="group" aria-label={`Status ${t.nama}`}>
                        {OPTIONS.map((opt) => (
                          <button
                            key={opt}
                            className={`seg-btn ${row.status === opt ? "active" : ""}`}
                            data-tone={STATUS_GURU[opt].tone}
                            onClick={() =>
                              setRows((prev) => ({
                                ...prev,
                                [t.id]: {
                                  status: opt,
                                  catatan: opt === "hadir" ? "" : prev[t.id]?.catatan ?? "",
                                },
                              }))
                            }
                          >
                            {STATUS_GURU[opt].label}
                          </button>
                        ))}
                      </div>
                    </td>
                    <td data-label="Keterangan">
                      <input
                        type="text"
                        placeholder={row.status === "hadir" ? "—" : "Contoh: dinas luar, surat dokter"}
                        value={row.catatan}
                        disabled={row.status === "hadir"}
                        onChange={(e) =>
                          setRows((prev) => ({
                            ...prev,
                            [t.id]: { status: prev[t.id]?.status ?? "hadir", catatan: e.target.value },
                          }))
                        }
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="info-box blue" style={{ marginTop: 16 }}>
        <span className="ib-icon tone-blue"><Icon name="users" size={15} /></span>
        Gunakan status <b style={{ margin: "0 3px" }}>Tugas Luar</b> untuk guru yang mendampingi
        kegiatan sekolah seperti lomba atau studi lapangan.
      </div>
    </>
  );
}
