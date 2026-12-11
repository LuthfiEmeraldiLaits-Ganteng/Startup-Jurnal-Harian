import { Avatar, Badge, Card, CardHead, EmptyState, Icon, PageHead, Progress, StatCard } from "../../components/ui";
import { useStore } from "../../store";
import {
  KATEGORI_META, STATUS_ABSEN, STATUS_SESI, fmtTanggal, poinStatus, rekapSiswa, semesterSekarang,
  studentTotalPoin,
} from "../../lib/utils";
import type { StatusSesi } from "../../types";

export function MuridDashboard({ onNavigate }: { onNavigate: (id: string) => void }) {
  const { db, murid } = useStore();
  if (!murid) return null;
  const semester = semesterSekarang();

  const rekap = rekapSiswa(db, murid.id);
  const poin = studentTotalPoin(db, murid.id);
  const status = poinStatus(poin);
  const riwayat = db.studentAttendance
    .filter((a) => a.studentId === murid.id)
    .sort((a, b) => b.tanggal.localeCompare(a.tanggal));
  const pelanggaran = db.violations
    .filter((v) => v.studentId === murid.id)
    .sort((a, b) => b.tanggal.localeCompare(a.tanggal));
  const jurnal = db.journals
    .filter((j) => j.kelas === murid.kelas)
    .sort((a, b) => b.tanggal.localeCompare(a.tanggal))
    .slice(0, 3);
  const tidakHadir = rekap.izin + rekap.sakit + rekap.alpa;

  const sesi = db.sessionAttendance
    .filter((a) => a.studentId === murid.id)
    .sort(
      (a, b) =>
        b.tanggal.localeCompare(a.tanggal) || Number(b.jamKe) - Number(a.jamKe),
    );
  const rekapSesi: Record<StatusSesi, number> = {
    hadir: 0, terlambat: 0, izin: 0, sakit: 0, alpa: 0,
  };
  sesi.forEach((a) => { rekapSesi[a.status] += 1; });

  return (
    <>
      <PageHead
        title={`Halo, ${murid.nama.split(" ")[0]}`}
        sub="Ini ringkasan kehadiran dan catatan kedisiplinanmu. Kamu hanya dapat melihat data, tidak mengubahnya."
      />

      <div className="grid grid-hero section">
        <Card>
          <div className="card-body" style={{ display: "flex", gap: 16, alignItems: "center", flexWrap: "wrap" }}>
            <Avatar nama={murid.nama} size="lg" tone="green" />
            <div style={{ minWidth: 0 }}>
              <div className="detail-name">{murid.nama}</div>
              <div className="detail-sub">NIS {murid.nis} · Kelas {murid.kelas} · No. Absen {murid.noAbsen}</div>
              <div className="row" style={{ marginTop: 8, gap: 6 }}>
                <Badge tone="green">Murid aktif</Badge>
                <Badge tone="slate">{semester.label} {semester.tahunAjaran}</Badge>
              </div>
            </div>
            <div style={{ marginLeft: "auto", textAlign: "right" }}>
              <div className="stat-label">Status kedisiplinan</div>
              <Badge tone={status.tone}>{status.label}</Badge>
            </div>
          </div>
        </Card>

        <Card>
          <CardHead title="Kehadiran semester ini" action={<span className="txt-strong">{rekap.persen}%</span>} />
          <div className="card-body">
            <Progress value={rekap.persen} tone={rekap.persen >= 90 ? "green" : rekap.persen >= 75 ? "amber" : "red"} />
            <div className="row" style={{ marginTop: 12, gap: 16 }}>
              <span className="txt-small txt-muted">{rekap.hadir} hadir</span>
              <span className="txt-small txt-muted">{tidakHadir} tidak hadir</span>
              <span className="txt-small txt-muted">dari {rekap.total} hari</span>
            </div>
          </div>
        </Card>
      </div>

      <div className="stat-grid">
        <StatCard label="Hadir" value={rekap.hadir} note="Hari tercatat hadir" icon="check" tone="green" />
        <StatCard label="Izin & sakit" value={rekap.izin + rekap.sakit} note="Dengan keterangan" icon="file" tone="blue" />
        <StatCard label="Alpa" value={rekap.alpa} note="Tanpa keterangan" icon="userx" tone="red" />
        <StatCard label="Poin pelanggaran" value={poin} note={status.note} icon="shield" tone={poin >= 25 ? "red" : "violet"} />
      </div>

      <div className="grid grid-main">
        <div className="stack">
          <Card>
            <CardHead
              title="Riwayat kehadiran"
              sub="5 catatan terakhir"
              action={
                <button className="btn btn-soft btn-sm" onClick={() => onNavigate("kehadiran")}>
                  Semua <Icon name="chevron" size={13} />
                </button>
              }
            />
            {riwayat.length === 0 ? (
              <EmptyState icon="calendar" title="Belum ada data kehadiran" />
            ) : (
              <div className="table-wrap">
                <table className="data stack-mobile">
                  <thead>
                    <tr><th>Tanggal</th><th>Status</th><th>Keterangan</th></tr>
                  </thead>
                  <tbody>
                    {riwayat.slice(0, 5).map((a) => {
                      const meta = STATUS_ABSEN[a.status];
                      return (
                        <tr key={a.id}>
                          <td className="nowrap" data-label="Tanggal">{fmtTanggal(a.tanggal)}</td>
                          <td data-label="Status"><Badge tone={meta.tone}>{meta.label}</Badge></td>
                          <td className="txt-muted" data-label="Keterangan">{a.catatan ?? "—"}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          <Card>
            <CardHead
              title="Absensi per jam pelajaran"
              sub={`${sesi.length} jam tercatat · ${murid.kelas}`}
              action={
                <button className="btn btn-soft btn-sm" onClick={() => onNavigate("riwayat-sesi")}>
                  Semua riwayat <Icon name="chevron" size={13} />
                </button>
              }
            />
            {sesi.length === 0 ? (
              <EmptyState
                icon="clock"
                title="Belum ada absensi per jam"
                sub="Guru belum mengisi absensi jam pelajaran untuk kelasmu."
              />
            ) : (
              <>
                <div className="card-body" style={{ paddingBottom: 6 }}>
                  <div className="summary-strip">
                    <span className="summary-pill dot-green"><b>{rekapSesi.hadir}</b> Hadir</span>
                    <span className="summary-pill dot-violet"><b>{rekapSesi.terlambat}</b> Terlambat</span>
                    <span className="summary-pill dot-blue"><b>{rekapSesi.izin}</b> Izin</span>
                    <span className="summary-pill dot-amber"><b>{rekapSesi.sakit}</b> Sakit</span>
                    <span className="summary-pill dot-red"><b>{rekapSesi.alpa}</b> Alpa</span>
                  </div>
                </div>
                <div className="table-wrap">
                  <table className="data stack-mobile">
                    <thead>
                      <tr>
                        <th>Tanggal</th>
                        <th>Jam</th>
                        <th>Mata pelajaran</th>
                        <th>Status</th>
                        <th>Keterangan</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sesi.slice(0, 6).map((a) => {
                        const meta = STATUS_SESI[a.status];
                        return (
                          <tr key={a.id}>
                            <td className="nowrap" data-label="Tanggal">{fmtTanggal(a.tanggal)}</td>
                            <td className="nowrap" data-label="Jam">Jam {a.jamKe}</td>
                            <td data-label="Mata pelajaran">{a.mapel}</td>
                            <td data-label="Status"><Badge tone={meta.tone}>{meta.label}</Badge></td>
                            <td className="txt-muted" data-label="Keterangan">{a.catatan ?? "—"}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </Card>

          <Card>
            <CardHead title="Jurnal kelas" sub={murid.kelas} />
            {jurnal.length === 0 ? (
              <EmptyState icon="book" title="Belum ada jurnal untuk kelasmu" />
            ) : (
              jurnal.map((j) => (
                <div className="journal-card" key={j.id}>
                  <div className="journal-top">
                    <div>
                      <div className="journal-title">{j.materi}</div>
                      <div className="journal-meta">
                        <Badge tone="blue">{j.mapel}</Badge>
                        <Badge tone="slate">Jam ke-{j.jamKe}</Badge>
                      </div>
                    </div>
                    <span className="txt-small txt-muted nowrap">{fmtTanggal(j.tanggal)}</span>
                  </div>
                  <div className="journal-text">{j.kegiatan}</div>
                </div>
              ))
            )}
          </Card>
        </div>

        <div className="stack">
          <Card>
            <CardHead
              title="Pelanggaran saya"
              action={<Badge tone={status.tone}>{poin} poin</Badge>}
            />
            <div className="card-body">
              {pelanggaran.length === 0 ? (
                <div className="info-box green">
                  <span className="ib-icon tone-green"><Icon name="check" size={15} /></span>
                  Tidak ada catatan pelanggaran. Pertahankan sikap baikmu!
                </div>
              ) : (
                pelanggaran.slice(0, 4).map((v) => (
                  <div className="violation-card" key={v.id}>
                    <div className="violation-top">
                      <div>
                        <div className="violation-name">{v.jenis}</div>
                        <div className="violation-meta">{fmtTanggal(v.tanggal)} · {v.tindakLanjut}</div>
                      </div>
                      <Badge tone={KATEGORI_META[v.kategori].tone}>
                        {v.kategori === "ringan" ? "Ringan" : "Berat"}
                      </Badge>
                    </div>
                  </div>
                ))
              )}
              <button className="btn btn-ghost btn-sm btn-block" style={{ marginTop: 12 }} onClick={() => onNavigate("pelanggaran-saya")}>
                Lihat detail kedisiplinan
              </button>
            </div>
          </Card>

          <Card>
            <CardHead title="Aturan poin" sub="Ringkasan tata tertib" />
            <div className="card-body stack" style={{ gap: 10 }}>
              <div className="subject-item">
                <span>Pelanggaran ringan</span>
                <Badge tone="amber">5 – 15 poin</Badge>
              </div>
              <div className="subject-item">
                <span>Pelanggaran berat</span>
                <Badge tone="red">25 – 100 poin</Badge>
              </div>
              <div className="info-box blue">
                <span className="ib-icon tone-blue"><Icon name="alert" size={15} /></span>
                Poin 75 ke atas berisiko skorsing dan pemanggilan orang tua.
              </div>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
