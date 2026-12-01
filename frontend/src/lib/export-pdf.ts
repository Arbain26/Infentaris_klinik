import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Transaksi, StokBarang, PengaturanKlinik } from './types';
import { LOGO_AISYIYAH_BASE64 } from './logo-data';
import { formatDateIndo, formatRupiah } from './utils';

export function exportToPDF(
  transaksiList: Transaksi[],
  pengaturan: PengaturanKlinik,
  filterInfo: {
    tahun?: string;
    bulan?: string;
    dari_tanggal?: string;
    sampai_tanggal?: string;
  }
) {
  const doc = new jsPDF('p', 'mm', 'a4'); // A4 Portrait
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

  let tahunAnggaranStr =
    !filterInfo.tahun || filterInfo.tahun === 'semua' ? 'SEMUA PERIODE' : filterInfo.tahun;

  if (filterInfo.bulan && filterInfo.bulan !== 'semua') {
    const mIdx = parseInt(filterInfo.bulan, 10);
    if (mIdx >= 1 && mIdx <= 12) {
      tahunAnggaranStr += ` (${bulanNama[mIdx].toUpperCase()})`;
    }
  }

  if (filterInfo.dari_tanggal || filterInfo.sampai_tanggal) {
    if (filterInfo.dari_tanggal && filterInfo.sampai_tanggal) {
      tahunAnggaranStr = `${formatDateIndo(filterInfo.dari_tanggal).toUpperCase()} S/D ${formatDateIndo(filterInfo.sampai_tanggal).toUpperCase()}`;
    } else if (filterInfo.dari_tanggal) {
      tahunAnggaranStr = `MULAI ${formatDateIndo(filterInfo.dari_tanggal).toUpperCase()}`;
    } else if (filterInfo.sampai_tanggal) {
      tahunAnggaranStr = `SAMPAI ${formatDateIndo(filterInfo.sampai_tanggal).toUpperCase()}`;
    }
  }

  // 1. Kop Surat Resmi
  try {
    doc.addImage(LOGO_AISYIYAH_BASE64, 'PNG', 14, 8, 20, 20);
  } catch (err) {
    console.warn('Gagal memuat logo ke PDF:', err);
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(pengaturan?.nama_klinik || 'KLINIK AISYIYAH PANGKAJENE', 114, 14, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(
    pengaturan?.alamat || 'Jl. Andi Cammi. No. 17 Pangkajene Kabupaten Sidenreng Rappang,',
    114,
    19,
    { align: 'center' }
  );
  doc.text(
    `Provinsi Sulawesi Selatan, Email: ${pengaturan?.email || 'klinikaisyiyahpangkajene@gmail.com'}`,
    114,
    23,
    { align: 'center' }
  );
  doc.text(`Hp. ${pengaturan?.telepon || '0878-3117-7100'}`, 114, 27, { align: 'center' });

  // Divider Lines
  doc.setLineWidth(0.8);
  doc.line(14, 31, 196, 31);
  doc.setLineWidth(0.2);
  doc.line(14, 32, 196, 32);

  // Title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('LAPORAN INVENTARIS, PEMASUKAN & PENGELUARAN KAS', 105, 38, { align: 'center' });
  doc.setFontSize(9.5);
  doc.text(
    filterInfo.tahun && filterInfo.tahun !== 'semua'
      ? `TAHUN ANGGARAN ${tahunAnggaranStr}`
      : `PERIODE: ${tahunAnggaranStr}`,
    105,
    43,
    { align: 'center' }
  );

  let currentY = 48;
  let grandTotalPengeluaran = 0;
  let totalPemasukan = 0;

  // 2. Tabel Rincian Pengeluaran (dikelompokkan per kategori)
  if (pengeluaranItems.length > 0) {
    const tableRows: any[] = [];
    const groups: Record<string, Transaksi[]> = {};
    pengeluaranItems.forEach((item) => {
      const kat = (item.kategori || 'LAIN-LAIN').trim().toUpperCase();
      if (!groups[kat]) groups[kat] = [];
      groups[kat].push(item);
    });

    Object.keys(groups)
      .sort()
      .forEach((kategori) => {
        const items = groups[kategori];
        let subTotal = 0;

        tableRows.push([
          {
            content: `KATEGORI: ${kategori}`,
            colSpan: 6,
            styles: {
              fillColor: [230, 235, 240],
              fontStyle: 'bold',
              textColor: [15, 23, 42],
            },
          },
        ]);

        items.forEach((item, index) => {
          const nominal = Number(item.nominal) || 0;
          subTotal += nominal;
          grandTotalPengeluaran += nominal;

          tableRows.push([
            index + 1,
            item.tanggal,
            item.uraian,
            item.satuan || '-',
            item.metode || 'Tunai',
            formatRupiah(nominal),
          ]);
        });

        tableRows.push([
          {
            content: `Subtotal ${kategori}:`,
            colSpan: 5,
            styles: {
              halign: 'right',
              fontStyle: 'bold',
              fillColor: [248, 250, 252],
              textColor: [30, 41, 59],
            },
          },
          {
            content: formatRupiah(subTotal),
            styles: {
              halign: 'right',
              fontStyle: 'bold',
              fillColor: [248, 250, 252],
              textColor: [30, 41, 59],
            },
          },
        ]);
      });

    tableRows.push([
      {
        content: 'TOTAL KESELURUHAN PENGELUARAN:',
        colSpan: 5,
        styles: {
          halign: 'right',
          fontStyle: 'bold',
          fillColor: [15, 23, 42],
          textColor: [255, 255, 255],
        },
      },
      {
        content: formatRupiah(grandTotalPengeluaran),
        styles: {
          halign: 'right',
          fontStyle: 'bold',
          fillColor: [15, 23, 42],
          textColor: [255, 255, 255],
        },
      },
    ]);

    autoTable(doc, {
      startY: currentY,
      head: [['No', 'Tanggal', 'Jenis Barang / Uraian', 'Satuan', 'Metode', 'Nominal Pengeluaran']],
      body: tableRows,
      theme: 'grid',
      styles: {
        fontSize: 8.5,
        cellPadding: 2.2,
        lineColor: [203, 213, 225],
        lineWidth: 0.1,
      },
      headStyles: {
        fillColor: [15, 23, 42],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        halign: 'center',
      },
      columnStyles: {
        0: { halign: 'center', cellWidth: 10 },
        1: { halign: 'center', cellWidth: 22 },
        2: { cellWidth: 68 },
        3: { halign: 'center', cellWidth: 18 },
        4: { halign: 'center', cellWidth: 20 },
        5: { halign: 'right', cellWidth: 44 },
      },
      margin: { left: 14, right: 14, bottom: 25 },
    });

    currentY = ((doc as any).lastAutoTable?.finalY || currentY) + 8;
  }

  // 3. Tabel Rincian Pemasukan / Dana Kas Masuk
  if (pemasukanItems.length > 0) {
    const pageHeight = doc.internal.pageSize.height;
    if (currentY + 30 > pageHeight) {
      doc.addPage();
      currentY = 20;
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(6, 95, 70);
    doc.text('RINCIAN PEMASUKAN / DANA KAS MASUK', 14, currentY);
    doc.setTextColor(0, 0, 0);

    const incomeRows: any[] = pemasukanItems.map((item, idx) => {
      const nominal = Number(item.nominal) || 0;
      totalPemasukan += nominal;
      return [
        idx + 1,
        item.tanggal,
        (item.kategori || 'DANA MASUK').toUpperCase(),
        item.uraian,
        item.metode || 'Tunai',
        formatRupiah(nominal),
      ];
    });

    incomeRows.push([
      {
        content: 'TOTAL KESELURUHAN PEMASUKAN KAS:',
        colSpan: 5,
        styles: {
          halign: 'right',
          fontStyle: 'bold',
          fillColor: [6, 95, 70],
          textColor: [255, 255, 255],
        },
      },
      {
        content: formatRupiah(totalPemasukan),
        styles: {
          halign: 'right',
          fontStyle: 'bold',
          fillColor: [6, 95, 70],
          textColor: [255, 255, 255],
        },
      },
    ]);

    autoTable(doc, {
      startY: currentY + 3,
      head: [['No', 'Tanggal', 'Kategori', 'Sumber Dana / Keterangan', 'Metode', 'Nominal Pemasukan']],
      body: incomeRows,
      theme: 'grid',
      styles: {
        fontSize: 8.5,
        cellPadding: 2.2,
        lineColor: [203, 213, 225],
        lineWidth: 0.1,
      },
      headStyles: {
        fillColor: [6, 95, 70],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        halign: 'center',
      },
      columnStyles: {
        0: { halign: 'center', cellWidth: 10 },
        1: { halign: 'center', cellWidth: 22 },
        2: { halign: 'center', cellWidth: 28 },
        3: { cellWidth: 58 },
        4: { halign: 'center', cellWidth: 20 },
        5: { halign: 'right', cellWidth: 44 },
      },
      margin: { left: 14, right: 14, bottom: 25 },
    });

    currentY = ((doc as any).lastAutoTable?.finalY || currentY) + 8;
  }

  // 4. Kotak Rekapitulasi Kas & Tanda Tangan
  const pageHeight = doc.internal.pageSize.height;
  if (currentY + 62 > pageHeight) {
    doc.addPage();
    currentY = 20;
  }

  const sisaSaldo = totalPemasukan - grandTotalPengeluaran;

  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(14, currentY, 182, 20, 2, 2, 'FD');

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.text(`Total Pemasukan Kas      : ${formatRupiah(totalPemasukan)}`, 20, currentY + 7.5);
  doc.text(`Total Pengeluaran Kas    : ${formatRupiah(grandTotalPengeluaran)}`, 20, currentY + 14);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text(`Sisa Saldo Kas Klinik : ${formatRupiah(sisaSaldo)}`, 122, currentY + 11.5);

  const signY = currentY + 30;
  const kota = pengaturan?.kota || 'Pangkajene';
  const now = new Date();
  const dateStr = formatDateIndo(now.toISOString().split('T')[0]);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(`${kota}, ${dateStr}`, 155, signY, { align: 'center' });

  doc.setFont('helvetica', 'bold');
  doc.text(pengaturan?.jabatan_kiri || 'Kepala Klinik', 50, signY + 6, { align: 'center' });
  doc.text(pengaturan?.jabatan_kanan || 'Pemegang Barang', 155, signY + 6, { align: 'center' });

  // Names
  doc.setFont('helvetica', 'bold');
  doc.text(pengaturan?.nama_kiri || 'dr. Syah Rizal Syam Pohan', 50, signY + 28, { align: 'center' });
  doc.text(pengaturan?.nama_kanan || 'Hera A.md.Keb', 155, signY + 28, { align: 'center' });

  // Underlines
  doc.setLineWidth(0.3);
  doc.line(25, signY + 29, 75, signY + 29);
  doc.line(130, signY + 29, 180, signY + 29);

  // NIP
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8);
  if (pengaturan?.nip_kiri) {
    doc.text(pengaturan.nip_kiri, 50, signY + 33, { align: 'center' });
  }

  const cleanClinicName = (pengaturan?.nama_klinik || 'Klinik').replace(/[^a-zA-Z0-9]/g, '_');
  doc.save(`Laporan_Inventaris_${cleanClinicName}_${filterInfo.tahun || 'Semua'}.pdf`);
}

export function exportStokToPDF(
  stokList: StokBarang[],
  pengaturan: PengaturanKlinik,
  filterInfo?: {
    kategori?: string;
    kondisi?: string;
    ruangan?: string;
  }
) {
  const doc = new jsPDF('p', 'mm', 'a4'); // A4 Portrait
  const now = new Date();
  const dateStr = now.toISOString().split('T')[0];

  // 1. Kop Surat Resmi
  try {
    doc.addImage(LOGO_AISYIYAH_BASE64, 'PNG', 14, 8, 20, 20);
  } catch (err) {
    console.warn('Gagal memuat logo ke PDF:', err);
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(pengaturan?.nama_klinik || 'KLINIK AISYIYAH PANGKAJENE', 114, 14, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(
    pengaturan?.alamat || 'Jl. Andi Cammi. No. 17 Pangkajene Kabupaten Sidenreng Rappang,',
    114,
    19,
    { align: 'center' }
  );
  doc.text(
    `Provinsi Sulawesi Selatan, Email: ${pengaturan?.email || 'klinikaisyiyahpangkajene@gmail.com'}`,
    114,
    23,
    { align: 'center' }
  );
  doc.text(`Hp. ${pengaturan?.telepon || '0878-3117-7100'}`, 114, 27, { align: 'center' });

  // Divider Lines
  doc.setLineWidth(0.8);
  doc.line(14, 31, 196, 31);
  doc.setLineWidth(0.2);
  doc.line(14, 32, 196, 32);

  // Title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('BUKU INDUK INVENTARIS ASET & BARANG KLINIK', 105, 38, { align: 'center' });
  doc.setFontSize(9.5);
  let subText = `TANGGAL CETAK: ${formatDateIndo(dateStr).toUpperCase()}`;
  if (filterInfo?.kategori && filterInfo.kategori !== 'semua') subText += ` | KATEGORI: ${filterInfo.kategori}`;
  if (filterInfo?.kondisi && filterInfo.kondisi !== 'semua') subText += ` | KONDISI: ${filterInfo.kondisi}`;
  if (filterInfo?.ruangan && filterInfo.ruangan !== 'semua') subText += ` | RUANGAN: ${filterInfo.ruangan}`;
  doc.text(subText, 105, 43, { align: 'center' });

  // Table Rows
  let totalUnit = 0;
  const tableRows: any[] = stokList.map((item, index) => {
    const jml = Number(item.jumlah) || 0;
    totalUnit += jml;
    return [
      index + 1,
      item.kode_barang || '-',
      item.nama_barang,
      item.kategori,
      `${jml} ${item.satuan}`,
      item.kondisi,
      item.ruangan,
      item.sumber_dana || '-',
    ];
  });

  tableRows.push([
    {
      content: 'TOTAL KESELURUHAN UNIT BARANG FISIK:',
      colSpan: 4,
      styles: {
        halign: 'right',
        fontStyle: 'bold',
        fillColor: [15, 23, 42],
        textColor: [255, 255, 255],
      },
    },
    {
      content: `${totalUnit.toLocaleString('id-ID')} Unit`,
      colSpan: 4,
      styles: {
        halign: 'left',
        fontStyle: 'bold',
        fillColor: [15, 23, 42],
        textColor: [255, 255, 255],
      },
    },
  ]);

  autoTable(doc, {
    startY: 48,
    head: [['No', 'Kode', 'Nama Barang / Aset', 'Kategori', 'Jumlah', 'Kondisi', 'Ruangan', 'Sumber Dana']],
    body: tableRows,
    theme: 'grid',
    styles: {
      fontSize: 8,
      cellPadding: 2,
      lineColor: [203, 213, 225],
      lineWidth: 0.1,
    },
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      halign: 'center',
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 10 },
      1: { halign: 'center', cellWidth: 20 },
      2: { cellWidth: 50 },
      3: { halign: 'center', cellWidth: 24 },
      4: { halign: 'center', cellWidth: 18 },
      5: { halign: 'center', cellWidth: 20 },
      6: { cellWidth: 24 },
      7: { halign: 'center', cellWidth: 16 },
    },
    margin: { left: 14, right: 14, bottom: 25 },
  });

  // Signatures
  const finalY = (doc as any).lastAutoTable?.finalY || 150;
  let signY = finalY + 12;

  if (signY > 240) {
    doc.addPage();
    signY = 25;
  }

  const kota = pengaturan?.kota || 'Pangkajene';
  const tglIndo = formatDateIndo(dateStr);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(`${kota}, ${tglIndo}`, 155, signY, { align: 'center' });

  doc.setFont('helvetica', 'bold');
  doc.text(pengaturan?.jabatan_kiri || 'Kepala Klinik', 50, signY + 6, { align: 'center' });
  doc.text(pengaturan?.jabatan_kanan || 'Pemegang Barang', 155, signY + 6, { align: 'center' });

  // Names
  doc.setFont('helvetica', 'bold');
  doc.text(pengaturan?.nama_kiri || 'dr. Syah Rizal Syam Pohan', 50, signY + 28, { align: 'center' });
  doc.text(pengaturan?.nama_kanan || 'Hera A.md.Keb', 155, signY + 28, { align: 'center' });

  // Underlines
  doc.setLineWidth(0.3);
  doc.line(25, signY + 29, 75, signY + 29);
  doc.line(130, signY + 29, 180, signY + 29);

  // NIP
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8);
  if (pengaturan?.nip_kiri) {
    doc.text(pengaturan.nip_kiri, 50, signY + 33, { align: 'center' });
  }

  const cleanClinicName = (pengaturan?.nama_klinik || 'Klinik').replace(/[^a-zA-Z0-9]/g, '_');
  doc.save(`Laporan_Aset_Inventaris_${cleanClinicName}_${dateStr}.pdf`);
}

