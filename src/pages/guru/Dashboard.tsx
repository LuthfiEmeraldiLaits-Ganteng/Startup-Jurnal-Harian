import { Avatar, Badge, Card, CardHead, Icon, PageHead, Progress, StatCard } from "../../components/ui";
import { useStore } from "../../store";
import {
  KATEGORI_META, STATUS_GURU, datesWithData, fmtTanggal, fmtTanggalPendek,
  poinStatus, rekapSiswa, semesterSekarang, studentById, studentTotalPoin, tanggalRekapTerakhir,
} from "../../lib/utils";

export function GuruDashboard({ onNavigate }: { onNavigate: (id: string) => void }) {
  const { db, guru } = useStore();
  const semester = semesterSekarang();
  const tanggal = tanggalRekapTerakhir(db);
  const rows = db.studentAttendance.filter((a) => a.tanggal === tanggal);
  const hadir = rows.filter((a) => a.status === "hadir").length;
  const tidakHadir = rows.length - hadir;
  const persen = rows.length ? Math.round((hadir / rows.length) * 100) : 0;

  const guruAbsen = db.teacherAttendance.filter(
    (a) => a.tanggal === tanggal && a.status !== "hadir",
  );
  const violationsSemester = db.violations.filter(
    (v) => v.tanggal >= semester.awal && v.tanggal <= semester.akhir,
  );
  const ringan = violationsSemester.filter((v) => v.kategori === "ringan").length;
  const berat = violationsSemester.filter((v) => v.kategori === "berat").length;

  const chartData = datesWithData(db, 7).map((d) => {
    const dayRows = db.studentAttendance.filter((a) => a.tanggal === d);
    const h = dayRows.filter((a) => a.status === "hadir").length;
    return { tanggal: d, hadir: h, tidak: dayRows.length - h, total: dayRows.length };
  });
  const chartMax = Math.max(...chartData.map((c) => c.total), 1);

  const pelanggaranTerbaru = [...db.violations]
    .sort((a, b) => b.tanggal.localeCompare(a.tanggal))
    .slice(0, 5);
  const jurnalTerbaru = [...db.journals]
    .sort((a, b) => b.tanggal.localeCompare(a.tanggal))
    .slice(0, 4);

  return (
    <>
      <PageHead
        title="Ringkasan Hari Ini"
        sub={`Kehadiran, jurnal mengajar, dan kedisiplinan siswa per ${fmtTanggal(tanggal)}.`}
        action={
          <>
            {guru?.ketuaJurusan && (
              <Badge tone="amber">Ketua Jurusan {guru.ketuaJurusan}</Badge>
            )}
            <Badge tone="blue">{semester.label} {semester.tahunAjaran}</Badge>
            <button className="btn btn-ghost" onClick={() => onNavigate("jurnal")}>
              <Icon name="book" size={15} /> Tulis jurnal
            </button>
            <button className="btn btn-primary" onClick={() => onNavigate("absensi-murid")}>
              <Icon name="clipboard" size={15} /> Isi absensi
            </button>
          </>
        }
      />

      <div className="stat-grid">
        <StatCard
          label="Kehadiran murid"
          value={`${persen}%`}
          note={<><Icon name="check" size={12} /> {hadir} dari {rows.length} murid hadir</>}
          icon="clipboard"
          tone="green"
        />
        <StatCard
          label="Murid tidak masuk"
          value={tidakHadir}
          note={<>Izin, sakit, dan alpa · {fmtTanggal(tanggal)}</>}
          icon="userx"
          tone="red"
        />
        <StatCard
          label="Guru tidak masuk"
          value={guruAbsen.length}
          note={guruAbsen.length ? guruAbsen.map((g) => db.teachers.find((t) => t.id === g.teacherId)?.nama.split(",")[0]).join(", ") : "Semua guru masuk"}
          icon="users"
          tone="amber"
        />
        <StatCard
          label="Pelanggaran tercatat"
          value={violationsSemester.length}
          note={<>{ringan} ringan · {berat} berat (semester aktif)</>}
          icon="shield"
          tone="violet"
        />
      </div>

      <div className="grid grid-main section">
        <div className="stack">
          <Card>
            <CardHead
              title="Tren kehadiran murid"
              sub="7 hari sekolah terakhir"
              action={
                <div className="chart-legend">
                  <span><i className="dot-lg b-green" />Hadir</span>
                  <span><i className="dot-lg b-red" />Tidak hadir</span>
                </div>
              }
            />
            <div className="card-body">
              <div className="chart">
                {chartData.map((c) => (
                  <div className="chart-col" key={c.tanggal} title={`${fmtTanggal(c.tanggal)} · ${c.hadir} hadir, ${c.tidak} tidak hadir`}>
                    <div className="chart-stack">
                      <div className="chart-bar b-green" style={{ height: `${(c.hadir / chartMax) * 100}%` }} />
                      <div className="chart-bar b-red" style={{ height: `${(c.tidak / chartMax) * 100}%` }} />
                    </div>
                    <span className="chart-label">{fmtTanggalPendek(c.tanggal)}</span>
                  </div>
                ))}
              </div>
            </div>
          </Card>

          <Card>
            <CardHead
              title="Pelanggaran terbaru"
              sub="Catatan kedisiplinan siswa (semua semester)"
              action={
                <button className="btn btn-soft btn-sm" onClick={() => onNavigate("pelanggaran")}>
                  Lihat semua <Icon name="chevron" size={13} />
                </button>
              }
            />
            <div className="table-wrap">
              <table className="data stack-mobile">
                <thead>
                  <tr>
                    <th>Siswa</th>
                    <th>Pelanggaran</th>
                    <th>Kategori</th>
                    <th>Poin</th>
                    <th>Tanggal</th>
                  </tr>
                </thead>
                <tbody>
                  {pelanggaranTerbaru.map((v) => {
                    const siswa = studentById(db, v.studentId);
                    const meta = KATEGORI_META[v.kategori];
                    return (
                      <tr key={v.id}>
                        <td data-label="Siswa">
                          <div className="cell-user">
                            <Avatar nama={siswa?.nama ?? "-"} size="sm" tone={v.kategori === "berat" ? "amber" : "blue"} />
                            <div>
                              <div className="cell-name">{siswa?.nama}</div>
                              <div className="cell-sub">{siswa?.kelas}</div>
                            </div>
                          </div>
                        </td>
                        <td data-label="Pelanggaran">{v.jenis}</td>
                        <td data-label="Kategori"><Badge tone={meta.tone}>{v.kategori === "ringan" ? "Ringan" : "Berat"}</Badge></td>
                        <td className="num txt-strong" data-label="Poin">{v.poin}</td>
                        <td className="txt-muted nowrap" data-label="Tanggal">{fmtTanggal(v.tanggal)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        </div>

        <div className="stack">
          <Card>
            <CardHead
              title="Jurnal mengajar terbaru"
              action={
                <button className="icon-btn" onClick={() => onNavigate("jurnal")} aria-label="Buka jurnal">
                  <Icon name="chevron" size={16} />
                </button>
              }
            />
            <div>
              {jurnalTerbaru.map((j) => (
                <div className="journal-card" key={j.id}>
                  <div className="journal-top">
                    <div>
                      <div className="journal-title">{j.materi}</div>
                      <div className="journal-meta">
                        <Badge tone="blue">{j.kelas}</Badge>
                        <Badge tone="slate">{j.mapel}</Badge>
                      </div>
                    </div>
                    <span className="txt-small txt-muted nowrap">{fmtTanggal(j.tanggal)}</span>
                  </div>
                  <div className="row" style={{ marginTop: 10, gap: 14 }}>
                    <span className="txt-small txt-muted">{j.hadir}/{j.jumlah} murid hadir</span>
                    <span className="txt-small txt-muted">Jam ke-{j.jamKe}</span>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <CardHead title="Guru tidak masuk" sub={fmtTanggal(tanggal)} />
            <div className="card-body" style={{ paddingTop: 6 }}>
              {guruAbsen.length === 0 && (
                <div className="info-box green">
                  <span className="ib-icon tone-green"><Icon name="check" size={15} /></span>
                  Semua guru tercatat hadir pada hari ini.
                </div>
              )}
              {guruAbsen.map((a) => {
                const t = db.teachers.find((x) => x.id === a.teacherId);
                const meta = STATUS_GURU[a.status];
                return (
                  <div className="row-between" key={a.id} style={{ padding: "9px 0", borderBottom: "1px solid #f1f4fa" }}>
                    <div className="cell-user">
                      <Avatar nama={t?.nama ?? "-"} size="sm" tone="violet" />
                      <div>
                        <div className="cell-name">{t?.nama}</div>
                        <div className="cell-sub">{a.catatan ?? t?.mapel}</div>
                      </div>
                    </div>
                    <Badge tone={meta.tone}>{meta.label}</Badge>
                  </div>
                );
              })}
            </div>
          </Card>

          <Card>
            <CardHead
              title="Peran saya"
              sub={guru?.mapel ?? "-"}
            />
            <div className="card-body" style={{ paddingTop: 6 }}>
              <div className="row-between" style={{ padding: "8px 0", borderBottom: "1px solid #f1f4fa" }}>
                <span className="txt-small txt-muted">Ketua jurusan</span>
                <span className="txt-strong">{guru?.ketuaJurusan ?? "—"}</span>
              </div>
              <div className="row-between" style={{ padding: "8px 0" }}>
                <span className="txt-small txt-muted">Wali kelas</span>
                <span className="txt-strong">{guru?.waliKelas ?? "—"}</span>
              </div>
            </div>
          </Card>

          <Card>
            <CardHead title="Kelas binaan" sub={guru?.waliKelas ?? "Belum ditetapkan"} />
            <div className="card-body">
              {guru?.waliKelas && (() => {
                const kelas = guru.waliKelas!;
                const siswa = db.students.filter((s) => s.kelas === kelas);
                const rekap = siswa.map((s) => rekapSiswa(db, s.id));
                const rata = Math.round(
                  rekap.reduce((sum, r) => sum + r.persen, 0) / Math.max(1, rekap.length),
                );
                const bermasalah = siswa
                  .map((s) => ({ s, poin: studentTotalPoin(db, s.id) }))
                  .sort((a, b) => b.poin - a.poin)
                  .slice(0, 3);
                return (
                  <>
                    <div className="row-between" style={{ marginBottom: 10 }}>
                      <span className="txt-small txt-muted">Rata-rata kehadiran</span>
                      <span className="txt-strong">{rata}%</span>
                    </div>
                    <Progress value={rata} tone={rata >= 90 ? "green" : rata >= 75 ? "amber" : "red"} />
                    <div className="txt-small txt-muted" style={{ margin: "14px 0 6px" }}>Poin kedisiplinan tertinggi</div>
                    {bermasalah.map(({ s, poin }) => {
                      const st = poinStatus(poin);
                      return (
                        <div className="row-between" key={s.id} style={{ padding: "7px 0" }}>
                          <span className="cell-user">
                            <Avatar nama={s.nama} size="sm" tone="blue" />
                            <span className="cell-name">{s.nama}</span>
                          </span>
                          <Badge tone={st.tone}>{poin} poin</Badge>
                        </div>
                      );
                    })}
                  </>
                );
              })()}
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
