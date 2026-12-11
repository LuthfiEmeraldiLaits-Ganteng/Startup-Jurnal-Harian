import { Badge, Card, CardHead, Icon, PageHead } from "../../components/ui";
import { useStore } from "../../store";
import { KURIKULUM, MAPEL_UMUM, jurusanDariKelas } from "../../data/mapel";
import { kelasList } from "../../lib/utils";

function JurusanKelas({ jurusan, daftar }: { jurusan: string; daftar: string[] }) {
  return daftar.filter((k) => k.startsWith(`${jurusan} `)).join(", ");
}

export function MapelPage() {
  const { db } = useStore();
  const semuaKelas = kelasList(db);

  return (
    <>
      <PageHead
        title="Mata Pelajaran"
        sub="Contoh susunan mapel umum, mapel pilihan, dan mapel kejuruan yang dipelajari setiap kelas."
      />

      <div className="grid grid-2">
        {Object.values(KURIKULUM).map((k) => {
          const murid = db.students.filter((s) => jurusanDariKelas(s.kelas) === k.jurusan).length;
          const ketua = db.teachers.find((t) => t.ketuaJurusan === k.jurusan);
          return (
            <Card key={k.jurusan}>
              <CardHead
                title={`Jurusan ${k.jurusan}`}
                sub={JurusanKelas({ jurusan: k.jurusan, daftar: semuaKelas })}
                action={<Badge tone="blue">{murid} murid</Badge>}
              />
              <div className="card-body stack" style={{ gap: 14 }}>
                <div className="subject-item ketua-item">
                  <span className="txt-small txt-muted">Ketua jurusan</span>
                  <span className="txt-small txt-strong">{ketua?.nama ?? "Belum ditetapkan"}</span>
                </div>

                <div>
                  <div className="txt-small txt-muted" style={{ marginBottom: 6 }}>Mapel umum</div>
                  <div className="subject-list">
                    {MAPEL_UMUM.map((m) => (
                      <div className="subject-item" key={m}>
                        <span>{m}</span>
                        <Badge tone="slate">Umum</Badge>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="txt-small txt-muted" style={{ marginBottom: 6 }}>Mapel pilihan</div>
                  <div className="subject-list">
                    <div className="subject-item">
                      <span>{k.pilihan}</span>
                      <Badge tone="amber">Pilihan</Badge>
                    </div>
                  </div>
                </div>

                <div>
                  <div className="txt-small txt-muted" style={{ marginBottom: 6 }}>Mapel kejuruan</div>
                  <div className="subject-list">
                    {k.kejuruan.map((m) => (
                      <div className="subject-item" key={m}>
                        <span>{m}</span>
                        <Badge tone="violet">Kejuruan</Badge>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      <div className="info-box blue" style={{ marginTop: 16 }}>
        <span className="ib-icon tone-blue"><Icon name="book" size={15} /></span>
        Daftar ini dipakai di form Jurnal Harian: pilihan mapel otomatis menyesuaikan jurusan kelas
        yang dipilih. Mapel kejuruan dan mapel pilihan dapat berbeda tiap jurusan.
      </div>
    </>
  );
}
