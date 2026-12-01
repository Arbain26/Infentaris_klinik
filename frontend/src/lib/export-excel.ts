import ExcelJS from 'exceljs';
import { Transaksi, StokBarang, PengaturanKlinik } from './types';
import { LOGO_AISYIYAH_BASE64 } from './logo-data';
import { formatDateIndo } from './utils';

export async function exportToExcel(
  transaksiList: Transaksi[],
  pengaturan: PengaturanKlinik,
  filterInfo: {
    tahun?: string;
    bulan?: string;
    dari_tanggal?: string;
    sampai_tanggal?: string;
  }
) {
  const pengeluaranItems = transaksiList.filter((i) => i.jenis !== 'Pemasukan');
  const pemasukanItems = transaksiList.filter((i) => i.jenis === 'Pemasukan');

  const bulanNama = [
    '',
    'Januari',
    'Februari',
    'Maret',
    'April',
    'Mei',
    'Juni',
    'Juli',
    'Agustus',
    'September',
    'Oktober',
    'November',
    'Desember',
  ];

  let periodeTxt =
    !filterInfo.tahun || filterInfo.tahun === 'semua'
      ? 'SEMUA PERIODE'
      : `TAHUN ANGGARAN ${filterInfo.tahun}`;

  if (filterInfo.bulan && filterInfo.bulan !== 'semua') {
    const mIdx = parseInt(filterInfo.bulan, 10);
    if (mIdx >= 1 && mIdx <= 12) {
      periodeTxt += ` (BULAN ${bulanNama[mIdx].toUpperCase()})`;
    }
  }

  if (filterInfo.dari_tanggal || filterInfo.sampai_tanggal) {
    if (filterInfo.dari_tanggal && filterInfo.sampai_tanggal) {
      periodeTxt = `PERIODE ${formatDateIndo(filterInfo.dari_tanggal).toUpperCase()} S/D ${formatDateIndo(filterInfo.sampai_tanggal).toUpperCase()}`;
    } else if (filterInfo.dari_tanggal) {
      periodeTxt = `PERIODE MULAI ${formatDateIndo(filterInfo.dari_tanggal).toUpperCase()}`;
    } else if (filterInfo.sampai_tanggal) {
      periodeTxt = `PERIODE SAMPAI ${formatDateIndo(filterInfo.sampai_tanggal).toUpperCase()}`;
    }
  }

  const cleanClinicName = (pengaturan?.nama_klinik || 'Klinik').replace(/[^a-zA-Z0-9]/g, '_');
  const fileName = `Laporan_Inventaris_${cleanClinicName}_${filterInfo.tahun || 'Semua'}.xlsx`;

  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Laporan Inventaris', {
    views: [{ showGridLines: true }],
  });

  // Embed Logo
  try {
    const logoId = wb.addImage({
      base64: LOGO_AISYIYAH_BASE64,
      extension: 'png',
    });
    ws.addImage(logoId, {
      tl: { col: 0.15, row: 0.15 },
      ext: { width: 56, height: 56 },
    });
  } catch (err) {
    console.warn('Gagal menyematkan gambar ke ExcelJS:', err);
  }

  // Row heights
  ws.getRow(1).height = 22;
  ws.getRow(2).height = 16;
  ws.getRow(3).height = 16;
  ws.getRow(4).height = 8;
  ws.getRow(5).height = 20;
  ws.getRow(6).height = 18;
  ws.getRow(7).height = 10;

  // Header Texts
  ws.mergeCells('B1:F1');
  const cellNama = ws.getCell('B1');
  cellNama.value = (pengaturan?.nama_klinik || 'KLINIK AISYIYAH PANGKAJENE').toUpperCase();
  cellNama.font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FF0F172A' } };
  cellNama.alignment = { horizontal: 'center', vertical: 'middle' };

  ws.mergeCells('B2:F2');
  const cellAlamat = ws.getCell('B2');
  cellAlamat.value =
    pengaturan?.alamat ||
    'Jl. Andi Cammi. No. 17 Pangkajene Kabupaten Sidenreng Rappang, Provinsi Sulawesi Selatan';
  cellAlamat.font = { name: 'Calibri', size: 9, color: { argb: 'FF334155' } };
  cellAlamat.alignment = { horizontal: 'center', vertical: 'middle' };

  ws.mergeCells('B3:F3');
  const cellKontak = ws.getCell('B3');
  cellKontak.value = `Email: ${pengaturan?.email || 'klinikaisyiyahpangkajene@gmail.com'}   Hp. ${pengaturan?.telepon || '0878-3117-7100'}`;
  cellKontak.font = { name: 'Calibri', size: 9, color: { argb: 'FF334155' } };
  cellKontak.alignment = { horizontal: 'center', vertical: 'middle' };

  // Divider line
  ws.mergeCells('A4:F4');
  const sepCell = ws.getCell('A4');
  sepCell.border = { bottom: { style: 'medium', color: { argb: 'FF0F172A' } } };

  // Title
  ws.mergeCells('A5:F5');
  const cellJudul = ws.getCell('A5');
  cellJudul.value = 'LAPORAN INVENTARIS DAN PENGELUARAN OPERASIONAL';
  cellJudul.font = { name: 'Calibri', size: 12, bold: true, color: { argb: 'FF0F172A' } };
  cellJudul.alignment = { horizontal: 'center', vertical: 'middle' };

  ws.mergeCells('A6:F6');
  const cellPeriode = ws.getCell('A6');
  cellPeriode.value = `PERIODE : ${periodeTxt}`;
  cellPeriode.font = { name: 'Calibri', size: 10, bold: true, italic: true, color: { argb: 'FF047857' } };
  cellPeriode.alignment = { horizontal: 'center', vertical: 'middle' };

  // Columns Width
  ws.columns = [
    { key: 'no', width: 6 },
    { key: 'tgl', width: 16 },
    { key: 'uraian', width: 44 },
    { key: 'satuan', width: 12 },
    { key: 'metode', width: 14 },
    { key: 'nominal', width: 24 },
  ];

  // Header Row
  let r = 8;
  const headers = ['No', 'Tanggal', 'Jenis Barang / Uraian', 'Satuan', 'Metode', 'Harga / Nominal (Rp)'];
  const headerRow = ws.getRow(r);
  headerRow.height = 24;
  headers.forEach((h, idx) => {
    const cell = headerRow.getCell(idx + 1);
    cell.value = h;
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };
    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
  });
  r++;

  // Group by category
  const groups: Record<string, Transaksi[]> = {};
  pengeluaranItems.forEach((item) => {
    const kat = (item.kategori || 'LAIN-LAIN').trim().toUpperCase();
    if (!groups[kat]) groups[kat] = [];
    groups[kat].push(item);
  });

  let grandTotal = 0;
  const borderThin: Partial<ExcelJS.Borders> = {
    top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
    bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
    left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
    right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
  };

  Object.keys(groups)
    .sort()
    .forEach((kat) => {
      const items = groups[kat];
      let subTotal = 0;

      // Subheader category
      const subRow = ws.getRow(r);
      subRow.height = 20;
      ws.mergeCells(`A${r}:E${r}`);
      const catCell = ws.getCell(`A${r}`);
      catCell.value = `KATEGORI: ${kat}`;
      catCell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF065F46' } };
      catCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD1FAE5' } };
      catCell.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 };

      const emptyRight = ws.getCell(`F${r}`);
      emptyRight.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD1FAE5' } };
      emptyRight.border = borderThin;
      r++;

      items.forEach((item, idx) => {
        const itemRow = ws.getRow(r);
        itemRow.height = 18;
        const nom = Number(item.nominal) || 0;
        subTotal += nom;
        grandTotal += nom;

        const cells = [
          { val: idx + 1, align: 'center' },
          { val: item.tanggal, align: 'center' },
          { val: item.uraian, align: 'left' },
          { val: item.satuan || '-', align: 'center' },
          { val: item.metode || 'Tunai', align: 'center' },
          { val: nom, align: 'right', format: '#,##0' },
        ];

        cells.forEach((c, cIdx) => {
          const cell = itemRow.getCell(cIdx + 1);
          cell.value = c.val;
          cell.font = { name: 'Calibri', size: 9, color: { argb: 'FF1E293B' } };
          cell.alignment = { horizontal: c.align as any, vertical: 'middle' };
          cell.border = borderThin;
          if (c.format) cell.numFmt = c.format;
        });

        r++;
      });

      // Subtotal Row
      const subTotalRow = ws.getRow(r);
      subTotalRow.height = 19;
      ws.mergeCells(`A${r}:E${r}`);
      const lblSub = ws.getCell(`A${r}`);
      lblSub.value = `SUBTOTAL ${kat}`;
      lblSub.font = { name: 'Calibri', size: 9, bold: true, italic: true, color: { argb: 'FF334155' } };
      lblSub.alignment = { horizontal: 'right', vertical: 'middle' };
      lblSub.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };

      const valSub = ws.getCell(`F${r}`);
      valSub.value = subTotal;
      valSub.font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FF0F172A' } };
      valSub.numFmt = '#,##0';
      valSub.alignment = { horizontal: 'right', vertical: 'middle' };
      valSub.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
      valSub.border = borderThin;
      r++;
    });

  // Grand Total Pengeluaran
  const gtRow = ws.getRow(r);
  gtRow.height = 22;
  ws.mergeCells(`A${r}:E${r}`);
  const lblGt = ws.getCell(`A${r}`);
  lblGt.value = 'TOTAL KESELURUHAN PENGELUARAN';
  lblGt.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
  lblGt.alignment = { horizontal: 'right', vertical: 'middle' };
  lblGt.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };

  const valGt = ws.getCell(`F${r}`);
  valGt.value = grandTotal;
  valGt.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
  valGt.numFmt = '#,##0';
  valGt.alignment = { horizontal: 'right', vertical: 'middle' };
  valGt.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
  r += 2;

  // Pemasukan / Dana Kas Masuk
  let totalPemasukan = 0;
  if (pemasukanItems.length > 0) {
    ws.mergeCells(`A${r}:F${r}`);
    const pemHeader = ws.getCell(`A${r}`);
    pemHeader.value = 'RINCIAN PEMASUKAN / DANA KAS MASUK';
    pemHeader.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
    pemHeader.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF065F46' } };
    pemHeader.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 };
    ws.getRow(r).height = 22;
    r++;

    pemasukanItems.forEach((item, idx) => {
      const pRow = ws.getRow(r);
      pRow.height = 18;
      const nom = Number(item.nominal) || 0;
      totalPemasukan += nom;

      const cells = [
        { val: idx + 1, align: 'center' },
        { val: item.tanggal, align: 'center' },
        { val: `[${item.kategori || 'DANA MASUK'}] ${item.uraian}`, align: 'left' },
        { val: item.satuan || '-', align: 'center' },
        { val: item.metode || 'Tunai', align: 'center' },
        { val: nom, align: 'right', format: '#,##0' },
      ];

      cells.forEach((c, cIdx) => {
        const cell = pRow.getCell(cIdx + 1);
        cell.value = c.val;
        cell.font = { name: 'Calibri', size: 9, color: { argb: 'FF1E293B' } };
        cell.alignment = { horizontal: c.align as any, vertical: 'middle' };
        cell.border = borderThin;
        if (c.format) cell.numFmt = c.format;
      });
      r++;
    });

    ws.mergeCells(`A${r}:E${r}`);
    const lblPem = ws.getCell(`A${r}`);
    lblPem.value = 'TOTAL KESELURUHAN PEMASUKAN KAS';
    lblPem.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF065F46' } };
    lblPem.alignment = { horizontal: 'right', vertical: 'middle' };
    lblPem.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD1FAE5' } };

    const valPem = ws.getCell(`F${r}`);
    valPem.value = totalPemasukan;
    valPem.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF065F46' } };
    valPem.numFmt = '#,##0';
    valPem.alignment = { horizontal: 'right', vertical: 'middle' };
    valPem.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD1FAE5' } };
    valPem.border = borderThin;
    r += 2;
  }

  // Rekapitulasi Kas & Operasional
  const sisaSaldo = totalPemasukan - grandTotal;
  ws.mergeCells(`B${r}:F${r}`);
  const rkTitle = ws.getCell(`B${r}`);
  rkTitle.value = 'REKAPITULASI KAS & OPERASIONAL';
  rkTitle.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF0F172A' } };
  rkTitle.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
  rkTitle.alignment = { horizontal: 'center', vertical: 'middle' };
  rkTitle.border = borderThin;
  ws.getRow(r).height = 20;
  r++;

  const rekapRows: Array<[string, number]> = [
    ['Total Pemasukan / Dana Kas', totalPemasukan],
    ['Jumlah Total Pengeluaran', grandTotal],
    ['Sisa Saldo Kas Klinik', sisaSaldo],
  ];
  rekapRows.forEach(([label, val], idx) => {
    ws.mergeCells(`B${r}:E${r}`);
    const cLabel = ws.getCell(`B${r}`);
    cLabel.value = label;
    cLabel.font = { name: 'Calibri', size: 10, bold: idx === 2 };
    cLabel.border = borderThin;
    const cVal = ws.getCell(`F${r}`);
    cVal.value = val;
    cVal.numFmt = '#,##0';
    cVal.font = { name: 'Calibri', size: 10, bold: true };
    cVal.alignment = { horizontal: 'right', vertical: 'middle' };
    cVal.border = borderThin;
    ws.getRow(r).height = 19;
    r++;
  });
  r += 1;

  // Signature Block
  const kota = pengaturan?.kota || 'Pangkajene';
  const now = new Date();
  const dateStr = formatDateIndo(now.toISOString().split('T')[0]);

  ws.mergeCells(`D${r}:F${r}`);
  const signDateCell = ws.getCell(`D${r}`);
  signDateCell.value = `${kota}, ${dateStr}`;
  signDateCell.font = { name: 'Calibri', size: 10 };
  signDateCell.alignment = { horizontal: 'center', vertical: 'middle' };
  r++;

  ws.mergeCells(`A${r}:C${r}`);
  const signLeftRole = ws.getCell(`A${r}`);
  signLeftRole.value = pengaturan?.jabatan_kiri || 'Kepala Klinik';
  signLeftRole.font = { name: 'Calibri', size: 10, bold: true };
  signLeftRole.alignment = { horizontal: 'center', vertical: 'middle' };

  ws.mergeCells(`D${r}:F${r}`);
  const signRightRole = ws.getCell(`D${r}`);
  signRightRole.value = pengaturan?.jabatan_kanan || 'Pemegang Barang';
  signRightRole.font = { name: 'Calibri', size: 10, bold: true };
  signRightRole.alignment = { horizontal: 'center', vertical: 'middle' };
  r += 4;

  ws.mergeCells(`A${r}:C${r}`);
  const signLeftName = ws.getCell(`A${r}`);
  signLeftName.value = pengaturan?.nama_kiri || 'dr. Syah Rizal Syam Pohan';
  signLeftName.font = { name: 'Calibri', size: 10, bold: true, underline: true };
  signLeftName.alignment = { horizontal: 'center', vertical: 'middle' };

  ws.mergeCells(`D${r}:F${r}`);
  const signRightName = ws.getCell(`D${r}`);
  signRightName.value = pengaturan?.nama_kanan || 'Hera A.md.Keb';
  signRightName.font = { name: 'Calibri', size: 10, bold: true, underline: true };
  signRightName.alignment = { horizontal: 'center', vertical: 'middle' };
  r++;

  if (pengaturan?.nip_kiri) {
    ws.mergeCells(`A${r}:C${r}`);
    const signLeftNip = ws.getCell(`A${r}`);
    signLeftNip.value = pengaturan.nip_kiri;
    signLeftNip.font = { name: 'Calibri', size: 9, italic: true };
    signLeftNip.alignment = { horizontal: 'center', vertical: 'middle' };
  }

  // Trigger browser download
  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = window.URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  anchor.click();
  window.URL.revokeObjectURL(url);
}

export async function exportStokToExcel(
  stokList: StokBarang[],
  pengaturan: PengaturanKlinik,
  filterInfo?: {
    kategori?: string;
    kondisi?: string;
    ruangan?: string;
  }
) {
  const cleanClinicName = (pengaturan?.nama_klinik || 'Klinik').replace(/[^a-zA-Z0-9]/g, '_');
  const now = new Date();
  const dateStr = now.toISOString().split('T')[0];
  const fileName = `Laporan_Aset_Inventaris_${cleanClinicName}_${dateStr}.xlsx`;

  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Daftar Aset & Stok', {
    views: [{ showGridLines: true }],
  });

  // Embed Logo
  try {
    const logoId = wb.addImage({
      base64: LOGO_AISYIYAH_BASE64,
      extension: 'png',
    });
    ws.addImage(logoId, {
      tl: { col: 0.15, row: 0.15 },
      ext: { width: 56, height: 56 },
    });
  } catch (err) {
    console.warn('Gagal menyematkan gambar ke ExcelJS:', err);
  }

  // Row heights
  ws.getRow(1).height = 22;
  ws.getRow(2).height = 16;
  ws.getRow(3).height = 16;
  ws.getRow(4).height = 8;
  ws.getRow(5).height = 20;
  ws.getRow(6).height = 18;
  ws.getRow(7).height = 10;

  // Header Texts (Cols B to H)
  ws.mergeCells('B1:H1');
  const cellNama = ws.getCell('B1');
  cellNama.value = (pengaturan?.nama_klinik || 'KLINIK AISYIYAH PANGKAJENE').toUpperCase();
  cellNama.font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FF0F172A' } };
  cellNama.alignment = { horizontal: 'center', vertical: 'middle' };

  ws.mergeCells('B2:H2');
  const cellAlamat = ws.getCell('B2');
  cellAlamat.value =
    pengaturan?.alamat ||
    'Jl. Andi Cammi. No. 17 Pangkajene Kabupaten Sidenreng Rappang, Provinsi Sulawesi Selatan';
  cellAlamat.font = { name: 'Calibri', size: 9, color: { argb: 'FF334155' } };
  cellAlamat.alignment = { horizontal: 'center', vertical: 'middle' };

  ws.mergeCells('B3:H3');
  const cellKontak = ws.getCell('B3');
  cellKontak.value = `Email: ${pengaturan?.email || 'klinikaisyiyahpangkajene@gmail.com'}   Hp. ${pengaturan?.telepon || '0878-3117-7100'}`;
  cellKontak.font = { name: 'Calibri', size: 9, color: { argb: 'FF334155' } };
  cellKontak.alignment = { horizontal: 'center', vertical: 'middle' };

  // Divider line
  ws.mergeCells('A4:H4');
  const sepCell = ws.getCell('A4');
  sepCell.border = { bottom: { style: 'medium', color: { argb: 'FF0F172A' } } };

  // Title
  ws.mergeCells('A5:H5');
  const cellJudul = ws.getCell('A5');
  cellJudul.value = 'BUKU INDUK INVENTARIS ASET & BARANG KLINIK';
  cellJudul.font = { name: 'Calibri', size: 12, bold: true, color: { argb: 'FF0F172A' } };
  cellJudul.alignment = { horizontal: 'center', vertical: 'middle' };

  ws.mergeCells('A6:H6');
  const cellPeriode = ws.getCell('A6');
  let filterSubtitle = `TANGGAL CETAK : ${formatDateIndo(dateStr).toUpperCase()}`;
  if (filterInfo?.kategori && filterInfo.kategori !== 'semua') {
    filterSubtitle += ` | KATEGORI: ${filterInfo.kategori}`;
  }
  if (filterInfo?.kondisi && filterInfo.kondisi !== 'semua') {
    filterSubtitle += ` | KONDISI: ${filterInfo.kondisi}`;
  }
  if (filterInfo?.ruangan && filterInfo.ruangan !== 'semua') {
    filterSubtitle += ` | RUANGAN: ${filterInfo.ruangan}`;
  }
  cellPeriode.value = filterSubtitle;
  cellPeriode.font = { name: 'Calibri', size: 10, bold: true, italic: true, color: { argb: 'FF0369A1' } };
  cellPeriode.alignment = { horizontal: 'center', vertical: 'middle' };

  // Columns Width
  ws.columns = [
    { key: 'no', width: 6 },
    { key: 'kode', width: 14 },
    { key: 'nama', width: 38 },
    { key: 'kategori', width: 18 },
    { key: 'jumlah', width: 14 },
    { key: 'kondisi', width: 16 },
    { key: 'ruangan', width: 20 },
    { key: 'sumber', width: 18 },
  ];

  // Header Row
  let r = 8;
  const headers = ['No', 'Kode Barang', 'Nama Barang / Aset', 'Kategori', 'Jumlah Unit', 'Kondisi Fisik', 'Lokasi Ruangan', 'Sumber Anggaran'];
  const headerRow = ws.getRow(r);
  headerRow.height = 24;
  headers.forEach((h, idx) => {
    const cell = headerRow.getCell(idx + 1);
    cell.value = h;
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
  });
  r++;

  const borderThin: Partial<ExcelJS.Borders> = {
    top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
    bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
    left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
    right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
  };

  let totalUnit = 0;
  stokList.forEach((item, idx) => {
    const itemRow = ws.getRow(r);
    itemRow.height = 18;
    const jml = Number(item.jumlah) || 0;
    totalUnit += jml;

    const cells = [
      { val: idx + 1, align: 'center' },
      { val: item.kode_barang || '-', align: 'center' },
      { val: item.nama_barang, align: 'left' },
      { val: item.kategori, align: 'center' },
      { val: `${jml} ${item.satuan}`, align: 'center' },
      { val: item.kondisi, align: 'center' },
      { val: item.ruangan, align: 'left' },
      { val: item.sumber_dana || '-', align: 'center' },
    ];

    cells.forEach((c, cIdx) => {
      const cell = itemRow.getCell(cIdx + 1);
      cell.value = c.val;
      cell.font = { name: 'Calibri', size: 9, color: { argb: 'FF1E293B' } };
      cell.alignment = { horizontal: c.align as any, vertical: 'middle' };
      cell.border = borderThin;
    });

    r++;
  });

  // Total Unit Row
  const totalRow = ws.getRow(r);
  totalRow.height = 22;
  ws.mergeCells(`A${r}:D${r}`);
  const lblTot = ws.getCell(`A${r}`);
  lblTot.value = 'TOTAL KESELURUHAN UNIT FISIK';
  lblTot.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
  lblTot.alignment = { horizontal: 'right', vertical: 'middle' };
  lblTot.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };

  ws.mergeCells(`E${r}:H${r}`);
  const valTot = ws.getCell(`E${r}`);
  valTot.value = `${totalUnit.toLocaleString('id-ID')} Unit Terdaftar`;
  valTot.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
  valTot.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 };
  valTot.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
  r += 2;

  // Signatures Block
  const kota = pengaturan?.kota || 'Pangkajene';
  const tglIndo = formatDateIndo(dateStr);

  ws.mergeCells(`E${r}:H${r}`);
  const signDateCell = ws.getCell(`E${r}`);
  signDateCell.value = `${kota}, ${tglIndo}`;
  signDateCell.font = { name: 'Calibri', size: 10 };
  signDateCell.alignment = { horizontal: 'center', vertical: 'middle' };
  r++;

  ws.mergeCells(`A${r}:D${r}`);
  const signLeftRole = ws.getCell(`A${r}`);
  signLeftRole.value = pengaturan?.jabatan_kiri || 'Kepala Klinik';
  signLeftRole.font = { name: 'Calibri', size: 10, bold: true };
  signLeftRole.alignment = { horizontal: 'center', vertical: 'middle' };

  ws.mergeCells(`E${r}:H${r}`);
  const signRightRole = ws.getCell(`E${r}`);
  signRightRole.value = pengaturan?.jabatan_kanan || 'Pemegang Barang';
  signRightRole.font = { name: 'Calibri', size: 10, bold: true };
  signRightRole.alignment = { horizontal: 'center', vertical: 'middle' };
  r += 4;

  ws.mergeCells(`A${r}:D${r}`);
  const signLeftName = ws.getCell(`A${r}`);
  signLeftName.value = pengaturan?.nama_kiri || 'dr. Syah Rizal Syam Pohan';
  signLeftName.font = { name: 'Calibri', size: 10, bold: true, underline: true };
  signLeftName.alignment = { horizontal: 'center', vertical: 'middle' };

  ws.mergeCells(`E${r}:H${r}`);
  const signRightName = ws.getCell(`E${r}`);
  signRightName.value = pengaturan?.nama_kanan || 'Hera A.md.Keb';
  signRightName.font = { name: 'Calibri', size: 10, bold: true, underline: true };
  signRightName.alignment = { horizontal: 'center', vertical: 'middle' };
  r++;

  if (pengaturan?.nip_kiri) {
    ws.mergeCells(`A${r}:D${r}`);
    const signLeftNip = ws.getCell(`A${r}`);
    signLeftNip.value = pengaturan.nip_kiri;
    signLeftNip.font = { name: 'Calibri', size: 9, italic: true };
    signLeftNip.alignment = { horizontal: 'center', vertical: 'middle' };
  }

  // Trigger download
  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = window.URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  anchor.click();
  window.URL.revokeObjectURL(url);
}

