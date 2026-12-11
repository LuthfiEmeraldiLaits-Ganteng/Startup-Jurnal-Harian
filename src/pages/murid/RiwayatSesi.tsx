import { useMemo, useState } from "react";
import { Badge, Card, CardHead, EmptyState, Icon, PageHead } from "../../components/ui";
import { useStore } from "../../store";
import { guruUntuk } from "../../lib/jadwal";
import { STATUS_SESI, fmtTanggal, fmtTanggalPanjang } from "../../lib/utils";
import type { StatusSesi } from "../../types";

export function MuridRiwayatSesi() {
  const { db, murid } = useStore();
  const [tanggal, setTanggal] = useState("");
  const [status, setStatus] = useState<"semua" | StatusSesi>("semua");

  const semua = useMemo(() => {
    if (!murid) return [];
    return db.sessionAttendance
      .filter((a) => a.studentId === murid.id)
      .sort(
        (a, b) =>
          b.tanggal.localeCompare(a.tanggal) || Number(b.jamKe) - Number(a.jamKe),
      );
  }, [db.sessionAttendance, murid]);

  if (!murid) return null;

  const rekap: Record<StatusSesi, number> = {
    hadir: 0, terlambat: 0, izin: 0, sakit: 0, alpa: 0,
  };
  semua.forEach((a) => { rekap[a.status] += 1; });

  const daftar = semua.filter(
    (a) =>
      (status === "semua" || a.status === status) &&
      (!tanggal || a.tanggal === tanggal),
  );
  const adaFilter = Boolean(tanggal) || status !== "semua";
  const persenHadir = semua.length
    ? Math.round((rekap.hadir / semua.length) * 100)
    : 0;

  return (
    <>
      <PageHead
        title="Riwayat Absensi per Jam"
        sub={`Seluruh absensi jam pelajaran yang dicatat guru untukmu di kelas ${murid.kelas}. Kamu hanya dapat melihat data.`}
      />

      <Card className="section">
        <CardHead
          title="Ringkasan kelima status"
          sub={`${semua.length} jam tercatat · ${persenHadir}% hadir`}
          action={<Badge tone="violet">Lihat saja</Badge>}
        />
        <div className="card-body">
          <div className="summary-strip">
            <span className="summary-pill dot-green"><b>{rekap.hadir}</b> Hadir</span>
            <span className="summary-pill dot-violet"><b>{rekap.terlambat}</b> Terlambat</span>
            <span className="summary-pill dot-blue"><b>{rekap.izin}</b> Izin</span>
            <span className="summary-pill dot-amber"><b>{rekap.sakit}</b> Sakit</span>
            <span className="summary-pill dot-red"><b>{rekap.alpa}</b> Alpa</span>
          </div>
        </div>
      </Card>

      <Card className="section">
        <div className="toolbar">
          <label className="field">
            <span className="field-label">Filter tanggal</span>
            <input type="date" value={tanggal} onChange={(e) => setTanggal(e.target.value)} />
          </label>
          <label className="field">
            <span className="field-label">Filter status</span>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as "semua" | StatusSesi)}
            >
              <option value="semua">Semua status</option>
              <option value="hadir">Hadir</option>
              <option value="terlambat">Terlambat</option>
              <option value="izin">Izin</option>
              <option value="sakit">Sakit</option>
              <option value="alpa">Alpa</option>
            </select>
          </label>
          <div className="spacer" />
          <div className="toolbar-actions">
            <span className="txt-small txt-muted">{daftar.length} jam</span>
            {adaFilter && (
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => { setTanggal(""); setStatus("semua"); }}
              >
                Reset filter
              </button>
            )}
          </div>
        </div>

        <div className="card-body row-between" style={{ paddingBottom: 14 }}>
          <div>
            <div className="card-title">Daftar absensi jam pelajaran</div>
            <div className="card-sub">
              {tanggal ? fmtTanggalPanjang(tanggal) : "Semua tanggal"}
              {" · "}
              {status === "semua" ? "Semua status" : `Status ${STATUS_SESI[status].label}`}
            </div>
          </div>
        </div>

        {daftar.length === 0 ? (
          semua.length === 0 ? (
            <EmptyState
              icon="clock"
              title="Belum ada absensi per jam"
              sub="Guru belum mengisi absensi jam pelajaran untuk kelasmu."
            />
          ) : (
            <EmptyState
              icon="calendar"
              title="Tidak ada data pada filter ini"
              sub="Coba ubah tanggal atau pilih status lain."
            />
          )
        ) : (
          <div className="table-wrap">
            <table className="data stack-mobile">
              <thead>
                <tr>
                  <th>Tanggal</th>
                  <th>Jam</th>
                  <th>Mata pelajaran</th>
                  <th>Guru pengampu</th>
                  <th>Status</th>
                  <th>Keterangan</th>
                </tr>
              </thead>
              <tbody>
                {daftar.map((a) => {
                  const meta = STATUS_SESI[a.status];
                  return (
                    <tr key={a.id}>
                      <td className="nowrap" data-label="Tanggal">{fmtTanggal(a.tanggal)}</td>
                      <td className="nowrap" data-label="Jam">Jam {a.jamKe}</td>
                      <td data-label="Mata pelajaran">{a.mapel}</td>
                      <td data-label="Guru pengampu">{guruUntuk(db.teachers, murid.kelas, a.mapel)?.nama ?? "—"}</td>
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

      <div className="info-box blue">
        <span className="ib-icon tone-blue"><Icon name="clock" size={15} /></span>
        Absensi per jam diisi guru pengampu pada tiap jam pelajaran. Jika ada data yang keliru,
        hubungi guru pengampu atau wali kelasmu.
      </div>
    </>
  );
}
