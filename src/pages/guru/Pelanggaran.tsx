import { useMemo, useState } from "react";
import {
  Avatar, Badge, Card, CardHead, EmptyState, Field, Icon, Modal, PageHead, StatCard,
} from "../../components/ui";
import { useStore } from "../../store";
import { JENIS_BERAT, JENIS_RINGAN, POIN_JENIS } from "../../data/seed";
import {
  KATEGORI_META, fmtTanggal, kelasList, poinStatus, rentangTanggal, semesterSekarang, studentById, todayISO, uid,
} from "../../lib/utils";
import { downloadCsv, toCsv } from "../../lib/csv";
import type { Kategori } from "../../types";

export function PelanggaranPage() {
  const { db, guru, addViolation, deleteViolation, notify } = useStore();
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState<"semua" | Kategori>("semua");
  const [cari, setCari] = useState("");

  const [form, setForm] = useState({
    studentId: "",
    kategori: "ringan" as Kategori,
    jenis: "",
    poin: 5,
    tanggal: todayISO(),
    tindakLanjut: "",
    keterangan: "",
    kelas: "",
  });

  const semester = semesterSekarang();
  const violationsSemester = db.violations.filter(
    (v) => v.tanggal >= semester.awal && v.tanggal <= semester.akhir,
  );
  const ringan = violationsSemester.filter((v) => v.kategori === "ringan");
  const berat = violationsSemester.filter((v) => v.kategori === "berat");
  const totalPoin = violationsSemester.reduce((s, v) => s + v.poin, 0);
  const poinRingan = ringan.reduce((s, v) => s + v.poin, 0);
  const poinBerat = berat.reduce((s, v) => s + v.poin, 0);

  const daftar = useMemo(() => {
    const q = cari.trim().toLowerCase();
    return [...db.violations]
      .filter((v) => filter === "semua" || v.kategori === filter)
      .filter((v) => {
        if (!q) return true;
        const s = studentById(db, v.studentId);
        return (
          v.jenis.toLowerCase().includes(q) ||
          (s?.nama.toLowerCase().includes(q) ?? false) ||
          (s?.kelas.toLowerCase().includes(q) ?? false)
        );
      })
      .sort((a, b) => b.tanggal.localeCompare(a.tanggal));
  }, [db, filter, cari]);

  const periodePoin = useMemo(
    () => rentangTanggal(
      db.violations
        .filter((v) => v.tanggal >= semester.awal && v.tanggal <= semester.akhir)
        .map((v) => v.tanggal),
    ),
    [db.violations, semester],
  );

  const opsiJenis = form.kategori === "ringan" ? JENIS_RINGAN : JENIS_BERAT;

  const pilihKategori = (kategori: Kategori) =>
    setForm((prev) => ({ ...prev, kategori, jenis: "", poin: 5 }));

  const bukaForm = () => {
    setForm({
      studentId: "", kategori: "ringan", jenis: "", poin: 5,
      tanggal: todayISO(), tindakLanjut: "", keterangan: "", kelas: "",
    });
    setOpen(true);
  };

  const simpan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.studentId || !form.jenis) {
      notify("Pilih siswa dan jenis pelanggaran terlebih dahulu.", "error");
      return;
    }
    addViolation({
      id: uid("v"),
      studentId: form.studentId,
      tanggal: form.tanggal,
      kategori: form.kategori,
      jenis: form.jenis,
      poin: Number(form.poin) || 0,
      tindakLanjut: form.tindakLanjut.trim() || "Menunggu tindak lanjut",
      keterangan: form.keterangan.trim() || undefined,
      teacherId: guru?.id ?? "t1",
    });
    setOpen(false);
  };

  const eksporPoin = () => {
    const perSiswa = db.students
      .map((s) => {
        const catatan = db.violations.filter(
          (v) => v.studentId === s.id && v.tanggal >= semester.awal && v.tanggal <= semester.akhir,
        );
        return {
          s,
          poin: catatan.reduce((total, v) => total + v.poin, 0),
          ringan: catatan.filter((v) => v.kategori === "ringan").length,
          berat: catatan.filter((v) => v.kategori === "berat").length,
          jumlah: catatan.length,
        };
      })
      .filter((r) => r.jumlah > 0)
      .sort((a, b) => b.poin - a.poin || a.s.nama.localeCompare(b.s.nama));

    if (!perSiswa.length) {
      notify("Belum ada pelanggaran tercatat untuk diekspor.", "error");
      return;
    }

    if (!periodePoin) return;
    const periodeAwal = periodePoin.awal;
    const periodeAkhir = periodePoin.akhir;

    const csv = toCsv(
      [
        "No", "NIS", "Nama", "Kelas", "Total Poin", "Jumlah Catatan", "Ringan", "Berat",
        "Status", "Periode Awal", "Periode Akhir",
      ],
      perSiswa.map((r, i) => [
        i + 1, r.s.nis, r.s.nama, r.s.kelas, r.poin, r.jumlah, r.ringan, r.berat,
        poinStatus(r.poin).label, periodeAwal, periodeAkhir,
      ]),
    );
    downloadCsv(`rekap-poin-pelanggaran-${periodeAwal}_sd_${periodeAkhir}.csv`, csv);
    notify(
      `Rekap poin ${perSiswa.length} siswa diunduh (periode ${periodeAwal} s.d. ${periodeAkhir}).`,
    );
  };

  const siswaTerpilih = form.kelas
    ? db.students.filter((s) => s.kelas === form.kelas)
    : db.students;

  return (
    <>
      <PageHead
        title="Pelanggaran Siswa"
        sub="Catat pelanggaran ringan dan berat, lengkap dengan poin dan tindak lanjut."
        action={
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button className="btn btn-ghost" onClick={eksporPoin}>
              <Icon name="download" size={15} /> Ekspor poin CSV
            </button>
            <button className="btn btn-primary" onClick={bukaForm}>
              <Icon name="plus" size={15} /> Catat pelanggaran
            </button>
          </div>
        }
      />

      {periodePoin ? (
        <div className="info-box blue" style={{ marginBottom: 16 }}>
          <span className="ib-icon tone-blue"><Icon name="calendar" size={15} /></span>
          Rekap poin CSV memuat seluruh {violationsSemester.length} catatan pelanggaran periode{" "}
          <b>{fmtTanggal(periodePoin.awal)}</b> sampai <b>{fmtTanggal(periodePoin.akhir)}</b>{" "}
          ({periodePoin.jumlahHari} hari tercatat), diurutkan dari poin terbanyak.
        </div>
      ) : (
        <div className="info-box amber" style={{ marginBottom: 16 }}>
          <span className="ib-icon tone-amber"><Icon name="alert" size={15} /></span>
          Belum ada catatan pelanggaran, jadi rekap poin CSV belum bisa diekspor.
        </div>
      )}

      <div className="stat-grid">
        <StatCard label="Total catatan" value={violationsSemester.length} note="Pelanggaran semester aktif" icon="file" tone="blue" />
        <StatCard label="Pelanggaran ringan" value={ringan.length} note={`${poinRingan} poin`} icon="alert" tone="amber" />
        <StatCard label="Pelanggaran berat" value={berat.length} note={`${poinBerat} poin`} icon="shield" tone="red" />
        <StatCard label="Total poin" value={totalPoin} note="Akumulasi semester aktif" icon="trend" tone="violet" />
      </div>

      <Card>
        <div className="toolbar">
          <div className="field grow">
            <span className="field-label">Cari</span>
            <div className="search-box">
              <Icon name="search" size={15} />
              <input
                type="search"
                placeholder="Nama siswa, kelas, atau jenis pelanggaran…"
                value={cari}
                onChange={(e) => setCari(e.target.value)}
              />
            </div>
          </div>
          <div className="field">
            <span className="field-label">Kategori</span>
            <select value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)}>
              <option value="semua">Semua kategori</option>
              <option value="ringan">Pelanggaran ringan</option>
              <option value="berat">Pelanggaran berat</option>
            </select>
          </div>
        </div>

        <div className="txt-small txt-muted" style={{ padding: "0 0 10px" }}>
          Daftar menampilkan seluruh catatan pelanggaran (semua semester).
        </div>
        {daftar.length === 0 ? (
          <EmptyState icon="shield" title="Tidak ada catatan" sub="Ubah filter atau catat pelanggaran baru." />
        ) : (
          <div className="table-wrap">
            <table className="data stack-mobile">
              <thead>
                <tr>
                  <th>Siswa</th>
                  <th>Pelanggaran</th>
                  <th>Kategori</th>
                  <th>Poin</th>
                  <th>Tindak lanjut</th>
                  <th>Tanggal</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {daftar.map((v) => {
                  const s = studentById(db, v.studentId);
                  const meta = KATEGORI_META[v.kategori];
                  return (
                    <tr key={v.id}>
                      <td data-label="Siswa">
                        <div className="cell-user">
                          <Avatar nama={s?.nama ?? "-"} size="sm" tone={v.kategori === "berat" ? "amber" : "blue"} />
                          <div>
                            <div className="cell-name">{s?.nama}</div>
                            <div className="cell-sub">{s?.kelas}</div>
                          </div>
                        </div>
                      </td>
                      <td data-label="Pelanggaran">
                        <div className="cell-name" style={{ fontWeight: 600 }}>{v.jenis}</div>
                        {v.keterangan && <div className="cell-sub">{v.keterangan}</div>}
                      </td>
                      <td data-label="Kategori"><Badge tone={meta.tone}>{v.kategori === "ringan" ? "Ringan" : "Berat"}</Badge></td>
                      <td data-label="Poin"><span className="poin-chip"><b>{v.poin}</b> poin</span></td>
                      <td className="txt-muted cell-limited" data-label="Tindak lanjut">{v.tindakLanjut}</td>
                      <td className="txt-muted nowrap" data-label="Tanggal">{fmtTanggal(v.tanggal)}</td>
                      <td data-label="Hapus">
                        <button
                          className="icon-btn danger"
                          aria-label="Hapus catatan"
                          onClick={() => deleteViolation(v.id)}
                        >
                          <Icon name="trash" size={15} />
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

      <div className="grid grid-2 section" style={{ marginTop: 16 }}>
        <Card>
          <CardHead title="Pelanggaran ringan" sub="Poin 5 – 15" action={<Badge tone="amber">Pembinaan</Badge>} />
          <div className="card-body" style={{ paddingTop: 10 }}>
            <div className="subject-list">
              {JENIS_RINGAN.map((j) => (
                <div className="subject-item" key={j}>
                  <span>{j}</span>
                  <span className="poin-chip"><b>{POIN_JENIS[j]}</b> poin</span>
                </div>
              ))}
            </div>
          </div>
        </Card>
        <Card>
          <CardHead title="Pelanggaran berat" sub="Poin 25 – 100" action={<Badge tone="red">Sanksi</Badge>} />
          <div className="card-body" style={{ paddingTop: 10 }}>
            <div className="subject-list">
              {JENIS_BERAT.map((j) => (
                <div className="subject-item" key={j}>
                  <span>{j}</span>
                  <span className="poin-chip"><b>{POIN_JENIS[j]}</b> poin</span>
                </div>
              ))}
            </div>
          </div>
        </Card>
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Catat pelanggaran siswa"
        wide
        footer={
          <>
            <button className="btn btn-ghost" onClick={() => setOpen(false)}>Batal</button>
            <button className="btn btn-primary" onClick={simpan}>
              <Icon name="check" size={15} /> Simpan catatan
            </button>
          </>
        }
      >
        <form className="form-grid" onSubmit={simpan}>
          <Field label="Kelas siswa">
            <select
              value={form.kelas}
              onChange={(e) => setForm((p) => ({ ...p, kelas: e.target.value, studentId: "" }))}
            >
              <option value="">Semua kelas</option>
              {kelasList(db).map((k) => <option key={k} value={k}>{k}</option>)}
            </select>
          </Field>
          <Field label="Siswa">
            <select
              value={form.studentId}
              onChange={(e) => setForm((p) => ({ ...p, studentId: e.target.value }))}
              required
            >
              <option value="">Pilih siswa…</option>
              {siswaTerpilih.map((s) => (
                <option key={s.id} value={s.id}>{s.nama} — {s.kelas}</option>
              ))}
            </select>
          </Field>

          <Field label="Kategori pelanggaran" className="full">
            <div className="seg" style={{ width: "100%" }}>
              {(["ringan", "berat"] as Kategori[]).map((k) => (
                <button
                  type="button"
                  key={k}
                  className={`seg-btn ${form.kategori === k ? "active" : ""}`}
                  data-tone={KATEGORI_META[k].tone}
                  style={{ flex: 1 }}
                  onClick={() => pilihKategori(k)}
                >
                  {k === "ringan" ? "Pelanggaran Ringan" : "Pelanggaran Berat"}
                </button>
              ))}
            </div>
          </Field>

          <Field label="Jenis pelanggaran" className="full">
            <select
              value={form.jenis}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  jenis: e.target.value,
                  poin: POIN_JENIS[e.target.value] ?? p.poin,
                }))
              }
              required
            >
              <option value="">Pilih jenis pelanggaran…</option>
              {opsiJenis.map((j) => (
                <option key={j} value={j}>{j} ({POIN_JENIS[j]} poin)</option>
              ))}
            </select>
          </Field>

          <Field label="Poin">
            <input
              type="number"
              min={1}
              max={100}
              value={form.poin}
              onChange={(e) => setForm((p) => ({ ...p, poin: Number(e.target.value) }))}
            />
          </Field>
          <Field label="Tanggal kejadian">
            <input
              type="date"
              value={form.tanggal}
              onChange={(e) => setForm((p) => ({ ...p, tanggal: e.target.value }))}
            />
          </Field>

          <Field label="Tindak lanjut" className="full">
            <input
              type="text"
              placeholder="Contoh: teguran lisan, pemanggilan orang tua, konseling BK"
              value={form.tindakLanjut}
              onChange={(e) => setForm((p) => ({ ...p, tindakLanjut: e.target.value }))}
            />
          </Field>
          <Field label="Keterangan kejadian" className="full">
            <textarea
              placeholder="Kronologi singkat kejadian (opsional)"
              value={form.keterangan}
              onChange={(e) => setForm((p) => ({ ...p, keterangan: e.target.value }))}
              style={{ minHeight: 68 }}
            />
          </Field>
        </form>
      </Modal>
    </>
  );
}
