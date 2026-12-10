import { useState } from "react";
import { Card, CardHead, Icon, PageHead } from "../../components/ui";
import { JadwalTable } from "../../components/JadwalTable";
import { useStore } from "../../store";
import { kelasList, studentsOfKelas } from "../../lib/utils";
import { tanggalTerakhirUntukHari } from "../../lib/jadwal";

export function JadwalPage() {
  const { db, guru, buatJurnalDariJadwal, notify } = useStore();
  const daftarKelas = kelasList(db);
  const [kelas, setKelas] = useState(guru?.waliKelas ?? daftarKelas[0] ?? "");

  const blokJam = (jam: number) => {
    const awal = jam % 2 === 1 ? jam : jam - 1;
    return `${awal} - ${awal + 1}`;
  };

  const pilihJam = (info: { hari: string; jam: number; mapel: string; guru?: string }) => {
    buatJurnalDariJadwal({
      tanggal: tanggalTerakhirUntukHari(info.hari),
      kelas,
      mapel: info.mapel,
      jamKe: blokJam(info.jam),
      jamSesi: String(info.jam),
      guruPengampu: info.guru,
    });
    notify(`Form jurnal ${info.mapel} · ${kelas} diisi dari jadwal ${info.hari} jam ${info.jam}.`);
  };

  return (
    <>
      <PageHead
        title="Jadwal Pelajaran"
        sub="Jadwal pekanan setiap kelas beserta guru pengampu: Senin–Kamis 10 jam, Jumat 8 jam."
      />

      <Card>
        <div className="toolbar">
          <label className="field">
            <span className="field-label">Kelas</span>
            <select value={kelas} onChange={(e) => setKelas(e.target.value)}>
              {daftarKelas.map((k) => (
                <option key={k} value={k}>
                  {k}{k === guru?.waliKelas ? " · kelas binaan" : ""}
                </option>
              ))}
            </select>
          </label>
          <div className="spacer" />
          <span className="txt-small txt-muted">
            Klik jam untuk menulis jurnal · {studentsOfKelas(db, kelas).length} murid
          </span>
        </div>
        <CardHead title={`Jadwal ${kelas}`} sub="Senin–Kamis 10 jam · Jumat 8 jam" />
        <JadwalTable kelas={kelas} onPilihJam={pilihJam} />
      </Card>

      <div className="info-box blue" style={{ marginTop: 16 }}>
        <span className="ib-icon tone-blue"><Icon name="calendar" size={15} /></span>
        Satu jam pelajaran 45 menit. Istirahat 09.15–09.30 dan ISHOMA 11.45–12.15. Hari Jumat
        berakhir setelah jam ke-8 pukul 13.45. Klik salah satu jam pada tabel untuk membuka form
        Jurnal Harian yang tanggal, kelas, mapel, jam ke, guru pengampu, dan jumlah hadirnya (dari
        absensi jam tersebut) sudah terisi otomatis.
      </div>
    </>
  );
}
