import { Fragment } from "react";
import { EmptyState } from "./ui";
import { useStore } from "../store";
import {
  HARI_JADWAL, ISTIRAHAT, JAM_WAKTU, guruUntuk, jadwalKelas, kategoriMapel,
} from "../lib/jadwal";

const LABEL = { umum: "Umum", pilihan: "Pilihan", kejuruan: "Kejuruan" } as const;

function namaGuru(nama?: string) {
  return nama ? nama.split(",")[0] : "Guru pengampu belum diatur";
}

export function JadwalTable({
  kelas, onPilihJam,
}: {
  kelas: string;
  onPilihJam?: (info: { hari: string; jam: number; mapel: string; guru?: string }) => void;
}) {
  const { db } = useStore();
  const jadwal = jadwalKelas(kelas);
  const adaJadwal = HARI_JADWAL.some((hari) => (jadwal[hari]?.length ?? 0) > 0);

  if (!adaJadwal) {
    return (
      <EmptyState
        icon="calendar"
        title="Jadwal belum tersedia"
        sub="Jadwal kelas ini belum tersedia."
      />
    );
  }

  return (
    <div className="table-wrap">
      <table className="data stack-mobile schedule-stack">
        <thead>
          <tr>
            <th style={{ width: 106 }}>Jam</th>
            {HARI_JADWAL.map((hari) => <th key={hari}>{hari}</th>)}
          </tr>
        </thead>
        <tbody>
          {JAM_WAKTU.map((waktu, jam) => (
            <Fragment key={waktu.jam}>
              <tr>
                <td className="nowrap">
                  <div className="cell-name">Jam {waktu.jam}</div>
                  <div className="cell-sub num">{waktu.mulai}–{waktu.selesai}</div>
                </td>
                {HARI_JADWAL.map((hari) => {
                  const mapel = jadwal[hari][jam];
                  if (!mapel) {
                    return (
                      <td key={hari} className="txt-muted slot-empty" data-label={hari} style={{ textAlign: "center" }}>
                        —
                      </td>
                    );
                  }
                  const guru = guruUntuk(db.teachers, kelas, mapel)?.nama;
                  const kategori = kategoriMapel(kelas, mapel);
                  const pilih = onPilihJam
                    ? () => onPilihJam({ hari, jam: jam + 1, mapel, guru })
                    : undefined;
                  return (
                    <td
                      key={hari}
                      className={pilih ? "slot-cell" : undefined}
                      data-label={hari}
                      role={pilih ? "button" : undefined}
                      tabIndex={pilih ? 0 : undefined}
                      title={pilih ? `Klik untuk membuat jurnal ${mapel} · ${kelas} · ${hari} jam ${jam + 1}` : undefined}
                      onClick={pilih}
                      onKeyDown={pilih ? (e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          pilih();
                        }
                      } : undefined}
                    >
                      <div className="cell-name" style={{ fontWeight: 600 }}>{mapel}</div>
                      <div className="slot-meta" title={guru}>
                        <span className="cell-sub">{namaGuru(guru)}</span>
                        <span className={`slot-kind kind-${kategori}`}>{LABEL[kategori]}</span>
                      </div>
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
  );
}
