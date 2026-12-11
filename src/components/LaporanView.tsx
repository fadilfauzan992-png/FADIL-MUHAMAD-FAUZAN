import React, { useMemo, useState } from 'react';
import type { IncidentReport, LaptopAsset, TransactionLog } from '../types';
import { STITCH_ASSETS } from '../data/initialData';
import { SafeImage } from './SafeImage';

interface LaporanViewProps {
  laptops: LaptopAsset[];
  transactions: TransactionLog[];
  incidents: IncidentReport[];
  onOpenCreateBa: () => void;
  onAdvanceIncidentStatus: (incident: IncidentReport) => void;
  onShowToast: (title: string, message: string, tone?: 'info' | 'success' | 'warning') => void;
}

const PERIOD_BASELINES: Record<
  string,
  { util: number; total: number; avgDays: string; compliance: number; cashBase: number }
> = {
  'Bulan Ini (Oktober 2024)': {
    util: 87.5,
    total: 342,
    avgDays: '2.4',
    compliance: 94.8,
    cashBase: 1450000,
  },
  'September 2024': {
    util: 82.1,
    total: 318,
    avgDays: '2.6',
    compliance: 93.2,
    cashBase: 1290000,
  },
  'Agustus 2024': {
    util: 76.4,
    total: 265,
    avgDays: '2.1',
    compliance: 95.5,
    cashBase: 980000,
  },
  'Semester Ganjil 2024/2025': {
    util: 84.9,
    total: 925,
    avgDays: '2.4',
    compliance: 94.4,
    cashBase: 3720000,
  },
};

const FACULTY_SHARES = [
  { key: 'Fakultas Ilmu Komputer', label: 'F. Ilmu Komputer (Fasilkom)', pct: 38, color: 'bg-primary' },
  { key: 'Fakultas Teknik', label: 'Fakultas Teknik (FT)', pct: 27, color: 'bg-secondary-container' },
  { key: 'Fakultas Ekonomi & Bisnis', label: 'F. Ekonomi & Bisnis (FEB)', pct: 18, color: 'bg-tertiary-container' },
  { key: 'Lainnya', label: 'Fakultas Lainnya (FH, FK, FIB)', pct: 17, color: 'bg-outline-variant' },
];

export const LaporanView: React.FC<LaporanViewProps> = ({
  laptops,
  transactions,
  incidents,
  onOpenCreateBa,
  onAdvanceIncidentStatus,
  onShowToast,
}) => {
  const [period, setPeriod] = useState('Bulan Ini (Oktober 2024)');
  const [facultyFilter, setFacultyFilter] = useState('Semua Fakultas');

  const extraTx = Math.max(0, transactions.length - 8);
  const extraFines = transactions
    .filter((t) => t.eventType === 'penalty' && !['evt-9840', 'evt-9836'].includes(t.id))
    .reduce((acc, t) => acc + (t.fineAmount || 0), 0);

  const metrics = useMemo(() => {
    const base = PERIOD_BASELINES[period] || PERIOD_BASELINES['Bulan Ini (Oktober 2024)'];
    const facultyScale =
      facultyFilter === 'Semua Fakultas'
        ? 1
        : facultyFilter === 'Fakultas Ilmu Komputer'
          ? 0.38
          : facultyFilter === 'Fakultas Teknik'
            ? 0.27
            : facultyFilter === 'Fakultas Ekonomi & Bisnis'
              ? 0.18
              : 0.09;

    const totalLoans = Math.round((base.total + extraTx) * facultyScale);
    const totalCash = Math.round((base.cashBase + extraFines) * facultyScale);
    const sparepartCash = Math.round(totalCash * 0.6);
    const cleaningCash = totalCash - sparepartCash;

    return {
      util:
        facultyFilter === 'Semua Fakultas'
          ? base.util
          : Number((base.util * (0.9 + facultyScale * 0.2)).toFixed(1)),
      totalLoans,
      avgDays: base.avgDays,
      compliance: base.compliance,
      totalCash,
      sparepartCash,
      cleaningCash,
    };
  }, [period, facultyFilter, extraTx, extraFines]);

  const downloadSummaryReport = (docName: string) => {
    const lines = [
      `LAPORAN RESMI UNIT LAYANAN TIK KAMPUS - EDURENT LAPTOP`,
      `Periode: ${period}`,
      `Filter Fakultas: ${facultyFilter}`,
      ``,
      `RINGKASAN KINERJA`,
      `Tingkat Utilisasi,${metrics.util}%`,
      `Total Peminjaman,${metrics.totalLoans} Transaksi`,
      `Rata-rata Durasi,${metrics.avgDays} Hari`,
      `Kepatuhan Pengembalian,${metrics.compliance}%`,
      `Total Kas Denda Terkumpul,Rp ${metrics.totalCash.toLocaleString('id-ID')}`,
      `Alokasi Sparepart & Charger (60%),Rp ${metrics.sparepartCash.toLocaleString('id-ID')}`,
      `Alokasi Pembersihan Unit (40%),Rp ${metrics.cleaningCash.toLocaleString('id-ID')}`,
      ``,
      `DAFTAR ASET TERPANTAU (${laptops.length} Sampel Aktif dari 120 Unit)`,
      `Kode Aset,Model,Lokasi,Status,Kesehatan Baterai`,
      ...laptops.map(
        (l) => `"${l.assetCode}","${l.model}","${l.location}","${l.status}","${l.batteryHealth}%"`,
      ),
    ].join('\n');

    const blob = new Blob([lines], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${docName.toLowerCase().replace(/\s+/g, '-')}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    onShowToast(
      'Laporan Siap Diunduh',
      `${docName} (${period}) berhasil diekspor.`,
      'success',
    );
  };

  return (
    <div className="flex flex-col gap-5 pb-8">
      {/* Top Header */}
      <section className="flex flex-col gap-1">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-primary-fixed text-on-primary-fixed">
              <span className="material-symbols-outlined text-[18px]">query_stats</span>
            </span>
            <span className="text-xs font-semibold text-primary">
              Laporan & Audit TIK
            </span>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-tertiary">
            <span className="material-symbols-outlined text-[16px]">verified</span>
            <span>Data Terverifikasi</span>
          </span>
        </div>
        <h1 className="font-display text-[22px] font-bold text-on-surface">
          Analitik Peminjaman
        </h1>
        <p className="text-xs md:text-sm text-on-surface-variant">
          Ringkasan performa utilisasi aset, rekap fakultas, dan kas operasional BMN semester ganjil.
        </p>
      </section>

      {/* Filter & Export Bar */}
      <section className="bg-surface-container-low rounded-xl p-3 md:p-4 shadow-sm flex flex-col md:flex-row md:items-end gap-3">
        <div className="grid grid-cols-2 gap-3 flex-1">
          <div className="flex flex-col gap-1 min-w-0">
            <label
              htmlFor="laporan-period"
              className="text-[11px] font-bold text-on-surface-variant flex items-center gap-1"
            >
              <span className="material-symbols-outlined text-[14px]">calendar_today</span>
              <span>Periode</span>
            </label>
            <div className="relative">
              <select
                id="laporan-period"
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
                className="w-full appearance-none bg-surface-container-lowest text-on-surface text-xs font-semibold rounded-lg py-2.5 pl-3 pr-8 focus:outline-none cursor-pointer truncate"
              >
                {Object.keys(PERIOD_BASELINES).map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
              <span className="material-symbols-outlined pointer-events-none absolute right-2 top-2 text-on-surface-variant text-[18px]">
                expand_more
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-1 min-w-0">
            <label
              htmlFor="laporan-faculty"
              className="text-[11px] font-bold text-on-surface-variant flex items-center gap-1"
            >
              <span className="material-symbols-outlined text-[14px]">school</span>
              <span>Fakultas</span>
            </label>
            <div className="relative">
              <select
                id="laporan-faculty"
                value={facultyFilter}
                onChange={(e) => setFacultyFilter(e.target.value)}
                className="w-full appearance-none bg-surface-container-lowest text-on-surface text-xs font-semibold rounded-lg py-2.5 pl-3 pr-8 focus:outline-none cursor-pointer truncate"
              >
                <option value="Semua Fakultas">Semua Fakultas</option>
                <option value="Fakultas Ilmu Komputer">Fakultas Ilmu Komputer</option>
                <option value="Fakultas Teknik">Fakultas Teknik</option>
                <option value="Fakultas Ekonomi & Bisnis">Fakultas Ekonomi & Bisnis</option>
                <option value="Fakultas Hukum">Fakultas Hukum</option>
                <option value="Fakultas Kedokteran">Fakultas Kedokteran</option>
              </select>
              <span className="material-symbols-outlined pointer-events-none absolute right-2 top-2 text-on-surface-variant text-[18px]">
                expand_more
              </span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => downloadSummaryReport('Rekap-Analitik-EduRent')}
          className="w-full md:w-auto py-2.5 px-4 rounded-lg bg-primary text-on-primary text-xs font-semibold flex items-center justify-center gap-2 hover:bg-primary-container active:scale-[0.98] transition-all shadow-sm whitespace-nowrap cursor-pointer"
        >
          <span className="material-symbols-outlined text-[18px]">file_download</span>
          <span>Unduh Rekap Lengkap (CSV / XLS)</span>
        </button>
      </section>

      {/* KPI Executive Metrics (2x2 mobile, 4-col desktop) */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-surface-container-lowest rounded-xl p-4 flex flex-col justify-between shadow-sm">
          <div className="flex items-start justify-between">
            <span className="text-[11px] font-bold text-on-surface-variant">
              Tingkat Utilisasi
            </span>
            <span className="w-7 h-7 rounded-lg bg-surface-container-high flex items-center justify-center text-primary">
              <span className="material-symbols-outlined text-[18px]">devices</span>
            </span>
          </div>
          <div className="mt-2">
            <div className="font-display text-[22px] font-bold text-on-surface tabular-nums leading-none">
              {metrics.util}%
            </div>
            <div className="mt-2 flex items-center gap-1 text-[11px] font-bold text-tertiary">
              <span className="material-symbols-outlined text-[14px]">arrow_upward</span>
              <span>+6.2% vs target</span>
            </div>
          </div>
        </div>

        <div className="bg-surface-container-lowest rounded-xl p-4 flex flex-col justify-between shadow-sm">
          <div className="flex items-start justify-between">
            <span className="text-[11px] font-bold text-on-surface-variant">
              Total Peminjaman
            </span>
            <span className="w-7 h-7 rounded-lg bg-surface-container-high flex items-center justify-center text-secondary">
              <span className="material-symbols-outlined text-[18px]">receipt_long</span>
            </span>
          </div>
          <div className="mt-2">
            <div className="font-display text-[22px] font-bold text-on-surface tabular-nums leading-none">
              {metrics.totalLoans}
            </div>
            <div className="mt-2 flex items-center gap-1 text-[11px] font-bold text-on-surface-variant">
              <span className="material-symbols-outlined text-[14px]">check_circle</span>
              <span>Transaksi Aktif</span>
            </div>
          </div>
        </div>

        <div className="bg-surface-container-lowest rounded-xl p-4 flex flex-col justify-between shadow-sm">
          <div className="flex items-start justify-between">
            <span className="text-[11px] font-bold text-on-surface-variant">
              Rata-rata Durasi
            </span>
            <span className="w-7 h-7 rounded-lg bg-surface-container-high flex items-center justify-center text-primary-container">
              <span className="material-symbols-outlined text-[18px]">schedule</span>
            </span>
          </div>
          <div className="mt-2">
            <div className="font-display text-[22px] font-bold text-on-surface tabular-nums leading-none">
              {metrics.avgDays}{' '}
              <span className="text-xs font-semibold text-on-surface-variant">Hari</span>
            </div>
            <div className="mt-2 flex items-center gap-1 text-[11px] font-bold text-on-surface-variant">
              <span className="material-symbols-outlined text-[14px]">person</span>
              <span>Per Peminjam</span>
            </div>
          </div>
        </div>

        <div className="bg-surface-container-lowest rounded-xl p-4 flex flex-col justify-between shadow-sm">
          <div className="flex items-start justify-between">
            <span className="text-[11px] font-bold text-on-surface-variant">
              Kepatuhan Kembali
            </span>
            <span className="w-7 h-7 rounded-lg bg-secondary-fixed flex items-center justify-center text-on-secondary-fixed">
              <span className="material-symbols-outlined text-[18px]">verified</span>
            </span>
          </div>
          <div className="mt-2">
            <div className="font-display text-[22px] font-bold text-on-surface tabular-nums leading-none">
              {metrics.compliance}%
            </div>
            <div className="mt-2 flex items-center gap-1 text-[11px] font-bold text-tertiary">
              <span className="material-symbols-outlined text-[14px]">task_alt</span>
              <span>Tepat Waktu</span>
            </div>
          </div>
        </div>
      </section>

      {/* Desktop 2-Column Split: Distribusi per Fakultas + Model Terpopuler */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Distribusi per Fakultas */}
        <section className="lg:col-span-6 bg-surface-container-lowest rounded-xl p-4 md:p-5 shadow-sm flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex flex-col">
              <h2 className="font-display text-base font-semibold text-on-surface">
                Distribusi per Fakultas
              </h2>
              <span className="text-[11px] font-semibold text-on-surface-variant">
                Porsi peminjam aktif · {period}
              </span>
            </div>
            <span className="text-xs font-bold text-primary tabular-nums">
              {metrics.totalLoans} Total
            </span>
          </div>

          <div className="w-full h-4 rounded-full overflow-hidden flex bg-surface-container-high">
            {FACULTY_SHARES.map((f) => (
              <div
                key={f.key}
                className={`h-full ${f.color}`}
                style={{ width: `${f.pct}%` }}
                title={`${f.label} ${f.pct}%`}
              />
            ))}
          </div>

          <div className="flex flex-col gap-3 pt-1">
            {FACULTY_SHARES.map((f) => {
              const unitCalc = Math.round((metrics.totalLoans * f.pct) / 100);
              return (
                <div key={f.key} className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-on-surface font-semibold truncate">
                      {f.label}
                    </span>
                    <span className="font-semibold text-on-surface tabular-nums flex-shrink-0">
                      {unitCalc} Unit{' '}
                      <span className="text-on-surface-variant font-normal">
                        ({f.pct}%)
                      </span>
                    </span>
                  </div>
                  <div className="w-full bg-surface-container h-2 rounded-full overflow-hidden">
                    <div
                      className={`${f.color} h-full rounded-full`}
                      style={{ width: `${f.pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Model Terpopuler */}
        <section className="lg:col-span-6 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[20px]">
                stars
              </span>
              <h2 className="font-display text-base font-semibold text-on-surface">
                Model Terpopuler
              </h2>
            </div>
            <span className="text-[11px] font-bold text-on-surface-variant">
              Top 3 Aset
            </span>
          </div>

          <div className="flex flex-col gap-3">
            {[
              {
                rank: 1,
                name: 'Lenovo ThinkPad L14',
                specs: 'Core i5 · 16GB RAM · Lab Fasilkom',
                util: '94%',
                count: 89,
                img: STITCH_ASSETS.thinkpadThumb,
                rankBg: 'bg-primary text-on-primary',
                utilTone: 'text-tertiary',
              },
              {
                rank: 2,
                name: 'Asus Vivobook 14',
                specs: 'Ryzen 5 · 8GB RAM · Lab FT',
                util: '88%',
                count: 76,
                img: STITCH_ASSETS.vivobookSilver,
                rankBg: 'bg-secondary text-on-secondary',
                utilTone: 'text-primary',
              },
              {
                rank: 3,
                name: 'MacBook Air M2',
                specs: 'Apple M2 · 16GB · Studio Multimedia',
                util: '98%',
                count: 62,
                img: STITCH_ASSETS.macbookDark,
                rankBg: 'bg-surface-variant text-on-surface',
                utilTone: 'text-tertiary',
              },
            ].map((item) => (
              <div
                key={item.name}
                className="bg-surface-container-lowest rounded-xl p-3 shadow-sm flex items-center gap-3"
              >
                <div className="relative w-16 h-16 rounded-lg bg-surface-container overflow-hidden flex-shrink-0">
                  <SafeImage
                    src={item.img}
                    alt={item.name}
                    className="w-full h-full object-cover"
                    fallbackIcon="laptop_mac"
                  />
                  <div
                    className={`absolute top-1 left-1 w-5 h-5 rounded-full text-[10px] flex items-center justify-center font-bold tabular-nums ${item.rankBg}`}
                  >
                    {item.rank}
                  </div>
                </div>
                <div className="flex flex-col flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-on-surface truncate">
                      {item.name}
                    </h3>
                    <span className={`text-[11px] font-bold tabular-nums ${item.utilTone}`}>
                      Utilisasi {item.util}
                    </span>
                  </div>
                  <div className="text-xs text-on-surface-variant mt-0.5 truncate">
                    {item.specs}
                  </div>
                  <div className="flex items-center gap-1.5 mt-2 text-on-surface text-xs font-semibold tabular-nums">
                    <span className="material-symbols-outlined text-[16px] text-secondary">
                      trending_up
                    </span>
                    <span>Dipinjam {item.count} kali</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Finansial & Kas Denda + Dokumen Resmi */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <section className="lg:col-span-6 bg-gradient-to-br from-surface-container-low to-surface-container rounded-xl p-4 md:p-5 shadow-sm">
          <div className="flex items-start justify-between gap-2">
            <div className="flex flex-col">
              <span className="text-[11px] font-bold text-on-surface-variant flex items-center gap-1">
                <span className="material-symbols-outlined text-[16px] text-secondary">
                  payments
                </span>
                <span>Rekap Denda & Sanksi Keterlambatan</span>
              </span>
              <h2 className="font-display text-base font-semibold text-on-surface mt-1">
                Kas Operasional Lab
              </h2>
            </div>
            <span className="px-2.5 py-1 bg-surface-container-lowest text-on-surface text-[11px] font-bold rounded-lg shadow-sm">
              Audit Real-Time
            </span>
          </div>

          <div className="mt-4 p-3 bg-surface-container-lowest rounded-lg flex items-center justify-between shadow-sm">
            <div>
              <span className="text-[11px] font-bold text-on-surface-variant block">
                Total Kas Denda Terkumpul
              </span>
              <span className="font-display text-[22px] text-primary font-bold tabular-nums">
                Rp {metrics.totalCash.toLocaleString('id-ID')}
              </span>
            </div>
            <span className="px-2.5 py-1 rounded-lg bg-tertiary-fixed text-on-tertiary-fixed text-[11px] font-bold">
              Terserap 100%
            </span>
          </div>

          <div className="mt-4 flex flex-col gap-2">
            <span className="text-[11px] font-bold text-on-surface-variant">
              Realisasi Alokasi Dana Denda:
            </span>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="p-3 rounded-lg bg-surface-container-lowest flex flex-col gap-1">
                <div className="flex items-center justify-between text-[11px] font-semibold">
                  <span className="text-on-surface-variant">Sparepart & Charger</span>
                  <span className="text-primary font-bold">60%</span>
                </div>
                <span className="text-xs font-bold text-on-surface tabular-nums">
                  Rp {metrics.sparepartCash.toLocaleString('id-ID')}
                </span>
                <div className="w-full bg-surface-container-high h-1.5 rounded-full overflow-hidden mt-0.5">
                  <div className="bg-primary h-full rounded-full" style={{ width: '60%' }} />
                </div>
              </div>

              <div className="p-3 rounded-lg bg-surface-container-lowest flex flex-col gap-1">
                <div className="flex items-center justify-between text-[11px] font-semibold">
                  <span className="text-on-surface-variant">Pembersihan Unit</span>
                  <span className="text-secondary font-bold">40%</span>
                </div>
                <span className="text-xs font-bold text-on-surface tabular-nums">
                  Rp {metrics.cleaningCash.toLocaleString('id-ID')}
                </span>
                <div className="w-full bg-surface-container-high h-1.5 rounded-full overflow-hidden mt-0.5">
                  <div
                    className="bg-secondary-container h-full rounded-full"
                    style={{ width: '40%' }}
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Dokumen Resmi Kampus */}
        <section className="lg:col-span-6 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[20px]">
                folder_special
              </span>
              <h2 className="font-display text-base font-semibold text-on-surface">
                Dokumen Resmi Kampus
              </h2>
            </div>
            <span className="text-[11px] font-bold text-on-surface-variant">
              Format BMN Kemendikbud
            </span>
          </div>

          <div className="flex flex-col gap-2.5">
            <div className="bg-surface-container-lowest rounded-xl p-3.5 shadow-sm flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-lg bg-error-container text-on-error-container flex items-center justify-center flex-shrink-0">
                  <span className="material-symbols-outlined text-[24px]">
                    picture_as_pdf
                  </span>
                </div>
                <div className="flex flex-col min-w-0">
                  <h3 className="text-xs md:text-sm font-semibold text-on-surface truncate">
                    Laporan Inventaris Bulanan BMN
                  </h3>
                  <span className="text-xs text-on-surface-variant truncate">
                    Standar Audit Aset TIK Kampus
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => downloadSummaryReport('Laporan-Inventaris-Bulanan-BMN')}
                className="px-3.5 py-2 rounded-lg bg-surface-container-high text-primary hover:bg-primary hover:text-on-primary text-xs font-semibold transition-colors flex items-center gap-1 flex-shrink-0 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">download</span>
                <span>Unduh</span>
              </button>
            </div>

            <div className="bg-surface-container-lowest rounded-xl p-3.5 shadow-sm flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-lg bg-surface-container-high text-primary flex items-center justify-center flex-shrink-0">
                  <span className="material-symbols-outlined text-[24px]">
                    assignment_late
                  </span>
                </div>
                <div className="flex flex-col min-w-0">
                  <h3 className="text-xs md:text-sm font-semibold text-on-surface truncate">
                    Berita Acara Kerusakan & Hilang
                  </h3>
                  <span className="text-xs text-on-surface-variant truncate">
                    Formulir klaim garansi & ganti rugi
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={onOpenCreateBa}
                className="px-3.5 py-2 rounded-lg bg-primary-fixed text-on-primary-fixed hover:bg-primary hover:text-on-primary text-xs font-semibold transition-colors flex items-center gap-1 flex-shrink-0 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">add_circle</span>
                <span>Buat BA</span>
              </button>
            </div>

            {/* Created BA List */}
            {incidents.map((inc) => (
              <div
                key={inc.id}
                className="bg-surface-container-low rounded-xl p-3 flex items-center justify-between gap-3 text-xs border border-outline-variant/30"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-primary">
                      {inc.baNumber}
                    </span>
                    <span className="text-on-surface-variant">·</span>
                    <span className="font-semibold text-on-surface truncate">
                      {inc.assetCode} ({inc.laptopModel})
                    </span>
                  </div>
                  <p className="text-on-surface-variant truncate mt-0.5">
                    {inc.description}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={inc.status === 'selesai'}
                  onClick={() => onAdvanceIncidentStatus(inc)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex-shrink-0 cursor-pointer disabled:cursor-default ${
                    inc.status === 'selesai'
                      ? 'bg-tertiary-fixed text-on-tertiary-fixed'
                      : 'bg-surface-container-lowest text-primary hover:bg-primary hover:text-on-primary transition-colors'
                  }`}
                >
                  {inc.status === 'selesai'
                    ? 'Selesai'
                    : inc.status === 'diproses'
                      ? 'Selesaikan'
                      : 'Proses BA'}
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
