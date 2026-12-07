import { useState } from "react";
import { Badge, Card, CardHead, EmptyState, Icon, PageHead } from "../../components/ui";
import { useStore } from "../../store";
import { fmtTanggal, fmtTanggalPanjang, todayISO } from "../../lib/utils";

export function MuridJurnal() {
  const { db, murid } = useStore();
  const [mapel, setMapel] = useState("semua");
  if (!murid) return null;

  const jurnal = db.journals
    .filter((j) => j.kelas === murid.kelas)
    .filter((j) => mapel === "semua" || j.mapel === mapel)
    .sort((a, b) => b.tanggal.localeCompare(a.tanggal));

  const mapelList = Array.from(
    new Set(db.journals.filter((j) => j.kelas === murid.kelas).map((j) => j.mapel)),
  );

  return (
    <>
      <PageHead
        title="Jurnal Kelas"
        sub={`Catatan kegiatan belajar mengajar kelas ${murid.kelas}.`}
        action={
          <select value={mapel} onChange={(e) => setMapel(e.target.value)} style={{ width: "auto" }}>
            <option value="semua">Semua mapel</option>
            {mapelList.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
        }
      />

      <Card className="section">
        <CardHead
          title={`Agenda ${murid.kelas}`}
          sub={`${jurnal.length} pertemuan tercatat · ${fmtTanggalPanjang(todayISO())}`}
          action={<Badge tone="green"><Icon name="check" size={11} /> Hanya baca</Badge>}
        />
        {jurnal.length === 0 ? (
          <EmptyState icon="book" title="Belum ada jurnal" sub="Guru belum menulis jurnal untuk kelas ini." />
        ) : (
          jurnal.map((j) => (
            <div className="journal-card" key={j.id}>
              <div className="journal-top">
                <div>
                  <div className="journal-title">{j.materi}</div>
                  <div className="journal-meta">
                    <Badge tone="blue">{j.mapel}</Badge>
                    <Badge tone="slate">Jam ke-{j.jamKe}</Badge>
                    <Badge tone="violet">
                      {db.teachers.find((t) => t.id === j.teacherId)?.nama.split(",")[0] ?? "Guru"}
                    </Badge>
                  </div>
                </div>
                <span className="txt-small txt-muted nowrap">{fmtTanggal(j.tanggal)}</span>
              </div>
              <div className="journal-text">{j.kegiatan}</div>
              {j.catatan && <div className="journal-note">Catatan guru: {j.catatan}</div>}
              <div className="journal-foot">
                <span className="txt-small txt-muted">Kehadiran {j.hadir} dari {j.jumlah} murid</span>
              </div>
            </div>
          ))
        )}
      </Card>

      <div className="info-box blue">
        <span className="ib-icon tone-blue"><Icon name="book" size={15} /></span>
        Gunakan jurnal kelas untuk menyalin catatan materi jika kamu berhalangan hadir.
        Jurnal ditulis oleh guru pengampu masing-masing mata pelajaran.
      </div>
    </>
  );
}
