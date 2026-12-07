import { Card, CardHead, Icon, PageHead } from "../../components/ui";
import { JadwalTable } from "../../components/JadwalTable";
import { useStore } from "../../store";

export function MuridJadwal() {
  const { murid } = useStore();
  if (!murid) return null;

  return (
    <>
      <PageHead
        title="Jadwal Kelas"
        sub={`Jadwal pelajaran kelas ${murid.kelas}: Senin–Kamis 10 jam, Jumat 8 jam.`}
      />

      <Card>
        <CardHead title={`Jadwal ${murid.kelas}`} sub="Senin–Kamis 10 jam · Jumat 8 jam" />
        <JadwalTable kelas={murid.kelas} />
      </Card>

      <div className="info-box blue" style={{ marginTop: 16 }}>
        <span className="ib-icon tone-blue"><Icon name="calendar" size={15} /></span>
        Satu jam pelajaran 45 menit. Istirahat 09.15–09.30 dan ISHOMA 11.45–12.15; hari Jumat
        berakhir pukul 13.45. Hubungi wali kelas jika ada perubahan jadwal.
      </div>
    </>
  );
}
