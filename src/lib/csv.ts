/** Bantu ekspor laporan tabel ke CSV yang bisa dibuka Excel/Sheets. */

function escapeCell(value: string | number | undefined) {
  const teks = String(value ?? "");
  return /[",\r\n]/.test(teks) ? `"${teks.replace(/"/g, '""')}"` : teks;
}

export function toCsv(headers: string[], rows: Array<Array<string | number | undefined>>) {
  return [headers, ...rows]
    .map((row) => row.map(escapeCell).join(","))
    .join("\r\n");
}

/** Unduh isi CSV sebagai berkas; BOM ditambahkan agar Excel membaca UTF-8. */
export function downloadCsv(namaBerkas: string, csv: string) {
  const blob = new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const tautan = document.createElement("a");
  tautan.href = url;
  tautan.download = namaBerkas;
  document.body.appendChild(tautan);
  tautan.click();
  tautan.remove();
  URL.revokeObjectURL(url);
}
