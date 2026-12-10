import { useEffect, useMemo, useState } from "react";
import { Avatar, Badge, Card, Icon, PageHead } from "../../components/ui";
import { useStore } from "../../store";
import {
  STATUS_SESI, fmtTanggalPanjang, kelasList, studentsOfKelas, tanggalSekolahTerakhir,
} from "../../lib/utils";
import { JAM_WAKTU, guruUntuk, hariJadwal, jadwalKelas } from "../../lib/jadwal";
import type { StatusSesi } from "../../types";

const OPTIONS: StatusSesi[] = ["hadir", "terlambat", "izin", "sakit", "alpa"];

export function AbsensiSesi() {
  const { db, guru, saveSessionAttendance } = useStore();
  const daftarKelas = kelasList(db);
  const [kelas, setKelas] = useState(guru?.waliKelas ?? daftarKelas[0] ?? "");
  const [tanggal, setTanggal] = useState(tanggalSekolahTerakhir());
  const [jam, setJam] = useState("1");
  const [rows, setRows] = useState<Record<string, { status: StatusSesi; catatan: string }>>({});

  const hari = hariJadwal(tanggal);
  const mapelHari = hari ? jadwalKelas(kelas)[hari] ?? [] : [];
  const mapel = mapelHari[Number(jam) - 1] ?? "";
  const kelasTanpaJadwal = Boolean(hari) && mapelHari.length === 0;
  const guruPengampu = guruUntuk(db.teachers, kelas, mapel)?.nama;
  const siswa = useMemo(() => studentsOfKelas(db, kelas), [db, kelas]);

  useEffect(() => {
    if (mapelHari.length > 0 && Number(jam) > mapelHari.length) setJam("1");
  }, [mapelHari.length, jam]);

  useEffect(() => {
    const berikut: Record<string, { status: StatusSesi; catatan: string }> = {};
    siswa.forEach((s) => {
      const ditemukan = db.sessionAttendance.find(
        (a) => a.tanggal === tanggal && a.kelas === kelas && a.jamKe === jam && a.studentId === s.id,
      );
      berikut[s.id] = { status: ditemukan?.status ?? "hadir", catatan: ditemukan?.catatan ?? "" };
    });
    setRows(berikut);
  }, [tanggal, kelas, jam, siswa, db.sessionAttendance]);

  const sudahTercatat = db.sessionAttendance.some(
    (a) => a.tanggal === tanggal && a.kelas === kelas && a.jamKe === jam,
  );

  const rekap = useMemo(() => {
    const hasil: Record<StatusSesi, number> = { hadir: 0, terlambat: 0, izin: 0, sakit: 0, alpa: 0 };
    siswa.forEach((s) => { hasil[rows[s.id]?.status ?? "hadir"] += 1; });
    return hasil;
  }, [rows, siswa]);

  const aturStatus = (id: string, status: StatusSesi) =>
    setRows((prev) => ({
      ...prev,
      [id]: { status, catatan: status === "hadir" ? "" : prev[id]?.catatan ?? "" },
    }));

  const aturCatatan = (id: string, catatan: string) =>
    setRows((prev) => ({ ...prev, [id]: { status: prev[id]?.status ?? "hadir", catatan } }));

  const simpan = () => {
    saveSessionAttendance(
      tanggal,
      kelas,
      jam,
      mapel,
      siswa.map((s) => ({
        studentId: s.id,
        status: rows[s.id]?.status ?? "hadir",
        catatan: rows[s.id]?.catatan,
      })),
    );
  };

  return (
    <>
      <PageHead
        title="Absensi per Jam"
        sub="Tandai kehadiran murid pada jam pelajaran sesuai jadwal. Jumlah hadir otomatis dipakai di jurnal."
        action={
          <button className="btn btn-primary" onClick={simpan} disabled={!mapel || !siswa.length}>
            <Icon name="check" size={15} /> Simpan absensi jam
          </button>
        }
      />

      <Card className="section">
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
          <label className="field">
            <span className="field-label">Tanggal</span>
            <input type="date" value={tanggal} onChange={(e) => setTanggal(e.target.value)} />
          </label>
          <label className="field">
            <span className="field-label">Jam pelajaran</span>
            <select value={jam} onChange={(e) => setJam(e.target.value)} disabled={!mapelHari.length}>
              {mapelHari.map((m, i) => (
                <option key={`${i}-${m}`} value={String(i + 1)}>
                  Jam {i + 1} · {JAM_WAKTU[i].mulai}–{JAM_WAKTU[i].selesai} · {m}
                </option>
              ))}
            </select>
          </label>
          <div className="spacer" />
          <div className="toolbar-actions">
            {!mapelHari.length ? (
              <Badge tone="slate">Tidak ada jadwal</Badge>
            ) : sudahTercatat ? (
              <Badge tone="green">Sudah tercatat</Badge>
            ) : (
              <Badge tone="amber">Belum diisi</Badge>
            )}
            {mapel && (
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  const berikut: typeof rows = {};
                  siswa.forEach((s) => { berikut[s.id] = { status: "hadir", catatan: "" }; });
                  setRows(berikut);
                }}
              >
                Tandai semua hadir
              </button>
            )}
          </div>
        </div>

        {!mapel ? (
          <div className="card-body">
            <div className="info-box amber">
              <span className="ib-icon tone-amber"><Icon name="calendar" size={15} /></span>
              {kelasTanpaJadwal
                ? `Jadwal ${kelas} belum tersedia. Kelas 10 dan 11 belum memakai absensi per jam karena jadwalnya belum disusun.`
                : "Tidak ada jam pelajaran pada tanggal ini (akhir pekan). Pilih tanggal hari sekolah."}
            </div>
          </div>
        ) : (
          <>
            <div className="card-body row-between" style={{ paddingBottom: 14 }}>
              <div>
                <div className="card-title">
                  {mapel} · {kelas}
                </div>
                <div className="card-sub">
                  Jam {jam} ({JAM_WAKTU[Number(jam) - 1].mulai}–{JAM_WAKTU[Number(jam) - 1].selesai}) ·{" "}
                  {guruPengampu ?? "guru pengampu belum diatur"} · {fmtTanggalPanjang(tanggal)}
                </div>
              </div>
              <div className="summary-strip">
                <span className="summary-pill dot-green"><b>{rekap.hadir}</b> Hadir</span>
                <span className="summary-pill dot-violet"><b>{rekap.terlambat}</b> Terlambat</span>
                <span className="summary-pill dot-blue"><b>{rekap.izin}</b> Izin</span>
                <span className="summary-pill dot-amber"><b>{rekap.sakit}</b> Sakit</span>
                <span className="summary-pill dot-red"><b>{rekap.alpa}</b> Alpa</span>
              </div>
            </div>

            <div className="absensi-list">
              {siswa.map((s) => {
                const baris = rows[s.id] ?? { status: "hadir" as StatusSesi, catatan: "" };
                return (
                  <div className="absensi-row" key={s.id}>
                    <div className="cell-user">
                      <Avatar nama={s.nama} tone={s.gender === "P" ? "violet" : "blue"} />
                      <div>
                        <div className="cell-name">{s.nama}</div>
                        <div className="cell-sub">No. Absen {s.noAbsen} · NIS {s.nis}</div>
                      </div>
                    </div>
                    <div className="seg" role="group" aria-label={`Status ${s.nama}`}>
                      {OPTIONS.map((opt) => (
                        <button
                          key={opt}
                          className={`seg-btn ${baris.status === opt ? "active" : ""}`}
                          data-tone={STATUS_SESI[opt].tone}
                          onClick={() => aturStatus(s.id, opt)}
                        >
                          {STATUS_SESI[opt].label}
                        </button>
                      ))}
                    </div>
                    {baris.status !== "hadir" && (
                      <div className="absensi-note">
                        <input
                          type="text"
                          placeholder={`Keterangan ${STATUS_SESI[baris.status].label.toLowerCase()} (opsional)`}
                          value={baris.catatan}
                          onChange={(e) => aturCatatan(s.id, e.target.value)}
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </Card>

      <div className="info-box blue" style={{ marginTop: 16 }}>
        <span className="ib-icon tone-blue"><Icon name="clipboard" size={15} /></span>
        Jadwal menentukan mapel tiap jam. Absensi sesi tersimpan per tanggal, kelas, dan jam, lalu
        dipakai untuk mengisi otomatis jumlah hadir pada Jurnal Harian.
      </div>
    </>
  );
}
