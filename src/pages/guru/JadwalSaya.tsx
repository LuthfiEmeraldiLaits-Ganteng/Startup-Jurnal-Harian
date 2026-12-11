import { Fragment } from "react";
import { Badge, Card, CardHead, EmptyState, Icon, PageHead, StatCard } from "../../components/ui";
import { useStore } from "../../store";
import { kelasList, labelMapelGuru } from "../../lib/utils";
import {
  HARI_JADWAL, ISTIRAHAT, JAM_HARI, JAM_WAKTU, guruUntuk, jadwalKelas, kategoriMapel,
} from "../../lib/jadwal";

const TONE = { umum: "slate", pilihan: "amber", kejuruan: "violet" } as const;
const LABEL = { umum: "Umum", pilihan: "Pilihan", kejuruan: "Kejuruan" } as const;

export function JadwalSayaPage() {
  const { db, guru } = useStore();
  if (!guru) return null;

  const daftarKelas = kelasList(db);

  /** Jam yang diampu guru ini, memakai guru paralel untuk mapel umum. */
  const mengajarPada = (hari: string, jam: number) =>
    daftarKelas
      .map((kelas) => ({ kelas, mapel: jadwalKelas(kelas)[hari]?.[jam - 1] ?? "" }))
      .filter(({ kelas, mapel }) => mapel && guruUntuk(db.teachers, kelas, mapel)?.id === guru.id);

  const jadwalSaya: Record<string, Array<{ kelas: string; mapel: string }>> = {};
  let totalJam = 0;
  HARI_JADWAL.forEach((hari, hariKe) => {
    for (let jam = 1; jam <= JAM_HARI[hariKe]; jam += 1) {
      const entri = mengajarPada(hari, jam);
      if (!entri.length) continue;
      jadwalSaya[`${hari}-${jam}`] = entri;
      totalJam += entri.length;
    }
  });

  const kelasDiampu = Array.from(
    new Set(Object.values(jadwalSaya).flat().map((e) => e.kelas)),
  ).sort();
  const jamPerHari = HARI_JADWAL.map((hari) =>
    Object.entries(jadwalSaya)
      .filter(([kunci]) => kunci.startsWith(`${hari}-`))
      .reduce((jumlah, [, entri]) => jumlah + entri.length, 0),
  );

  return (
    <>
      <PageHead
        title="Jadwal Saya"
        sub={`Jam mengajar ${guru.nama} (${labelMapelGuru(guru)}). Mapel umum ditampilkan memakai guru paralel sesuai kelompok kelas.`}
        action={
          guru.ketuaJurusan ? (
            <Badge tone="amber">Ketua Jurusan {guru.ketuaJurusan}</Badge>
          ) : undefined
        }
      />

      <div className="stat-grid">
        <StatCard
          label="Total jam mengajar"
          value={`${totalJam} jam`}
          note={`Pekan ini · ${kelasDiampu.length} kelas diampu`}
          icon="clock"
          tone="violet"
        />
        <StatCard
          label="Mata pelajaran"
          value={labelMapelGuru(guru)}
          note={
            guru.ketuaJurusan
              ? `Ketua Jurusan ${guru.ketuaJurusan}`
              : guru.waliKelas
                ? `Wali kelas ${guru.waliKelas}`
                : "Bukan wali kelas"
          }
          icon="book"
          tone="blue"
        />
        <StatCard
          label="Kelas diampu"
          value={kelasDiampu.join(", ") || "—"}
          note="Senin–Kamis 10 jam · Jumat 8 jam"
          icon="users"
          tone="green"
        />
      </div>

      <Card>
        <CardHead
          title="Jadwal mengajar pekan ini"
          sub={`${guru.nama.split(",")[0]} · hanya jam yang Anda ampu`}
          action={<Badge tone="violet">Guru pengampu</Badge>}
        />
        {totalJam === 0 ? (
          <EmptyState
            icon="calendar"
            title="Belum ada jam mengajar"
            sub="Jadwal untuk mapel Anda belum diatur pada pekan ini."
          />
        ) : (
          <div className="table-wrap">
            <table className="data stack-mobile schedule-stack">
              <thead>
                <tr>
                  <th style={{ width: 106 }}>Jam</th>
                  {HARI_JADWAL.map((hari, i) => (
                    <th key={hari}>
                      {hari}
                      <div className="cell-sub num">{jamPerHari[i]} jam</div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {JAM_WAKTU.map((waktu, indeksJam) => (
                  <Fragment key={waktu.jam}>
                    <tr className={HARI_JADWAL.some((h) => jadwalSaya[`${h}-${waktu.jam}`]?.length) ? undefined : "schedule-empty"}>
                      <td className="nowrap">
                        <div className="cell-name">Jam {waktu.jam}</div>
                        <div className="cell-sub num">{waktu.mulai}–{waktu.selesai}</div>
                      </td>
                      {HARI_JADWAL.map((hari, hariKe) => {
                        if (indeksJam >= JAM_HARI[hariKe]) {
                          return (
                            <td key={hari} className="txt-muted slot-empty" data-label={hari} style={{ textAlign: "center" }}>
                              —
                            </td>
                          );
                        }
                        const entri = jadwalSaya[`${hari}-${waktu.jam}`];
                        if (!entri?.length) {
                          return (
                            <td key={hari} className="txt-muted slot-empty" data-label={hari} style={{ textAlign: "center" }}>
                              <span className="txt-small">Kosong</span>
                            </td>
                          );
                        }
                        return (
                          <td key={hari} data-label={hari}>
                            {entri.map((e) => {
                              const kategori = kategoriMapel(e.kelas, e.mapel);
                              return (
                                <div key={e.kelas} style={{ marginBottom: 4 }}>
                                  <div className="cell-name" style={{ fontWeight: 600 }}>{e.kelas}</div>
                                  <div className="cell-sub">{e.mapel}</div>
                                  <div style={{ marginTop: 4 }}>
                                    <Badge tone={TONE[kategori]}>{LABEL[kategori]}</Badge>
                                  </div>
                                </div>
                              );
                            })}
                          </td>
                        );
                      })}
                    </tr>
                    {ISTIRAHAT.filter((b) => b.setelahJam === waktu.jam).map((b) => (
                      <tr className="jadwal-break" key={b.label}>
                        <td colSpan={HARI_JADWAL.length + 1}>
                          {b.label} · {b.mulai}–{b.selesai}
                        </td>
                      </tr>
                    ))}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <div className="info-box blue" style={{ marginTop: 16 }}>
        <span className="ib-icon tone-blue"><Icon name="calendar" size={15} /></span>
        Mapel umum diajar dua guru paralel: kelompok kelas pertama dan kedua. Tabel ini hanya
        menampilkan jam yang menjadi tanggung jawab Anda, jadi tidak ada jam guru lain.
      </div>
    </>
  );
}
