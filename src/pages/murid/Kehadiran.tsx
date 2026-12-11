import { useState } from "react";
import { Badge, Card, CardHead, EmptyState, Icon, PageHead, StatCard } from "../../components/ui";
import { useStore } from "../../store";
import { STATUS_ABSEN, fmtTanggal, rekapSiswa } from "../../lib/utils";
import type { StatusAbsen } from "../../types";

export function MuridKehadiran() {
  const { db, murid } = useStore();
  const [filter, setFilter] = useState<"semua" | StatusAbsen>("semua");
  if (!murid) return null;

  const rekap = rekapSiswa(db, murid.id);
  const semua = db.studentAttendance
    .filter((a) => a.studentId === murid.id)
    .sort((a, b) => b.tanggal.localeCompare(a.tanggal));
  const daftar = semua.filter((a) => filter === "semua" || a.status === filter);

  return (
    <>
      <PageHead
        title="Kehadiran Saya"
        sub="Rekap absensi yang dicatat oleh wali kelas. Hubungi wali kelas jika ada data yang keliru."
      />

      <div className="stat-grid">
        <StatCard label="Persentase hadir" value={`${rekap.persen}%`} note={`Dari ${rekap.total} hari tercatat`} icon="trend" tone="green" />
        <StatCard label="Hadir" value={rekap.hadir} note="Hari masuk sekolah" icon="check" tone="blue" />
        <StatCard label="Izin / sakit" value={rekap.izin + rekap.sakit} note={`${rekap.izin} izin · ${rekap.sakit} sakit`} icon="file" tone="amber" />
        <StatCard label="Alpa" value={rekap.alpa} note="Tanpa keterangan" icon="userx" tone="red" />
      </div>

      <Card>
        <CardHead
          title="Riwayat absensi"
          sub={`${daftar.length} catatan`}
          action={
            <select value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)} style={{ width: "auto" }}>
              <option value="semua">Semua status</option>
              <option value="hadir">Hadir</option>
              <option value="izin">Izin</option>
              <option value="sakit">Sakit</option>
              <option value="alpa">Alpa</option>
            </select>
          }
        />
        {daftar.length === 0 ? (
          <EmptyState icon="calendar" title="Belum ada catatan" sub="Belum ada absensi dengan status ini." />
        ) : (
          <div className="table-wrap">
            <table className="data stack-mobile">
              <thead>
                <tr><th>Tanggal</th><th>Status</th><th>Keterangan</th></tr>
              </thead>
              <tbody>
                {daftar.map((a) => {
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

      <div className="info-box blue" style={{ marginTop: 16 }}>
        <span className="ib-icon tone-blue"><Icon name="user" size={15} /></span>
        Akun murid bersifat <b style={{ margin: "0 3px" }}>lihat saja</b>. Hanya guru yang dapat
        mengubah data kehadiran, jurnal, dan pelanggaran.
      </div>
    </>
  );
}
