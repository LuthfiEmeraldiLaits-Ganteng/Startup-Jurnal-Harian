import { useMemo, useState } from "react";
import {
  Avatar, Badge, Card, EmptyState, Icon, Modal, PageHead,
} from "../../components/ui";
import { useStore } from "../../store";
import {
  KATEGORI_META, fmtTanggal, kelasList, poinStatus, rekapSiswa,
  studentTotalPoin,
} from "../../lib/utils";

export function SiswaPage() {
  const { db } = useStore();
  const [cari, setCari] = useState("");
  const [kelas, setKelas] = useState("semua");
  const [detailId, setDetailId] = useState<string | null>(null);

  const daftar = useMemo(() => {
    const q = cari.trim().toLowerCase();
    return db.students
      .filter((s) => kelas === "semua" || s.kelas === kelas)
      .filter((s) => !q || s.nama.toLowerCase().includes(q) || s.nis.includes(q))
      .map((s) => ({
        ...s,
        poin: studentTotalPoin(db, s.id),
        rekap: rekapSiswa(db, s.id),
      }));
  }, [db, cari, kelas]);

  const detail = detailId ? daftar.find((s) => s.id === detailId) : null;
  const pelanggaranDetail = detail
    ? db.violations
        .filter((v) => v.studentId === detail.id)
        .sort((a, b) => b.tanggal.localeCompare(a.tanggal))
    : [];
  const status = detail ? poinStatus(detail.poin) : null;

  return (
    <>
      <PageHead
        title="Data Siswa"
        sub="Pantau kehadiran dan akumulasi poin kedisiplinan setiap murid."
      />

      <Card>
        <div className="toolbar">
          <div className="field grow">
            <span className="field-label">Cari siswa</span>
            <div className="search-box">
              <Icon name="search" size={15} />
              <input
                type="search"
                placeholder="Nama atau NIS…"
                value={cari}
                onChange={(e) => setCari(e.target.value)}
              />
            </div>
          </div>
          <div className="field">
            <span className="field-label">Kelas</span>
            <select value={kelas} onChange={(e) => setKelas(e.target.value)}>
              <option value="semua">Semua kelas</option>
              {kelasList(db).map((k) => <option key={k} value={k}>{k}</option>)}
            </select>
          </div>
          <div className="spacer" />
          <span className="txt-small txt-muted">{daftar.length} siswa</span>
        </div>

        {daftar.length === 0 ? (
          <EmptyState icon="users" title="Siswa tidak ditemukan" sub="Coba kata kunci atau kelas lain." />
        ) : (
          <div className="table-wrap">
            <table className="data stack-mobile">
              <thead>
                <tr>
                  <th>Siswa</th>
                  <th>Kelas</th>
                  <th>Kehadiran</th>
                  <th>Poin</th>
                  <th>Status kedisiplinan</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {daftar.map((s) => {
                  const st = poinStatus(s.poin);
                  return (
                    <tr key={s.id}>
                      <td data-label="Siswa">
                        <div className="cell-user">
                          <Avatar nama={s.nama} tone={s.gender === "P" ? "violet" : "blue"} />
                          <div>
                            <div className="cell-name">{s.nama}</div>
                            <div className="cell-sub">No. {s.noAbsen} · NIS {s.nis}</div>
                          </div>
                        </div>
                      </td>
                      <td data-label="Kelas"><Badge tone="slate">{s.kelas}</Badge></td>
                      <td data-label="Kehadiran">
                        <div className="row" style={{ gap: 8, flexWrap: "nowrap" }}>
                          <span className="txt-strong num" style={{ width: 34 }}>{s.rekap.persen}%</span>
                          <div style={{ width: 64 }}>
                            <div className="progress">
                              <div
                                className={`progress-fill tone-${s.rekap.persen >= 90 ? "green" : s.rekap.persen >= 75 ? "amber" : "red"}`}
                                style={{ width: `${s.rekap.persen}%` }}
                              />
                            </div>
                          </div>
                        </div>
                      </td>
                      <td data-label="Poin"><span className="poin-chip"><b>{s.poin}</b> poin</span></td>
                      <td data-label="Status"><Badge tone={st.tone}>{st.label}</Badge></td>
                      <td data-label="Detail">
                        <button className="btn btn-ghost btn-sm" onClick={() => setDetailId(s.id)}>
                          Detail
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal open={!!detail} onClose={() => setDetailId(null)} title="Detail siswa" wide>
        {detail && (
          <>
            <div className="detail-hero">
              <Avatar nama={detail.nama} size="lg" tone="blue" />
              <div>
                <div className="detail-name">{detail.nama}</div>
                <div className="detail-sub">
                  NIS {detail.nis} · {detail.kelas} · No. Absen {detail.noAbsen} · {detail.gender === "P" ? "Perempuan" : "Laki-laki"}
                </div>
              </div>
              <span style={{ marginLeft: "auto" }}>
                {status && <Badge tone={status.tone}>{status.label}</Badge>}
              </span>
            </div>

            <div className="mini-grid">
              <div className="mini-stat"><b>{detail.rekap.persen}%</b><span>Kehadiran</span></div>
              <div className="mini-stat"><b>{detail.rekap.hadir}</b><span>Hadir</span></div>
              <div className="mini-stat"><b>{detail.rekap.sakit + detail.rekap.izin + detail.rekap.alpa}</b><span>Tidak hadir</span></div>
              <div className="mini-stat"><b>{detail.poin}</b><span>Poin</span></div>
            </div>

            {status && (
              <div className={`info-box ${status.tone === "red" ? "red" : status.tone === "amber" ? "amber" : "green"}`} style={{ marginBottom: 14 }}>
                <span className={`ib-icon tone-${status.tone}`}><Icon name="shield" size={15} /></span>
                <span><b>{status.label}.</b> {status.note}.</span>
              </div>
            )}

            <div className="card-title" style={{ marginBottom: 8 }}>Riwayat pelanggaran</div>
            {pelanggaranDetail.length === 0 ? (
              <EmptyState icon="check" title="Tidak ada pelanggaran" sub="Siswa ini belum memiliki catatan pelanggaran." />
            ) : (
              pelanggaranDetail.map((v) => (
                <div className="violation-card" key={v.id}>
                  <div className="violation-top">
                    <div>
                      <div className="violation-name">{v.jenis}</div>
                      <div className="violation-meta">
                        {fmtTanggal(v.tanggal)} · {v.tindakLanjut}
                      </div>
                      {v.keterangan && <div className="violation-meta">{v.keterangan}</div>}
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <Badge tone={KATEGORI_META[v.kategori].tone}>
                        {v.kategori === "ringan" ? "Ringan" : "Berat"}
                      </Badge>
                      <div className="violation-meta">{v.poin} poin</div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </>
        )}
      </Modal>
    </>
  );
}
