import React, { useMemo, useState } from 'react';
import type { TransactionEventType, TransactionLog } from '../types';

interface RawDataViewProps {
  transactions: TransactionLog[];
  onOpenScanUnit: () => void;
  onMarkFinePaid: (trx: TransactionLog) => void;
  onRecordRfidScan: () => void;
  onShowToast: (title: string, message: string, tone?: 'info' | 'success' | 'warning') => void;
}

export const RawDataView: React.FC<RawDataViewProps> = ({
  transactions,
  onOpenScanUnit,
  onMarkFinePaid,
  onRecordRfidScan,
  onShowToast,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDate, setSelectedDate] = useState<string>('all');
  const [selectedEventType, setSelectedEventType] = useState<'all' | TransactionEventType>('all');
  const [visibleLimit, setVisibleLimit] = useState(6);

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return transactions.filter((item) => {
      const matchesDate = selectedDate === 'all' || item.dateKey === selectedDate;
      const matchesType =
        selectedEventType === 'all' || item.eventType === selectedEventType;
      const matchesQuery =
        !q ||
        item.eventCode.toLowerCase().includes(q) ||
        item.trxCode.toLowerCase().includes(q) ||
        item.assetCode.toLowerCase().includes(q) ||
        item.laptopModel.toLowerCase().includes(q) ||
        item.borrowerName.toLowerCase().includes(q) ||
        item.borrowerInfo.toLowerCase().includes(q);
      return matchesDate && matchesType && matchesQuery;
    });
  }, [transactions, searchQuery, selectedDate, selectedEventType]);

  const displayedLogs = filteredLogs.slice(0, visibleLimit);
  const totalTodayDisplay = 42 + Math.max(0, transactions.length - 8);

  const downloadFile = (format: 'csv' | 'xls') => {
    const headers = [
      'Event ID',
      'Waktu',
      'Tanggal',
      'Tipe Event',
      'Kode Transaksi',
      'Kode Aset',
      'Model Laptop',
      'Peminjam / Lokasi',
      'Info Akademik',
      'Petugas',
      'Kondisi / Catatan',
      'Denda (Rp)',
    ];
    const rows = filteredLogs.map((l) => [
      l.eventCode,
      l.timeLabel,
      l.dateKey,
      l.eventType.toUpperCase(),
      l.trxCode,
      l.assetCode,
      l.laptopModel,
      l.borrowerName,
      l.borrowerInfo,
      l.staffName,
      l.conditionNote,
      String(l.fineAmount || 0),
    ]);

    const sep = format === 'csv' ? ',' : '\t';
    const content = [headers, ...rows]
      .map((row) =>
        row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(sep),
      )
      .join('\n');

    const blob = new Blob([content], {
      type:
        format === 'csv'
          ? 'text/csv;charset=utf-8;'
          : 'application/vnd.ms-excel;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `log-transaksi-edurent.${format}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    onShowToast(
      format === 'csv' ? 'Ekspor CSV Berhasil' : 'Ekspor Excel Berhasil',
      `${filteredLogs.length} baris log transaksi diunduh.`,
      'success',
    );
  };

  const getEventStyle = (type: TransactionEventType) => {
    switch (type) {
      case 'checkout':
        return {
          codeText: 'text-primary',
          badgeBg: 'bg-primary-fixed text-on-primary-fixed',
          badgeIcon: 'file_upload',
          badgeLabel: 'Check-Out',
          iconBg: 'bg-surface-container text-primary',
          deviceIcon: 'laptop_mac',
        };
      case 'checkin':
        return {
          codeText: 'text-tertiary',
          badgeBg: 'bg-tertiary-fixed text-on-tertiary-fixed',
          badgeIcon: 'file_download',
          badgeLabel: 'Check-In',
          iconBg: 'bg-surface-container text-tertiary',
          deviceIcon: 'laptop_chromebook',
        };
      case 'penalty':
        return {
          codeText: 'text-error',
          badgeBg: 'bg-error-container text-on-error-container',
          badgeIcon: 'warning',
          badgeLabel: 'Denda Terbit',
          iconBg: 'bg-surface-container text-error',
          deviceIcon: 'laptop_windows',
        };
      case 'service':
        return {
          codeText: 'text-error',
          badgeBg: 'bg-error-container text-on-error-container',
          badgeIcon: 'build',
          badgeLabel: 'Service Unit',
          iconBg: 'bg-error-container/40 text-error',
          deviceIcon: 'handyman',
        };
      default:
        return {
          codeText: 'text-on-surface-variant',
          badgeBg: 'bg-surface-container-high text-on-surface',
          badgeIcon: 'sensors',
          badgeLabel: 'RFID Checkpoint',
          iconBg: 'bg-surface-container text-on-surface',
          deviceIcon: 'devices_other',
        };
    }
  };

  return (
    <div className="flex flex-col gap-4 pb-8">
      {/* Top Context */}
      <section className="flex flex-col gap-1">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-secondary">
            Audit Trail & Keamanan
          </span>
          <div className="inline-flex items-center gap-1.5 text-tertiary text-xs font-semibold">
            <span className="material-symbols-outlined text-[16px]">sync</span>
            <span>Sinkronisasi Aktif</span>
          </div>
        </div>
        <h1 className="font-display text-[22px] font-bold text-on-surface">
          Log Transaksi Real-time
        </h1>
        <p className="text-xs md:text-sm text-on-surface-variant">
          Riwayat peristiwa sistem, peminjaman fisik, serah-terima unit, dan rekonsiliasi denda otomatis.
        </p>
      </section>

      {/* Interactive Controls */}
      <section className="flex flex-col gap-2.5">
        <div className="relative w-full">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-on-surface-variant">
            <span className="material-symbols-outlined text-[20px]">search</span>
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari ID Transaksi, NIM, atau ID Aset..."
            className="w-full h-11 pl-10 pr-11 rounded-xl bg-surface-container-lowest border border-outline-variant/40 text-on-surface placeholder:text-on-surface-variant/70 text-xs md:text-sm focus:outline-none focus:border-primary shadow-sm transition-colors"
          />
          <button
            type="button"
            onClick={onOpenScanUnit}
            title="Scan Barcode / QR"
            className="absolute inset-y-0 right-0 pr-3 flex items-center text-on-surface-variant hover:text-primary transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">qr_code_scanner</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <select
              aria-label="Filter Tanggal"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="appearance-none pl-3 pr-8 py-2 rounded-lg bg-surface-container text-on-surface text-xs font-semibold shadow-sm focus:outline-none cursor-pointer"
            >
              <option value="all">Semua Tanggal</option>
              <option value="2024-10-24">Hari ini (24 Okt 2024)</option>
              <option value="2024-10-23">23 Okt 2024</option>
              <option value="2024-10-22">22 Okt 2024</option>
            </select>
            <span className="material-symbols-outlined pointer-events-none absolute right-2 top-2 text-[16px] text-on-surface-variant">
              expand_more
            </span>
          </div>

          <div className="relative">
            <select
              aria-label="Filter Tipe Event"
              value={selectedEventType}
              onChange={(e) =>
                setSelectedEventType(e.target.value as 'all' | TransactionEventType)
              }
              className="appearance-none pl-3 pr-8 py-2 rounded-lg bg-surface-container text-on-surface text-xs font-semibold shadow-sm focus:outline-none cursor-pointer"
            >
              <option value="all">Semua Event</option>
              <option value="checkout">Check-out (Pinjam)</option>
              <option value="checkin">Check-in (Kembali)</option>
              <option value="penalty">Denda Terbit</option>
              <option value="rfid">Audit / RFID Scan</option>
              <option value="service">Service Unit</option>
            </select>
            <span className="material-symbols-outlined pointer-events-none absolute right-2 top-2 text-[16px] text-on-surface-variant">
              arrow_drop_down
            </span>
          </div>

          <div className="flex items-center gap-1.5 ml-auto">
            <button
              type="button"
              onClick={onRecordRfidScan}
              className="flex items-center gap-1 px-3 h-9 rounded-lg bg-surface-container-high text-primary hover:bg-primary hover:text-on-primary text-xs font-semibold transition-colors shadow-sm cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px]">sensors</span>
              <span className="hidden sm:inline">Catat RFID</span>
            </button>
            <button
              type="button"
              onClick={() => downloadFile('csv')}
              title="Unduh CSV"
              className="flex items-center justify-center w-9 h-9 rounded-lg bg-surface-container text-on-surface hover:bg-surface-container-high transition-colors shadow-sm cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">table_view</span>
            </button>
            <button
              type="button"
              onClick={() => downloadFile('xls')}
              title="Unduh Excel"
              className="flex items-center justify-center w-9 h-9 rounded-lg bg-surface-container text-on-surface hover:bg-surface-container-high transition-colors shadow-sm cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">file_download</span>
            </button>
          </div>
        </div>

        {/* Counter Banner */}
        <div className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-surface-container-low shadow-sm">
          <span className="text-xs font-semibold text-on-surface">
            Total Transaksi Hari Ini
          </span>
          <span className="text-xs font-bold text-primary tabular-nums">
            {totalTodayDisplay} Peristiwa
          </span>
        </div>
      </section>

      {/* Live Stream Timeline */}
      {displayedLogs.length === 0 ? (
        <div className="bg-surface-container-lowest rounded-xl p-8 text-center shadow-sm flex flex-col items-center gap-2">
          <span className="material-symbols-outlined text-[32px] text-outline">
            receipt_long
          </span>
          <p className="text-sm font-semibold text-on-surface">
            Tidak ada log transaksi yang cocok
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSelectedDate('all');
              setSelectedEventType('all');
            }}
            className="mt-1 px-4 py-2 rounded-xl bg-surface-container text-primary text-xs font-semibold cursor-pointer"
          >
            Tampilkan Semua Log
          </button>
        </div>
      ) : (
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {displayedLogs.map((log) => {
            const style = getEventStyle(log.eventType);
            return (
              <article
                key={log.id}
                className="flex flex-col rounded-xl bg-surface-container-lowest shadow-sm border border-outline-variant/30 p-4 gap-3"
              >
                {/* Header Row */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs">
                    <span
                      className={`font-mono font-bold tracking-wide ${style.codeText}`}
                    >
                      {log.eventCode}
                    </span>
                    <span className="text-outline-variant" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-on-surface-variant flex items-center gap-1 tabular-nums">
                      <span className="material-symbols-outlined text-[14px]">
                        schedule
                      </span>
                      {log.timeLabel}
                    </span>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 ${style.badgeBg}`}
                  >
                    <span className="material-symbols-outlined text-[14px]">
                      {style.badgeIcon}
                    </span>
                    <span>{style.badgeLabel}</span>
                  </span>
                </div>

                {/* Main Subject */}
                <div className="flex items-center gap-3">
                  <div
                    className={`w-12 h-12 rounded-lg flex items-center justify-center flex-shrink-0 ${style.iconBg}`}
                  >
                    <span className="material-symbols-outlined text-[24px]">
                      {style.deviceIcon}
                    </span>
                  </div>
                  <div className="flex flex-col min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="font-display text-sm font-semibold text-on-surface truncate">
                        {log.laptopModel}
                      </h2>
                      <span className="font-mono text-[11px] font-semibold text-on-surface-variant">
                        {log.assetCode}
                      </span>
                    </div>
                    <span className="font-mono text-xs text-on-surface-variant truncate mt-0.5">
                      {log.trxCode}
                    </span>
                  </div>
                </div>

                {/* Detail Attribute Rows */}
                <div className="rounded-lg bg-surface-container-low p-3 flex flex-col gap-2 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-on-surface-variant flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-[16px] text-secondary">
                        {log.eventType === 'rfid' ? 'meeting_room' : 'person'}
                      </span>
                      <span>{log.eventType === 'rfid' ? 'Titik Scan' : 'Peminjam'}</span>
                    </span>
                    <div className="text-right">
                      <span className="font-semibold text-on-surface block">
                        {log.borrowerName}
                      </span>
                      <span className="text-on-surface-variant">{log.borrowerInfo}</span>
                    </div>
                  </div>

                  {log.durationStatus && (
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="text-on-surface-variant flex items-center gap-1.5">
                        <span
                          className={`material-symbols-outlined text-[16px] ${
                            log.eventType === 'penalty' ? 'text-error' : 'text-secondary'
                          }`}
                        >
                          {log.eventType === 'penalty' ? 'hourglass_bottom' : 'timer'}
                        </span>
                        <span>
                          {log.eventType === 'penalty'
                            ? 'Keterlambatan'
                            : 'Status Waktu'}
                        </span>
                      </span>
                      <span
                        className={`font-semibold tabular-nums ${
                          log.eventType === 'penalty' ? 'text-error' : 'text-tertiary'
                        }`}
                      >
                        {log.durationStatus}
                      </span>
                    </div>
                  )}

                  {log.eventType === 'penalty' || log.eventType === 'checkin' ? (
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="text-on-surface-variant flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-[16px] text-secondary">
                          payments
                        </span>
                        <span>
                          {log.eventType === 'penalty' ? 'Nominal Denda' : 'Total Denda'}
                        </span>
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-on-surface tabular-nums">
                          Rp {(log.fineAmount || 0).toLocaleString('id-ID')}
                        </span>
                        {log.fineStatus === 'QRIS Pending' ? (
                          <button
                            type="button"
                            onClick={() => onMarkFinePaid(log)}
                            className="px-2 py-0.5 rounded bg-error-container text-on-error-container text-[10px] font-bold hover:bg-error hover:text-on-error transition-colors cursor-pointer"
                          >
                            Tandai Lunas
                          </button>
                        ) : (
                          log.fineStatus && (
                            <span className="text-[10px] font-bold text-tertiary">
                              {log.fineStatus}
                            </span>
                          )
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="text-on-surface-variant flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-[16px] text-secondary">
                          badge
                        </span>
                        <span>Petugas TIK</span>
                      </span>
                      <span className="font-semibold text-on-surface">
                        {log.staffName}
                      </span>
                    </div>
                  )}

                  <div className="flex items-start justify-between gap-2 pt-1">
                    <span className="text-on-surface-variant flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-[16px] text-secondary">
                        {log.eventType === 'rfid' ? 'sensors' : 'checklist'}
                      </span>
                      <span>{log.eventType === 'rfid' ? 'Telemetri' : 'Kondisi'}</span>
                    </span>
                    <span className="text-on-surface text-right font-medium">
                      {log.signalInfo || log.conditionNote}
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* Pagination */}
      <div className="pt-2 flex flex-col items-center justify-center gap-2 text-center">
        <p className="text-xs text-on-surface-variant tabular-nums">
          Menampilkan {displayedLogs.length} dari {filteredLogs.length} log transaksi
        </p>
        {visibleLimit < filteredLogs.length && (
          <button
            type="button"
            onClick={() => setVisibleLimit((prev) => prev + 6)}
            className="px-5 py-2.5 rounded-xl bg-surface-container text-primary text-xs font-semibold hover:bg-surface-container-high active:scale-95 transition-all shadow-sm cursor-pointer"
          >
            Muat Log Lebih Awal
          </button>
        )}
      </div>
    </div>
  );
};
