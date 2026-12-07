import { Badge, Card, CardHead, EmptyState, Icon, PageHead, Progress } from "../../components/ui";
import { useStore } from "../../store";
import { JENIS_BERAT, JENIS_RINGAN, POIN_JENIS } from "../../data/seed";
import { KATEGORI_META, fmtTanggal, poinStatus, studentTotalPoin } from "../../lib/utils";

export function MuridPelanggaran() {
  const { db, murid } = useStore();
  if (!murid) return null;

  const poin = studentTotalPoin(db, murid.id);
  const status = poinStatus(poin);
  const riwayat = db.violations
    .filter((v) => v.studentId === murid.id)
    .sort((a, b) => b.tanggal.localeCompare(a.tanggal));

  return (
    <>
      <PageHead
        title="Kedisiplinan Saya"
        sub="Catatan pelanggaran dan akumulasi poin yang kamu terima."
      />

      <div className="grid grid-2 section">
        <Card>
          <CardHead title="Akumulasi poin" sub="Batas tindakan sekolah: 75 poin" action={<Badge tone={status.tone}>{status.label}</Badge>} />
          <div className="card-body">
            <div className="row" style={{ alignItems: "baseline", gap: 6, marginBottom: 10 }}>
              <span style={{ fontSize: 34, fontWeight: 800, letterSpacing: "-0.03em" }}>{poin}</span>
              <span className="txt-muted">/ 75 poin</span>
            </div>
            <Progress value={(poin / 75) * 100} tone={poin >= 50 ? "red" : poin >= 25 ? "amber" : "green"} />
            <div className="txt-small txt-muted" style={{ marginTop: 9 }}>{status.note}</div>
          </div>
        </Card>

        <Card>
          <CardHead title="Ringkasan catatan" />
          <div className="card-body row" style={{ gap: 12 }}>
            <div className="mini-stat" style={{ flex: 1 }}>
              <b>{riwayat.filter((v) => v.kategori === "ringan").length}</b>
              <span>Ringan</span>
            </div>
            <div className="mini-stat" style={{ flex: 1 }}>
              <b>{riwayat.filter((v) => v.kategori === "berat").length}</b>
              <span>Berat</span>
            </div>
            <div className="mini-stat" style={{ flex: 1 }}>
              <b>{riwayat.length}</b>
              <span>Total</span>
            </div>
          </div>
        </Card>
      </div>

      <div className="grid grid-main">
        <Card>
          <CardHead title="Riwayat pelanggaran" sub={`${riwayat.length} catatan`} />
          <div className="card-body">
            {riwayat.length === 0 ? (
              <EmptyState icon="check" title="Bersih!" sub="Tidak ada catatan pelanggaran untukmu." />
            ) : (
              riwayat.map((v) => (
                <div className="violation-card" key={v.id}>
                  <div className="violation-top">
                    <div>
                      <div className="violation-name">{v.jenis}</div>
                      <div className="violation-meta">
                        {fmtTanggal(v.tanggal)} · {v.poin} poin
                      </div>
                      <div className="violation-meta">Tindak lanjut: {v.tindakLanjut}</div>
                      {v.keterangan && <div className="violation-meta">{v.keterangan}</div>}
                    </div>
                    <Badge tone={KATEGORI_META[v.kategori].tone}>
                      {v.kategori === "ringan" ? "Ringan" : "Berat"}
                    </Badge>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card>
          <CardHead title="Daftar poin pelanggaran" sub="Tata tertib sekolah" />
          <div className="card-body">
            <div className="txt-small txt-strong" style={{ color: "#b45309", marginBottom: 7 }}>RINGAN</div>
            <div className="subject-list">
              {JENIS_RINGAN.slice(0, 4).map((j) => (
                <div className="subject-item" key={j}>
                  <span className="txt-small">{j}</span>
                  <span className="poin-chip"><b>{POIN_JENIS[j]}</b></span>
                </div>
              ))}
            </div>
            <div className="txt-small txt-strong" style={{ color: "#b91c1c", margin: "13px 0 7px" }}>BERAT</div>
            <div className="subject-list">
              {JENIS_BERAT.slice(0, 4).map((j) => (
                <div className="subject-item" key={j}>
                  <span className="txt-small">{j}</span>
                  <span className="poin-chip"><b>{POIN_JENIS[j]}</b></span>
                </div>
              ))}
            </div>
            <div className="info-box amber" style={{ marginTop: 13 }}>
              <span className="ib-icon tone-amber"><Icon name="alert" size={15} /></span>
              Sanksi bertingkat berlaku sesuai jumlah poin. Kamu dapat berdiskusi dengan wali kelas
              untuk pembinaan.
            </div>
          </div>
        </Card>
      </div>
    </>
  );
}
