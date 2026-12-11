import React from 'react';
import type { DueAlertItem, LaptopAsset, TransactionLog } from '../types';

interface DashboardViewProps {
  staffName: string;
  laptops: LaptopAsset[];
  transactions: TransactionLog[];
  dueAlerts: DueAlertItem[];
  isSyncing: boolean;
  onSync: () => void;
  onOpenNewRental: () => void;
  onOpenScanUnit: () => void;
  onOpenVerifyStudent: () => void;
  onOpenServiceForm: () => void;
  onSendWhatsApp: (alert: DueAlertItem) => void;
  onSendEmail: (alert: DueAlertItem) => void;
  onResolveReturn: (assetCode: string) => void;
  onNavigateLogs: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  staffName,
  laptops,
  transactions,
  dueAlerts,
  isSyncing,
  onSync,
  onOpenNewRental,
  onOpenScanUnit,
  onOpenVerifyStudent,
  onOpenServiceForm,
  onSendWhatsApp,
  onSendEmail,
  onResolveReturn,
  onNavigateLogs,
}) => {
  // Compute real-time deltas over the campus baseline of 120 units (84 ready, 28 dipinjam, 8 maintenance)
  const readyInSample = laptops.filter((l) => l.status === 'tersedia').length;
  const loanedInSample = laptops.filter((l) => l.status === 'dipinjam').length;
  const maintInSample = laptops.filter((l) => l.status === 'maintenance').length;

  // Initial baseline sample has 3 ready, 4 dipinjam, 1 maintenance (8 units) representing 120 campus fleet
  const fleetExtra = Math.max(0, laptops.length - 8);
  const readyCount = Math.max(0, 84 + (readyInSample - 3));
  const loanedCount = Math.max(0, 28 + (loanedInSample - 4));
  const maintCount = Math.max(0, 8 + (maintInSample - 1));
  const totalCount = 120 + fleetExtra;

  const readyPct = Math.round((readyCount / Math.max(1, totalCount)) * 100);
  const loanedPct = Math.round((loanedCount / Math.max(1, totalCount)) * 100);
  const maintPct = Math.max(0, 100 - readyPct - loanedPct);

  const dueTodayCount = Math.max(0, 3 + dueAlerts.length);
  const fineTotal =
    350000 +
    transactions
      .filter((t) => t.eventType === 'penalty' && !['evt-9840', 'evt-9836'].includes(t.id))
      .reduce((sum, t) => sum + (t.fineAmount || 0), 0);

  const fineDisplay =
    fineTotal >= 1000000
      ? `Rp ${(fineTotal / 1000000).toFixed(2)} jt`
      : `Rp ${Math.round(fineTotal / 1000)}k`;

  const recentLogs = transactions.slice(0, 5);

  const getEventIcon = (type: TransactionLog['eventType']) => {
    switch (type) {
      case 'checkin':
        return { icon: 'assignment_return', box: 'bg-surface-container text-tertiary', statusColor: 'text-tertiary', label: 'Kembali' };
      case 'checkout':
        return { icon: 'key', box: 'bg-surface-container text-primary', statusColor: 'text-secondary', label: 'Dipinjam' };
      case 'penalty':
        return { icon: 'receipt', box: 'bg-surface-container text-tertiary-container', statusColor: 'text-tertiary', label: 'Denda' };
      case 'service':
        return { icon: 'handyman', box: 'bg-error-container/40 text-error', statusColor: 'text-error', label: 'Service' };
      default:
        return { icon: 'sensors', box: 'bg-surface-container text-on-surface-variant', statusColor: 'text-secondary', label: 'RFID' };
    }
  };

  return (
    <div className="flex flex-col gap-6 pb-4">
      {/* 1. Welcome Greeting Banner with Shift Info */}
      <section className="relative overflow-hidden rounded-xl bg-gradient-to-br from-primary to-primary-container text-on-primary p-4 md:p-6 shadow-md">
        <div className="absolute -right-6 -bottom-6 w-36 h-36 rounded-full bg-secondary-container/20 blur-xl pointer-events-none" />
        <div className="relative z-10 flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 text-surface-bright font-semibold">
              <span className="material-symbols-outlined text-[16px] text-tertiary-fixed-dim">
                schedule
              </span>
              <span>Shift Pagi · Lab Gedung B</span>
            </span>
            <span className="font-mono tabular-nums text-[11px] font-semibold text-on-primary-container">
              08:00 - 16:00 WIB
            </span>
          </div>

          <div className="pt-1">
            <h1 className="font-display text-[22px] md:text-[26px] font-bold tracking-tight text-on-primary">
              Halo, {staffName}
            </h1>
            <p className="text-xs md:text-sm text-primary-fixed/90 mt-0.5">
              Semua sistem barcode reader & loker aktif optimal.
            </p>
          </div>

          <div className="flex items-center justify-between pt-2 text-xs">
            <span className="flex items-center gap-1.5 text-on-primary-container font-semibold">
              <span className="material-symbols-outlined text-[16px]">verified_user</span>
              <span>Presensi Terverifikasi</span>
            </span>
            <button
              type="button"
              onClick={onSync}
              disabled={isSyncing}
              className="flex items-center gap-1 text-secondary-fixed hover:text-white font-semibold transition-colors px-2 py-1 rounded-lg hover:bg-white/10 cursor-pointer disabled:opacity-60"
            >
              <span>{isSyncing ? 'Menyinkron...' : 'Sinkron'}</span>
              <span
                className={`material-symbols-outlined text-[15px] ${
                  isSyncing ? 'animate-spin' : ''
                }`}
              >
                sync
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* 2. Quick Action Shortcuts */}
      <section className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-semibold text-on-surface">
            Aksi Cepat
          </h2>
          <span className="md:hidden text-[11px] font-bold text-on-surface-variant">
            Geser →
          </span>
        </div>
        <div className="flex md:grid md:grid-cols-4 items-center gap-2.5 overflow-x-auto pb-1 no-scrollbar">
          <button
            type="button"
            onClick={onOpenNewRental}
            className="flex-shrink-0 flex items-center justify-center gap-2 h-11 px-4 rounded-xl bg-primary text-on-primary text-xs font-semibold shadow-sm hover:bg-primary-container active:scale-95 transition-all whitespace-nowrap cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">add_circle</span>
            <span>+ Sewa Baru</span>
          </button>

          <button
            type="button"
            onClick={onOpenScanUnit}
            className="flex-shrink-0 flex items-center justify-center gap-2 h-11 px-4 rounded-xl bg-surface-container-high text-primary text-xs font-semibold hover:bg-surface-container-highest active:scale-95 transition-all whitespace-nowrap cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">qr_code_scanner</span>
            <span>Scan Unit</span>
          </button>

          <button
            type="button"
            onClick={onOpenVerifyStudent}
            className="flex-shrink-0 flex items-center justify-center gap-2 h-11 px-4 rounded-xl bg-surface-container-high text-primary text-xs font-semibold hover:bg-surface-container-highest active:scale-95 transition-all whitespace-nowrap cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">badge</span>
            <span>Verifikasi Mhs</span>
          </button>

          <button
            type="button"
            onClick={onOpenServiceForm}
            className="flex-shrink-0 flex items-center justify-center gap-2 h-11 px-4 rounded-xl bg-surface-container-high text-primary text-xs font-semibold hover:bg-surface-container-highest active:scale-95 transition-all whitespace-nowrap cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">build</span>
            <span>Input Service</span>
          </button>
        </div>
      </section>

      {/* 3. Quick Metrics Cards (2x2 mobile, 4-col desktop) */}
      <section className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-semibold text-on-surface">
            Ringkasan Unit Kampus
          </h2>
          <span className="text-[11px] font-bold text-outline">Real-time</span>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Metric 1: Total Unit */}
          <div className="flex flex-col justify-between p-4 rounded-xl bg-surface-container-lowest shadow-sm gap-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-on-surface-variant">
                Total Unit
              </span>
              <span className="material-symbols-outlined text-primary text-[20px]">
                laptop_chromebook
              </span>
            </div>
            <div>
              <div className="font-display text-[22px] font-bold text-on-surface tabular-nums">
                {totalCount}
              </div>
              <p className="text-xs text-outline">Laptop Siap Edar</p>
            </div>
            <div className="flex flex-col gap-1 pt-1">
              <div className="flex items-center justify-between text-[11px] font-semibold tabular-nums">
                <span className="text-tertiary">{readyCount} Ready</span>
                <span className="text-secondary">{loanedCount} Sewa</span>
              </div>
              <div className="w-full bg-surface-container rounded-full h-1.5 overflow-hidden flex">
                <div className="bg-tertiary-container h-full" style={{ width: `${readyPct}%` }} />
                <div className="bg-secondary h-full" style={{ width: `${loanedPct}%` }} />
                <div className="bg-error h-full" style={{ width: `${maintPct}%` }} />
              </div>
              <span className="text-[10px] font-bold text-error tabular-nums">
                {maintCount} Unit Perawatan
              </span>
            </div>
          </div>

          {/* Metric 2: Peminjaman Aktif */}
          <div className="flex flex-col justify-between p-4 rounded-xl bg-surface-container-lowest shadow-sm gap-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-on-surface-variant">
                Peminjaman
              </span>
              <span className="material-symbols-outlined text-secondary text-[20px]">
                assignment_turned_in
              </span>
            </div>
            <div>
              <div className="font-display text-[22px] font-bold text-on-surface tabular-nums">
                {loanedCount}{' '}
                <span className="text-xs font-normal text-on-surface-variant">Unit</span>
              </div>
              <p className="text-xs text-on-surface-variant">Aktif hari ini</p>
            </div>
            <div className="inline-flex items-center gap-1 pt-1 text-tertiary text-[11px] font-bold">
              <span className="material-symbols-outlined text-[16px]">trending_up</span>
              <span>+4 unit vs kemarin</span>
            </div>
          </div>

          {/* Metric 3: Jatuh Tempo Hari Ini */}
          <div className="flex flex-col justify-between p-4 rounded-xl bg-surface-container-lowest shadow-sm gap-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-on-surface-variant">
                Jatuh Tempo
              </span>
              <span className="material-symbols-outlined text-error text-[20px]">
                schedule
              </span>
            </div>
            <div>
              <div className="font-display text-[22px] font-bold text-error tabular-nums">
                {dueTodayCount}{' '}
                <span className="text-xs font-normal text-on-surface-variant">Unit</span>
              </div>
              <p className="text-xs text-on-surface-variant">Sebelum 17:00 WIB</p>
            </div>
            <div className="inline-flex items-center gap-1 pt-1 text-on-error-container text-[11px] font-bold bg-error-container/60 px-2 py-0.5 rounded w-fit">
              <span className="material-symbols-outlined text-[14px]">warning</span>
              <span>Perlu dicek</span>
            </div>
          </div>

          {/* Metric 4: Denda Terkumpul */}
          <div className="flex flex-col justify-between p-4 rounded-xl bg-surface-container-lowest shadow-sm gap-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-on-surface-variant">
                Denda Terkumpul
              </span>
              <span className="material-symbols-outlined text-tertiary-container text-[20px]">
                payments
              </span>
            </div>
            <div>
              <div className="font-display text-lg font-bold text-on-surface tabular-nums">
                {fineDisplay}
              </div>
              <p className="text-xs text-on-surface-variant">Minggu berjalan</p>
            </div>
            <div className="inline-flex items-center gap-1 pt-1 text-tertiary text-[11px] font-bold">
              <span className="material-symbols-outlined text-[16px]">check_circle</span>
              <span>92% Lunas kasir</span>
            </div>
          </div>
        </div>
      </section>

      {/* Desktop 2-Column Content Split: Peringatan Jatuh Tempo + Aktivitas Terkini */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* 4. Peringatan Jatuh Tempo */}
        <section className="lg:col-span-5 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <span className="material-symbols-outlined text-error text-[20px]">alarm</span>
              <h2 className="font-display text-base font-semibold text-on-surface">
                Peringatan Jatuh Tempo
              </h2>
            </div>
            <span className="text-[11px] font-bold text-on-error-container">
              {dueAlerts.length} Terdekat
            </span>
          </div>

          <div className="flex flex-col gap-3">
            {dueAlerts.length === 0 ? (
              <div className="p-6 rounded-xl bg-surface-container-lowest shadow-sm text-center text-xs text-on-surface-variant">
                Semua unit jatuh tempo telah diselesaikan.
              </div>
            ) : (
              dueAlerts.map((alert) => {
                const isCritical = alert.urgency === 'critical';
                return (
                  <div
                    key={alert.id}
                    className="flex flex-col p-4 rounded-xl bg-surface-container-lowest shadow-sm gap-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className={`w-10 h-10 rounded-full flex items-center justify-center font-display text-sm font-bold flex-shrink-0 ${
                            isCritical
                              ? 'bg-error-container text-on-error-container'
                              : 'bg-secondary-fixed text-on-secondary-fixed'
                          }`}
                        >
                          {alert.initials}
                        </div>
                        <div className="flex flex-col min-w-0">
                          <span className="text-sm font-semibold text-on-surface truncate">
                            {alert.studentName}
                          </span>
                          <span className="text-xs text-outline truncate tabular-nums">
                            {alert.nimProgram}
                          </span>
                        </div>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold whitespace-nowrap ${
                          isCritical
                            ? 'bg-error-container text-on-error-container'
                            : 'bg-surface-container-high text-secondary'
                        }`}
                      >
                        {alert.statusLabel}
                      </span>
                    </div>

                    <div className="flex items-center justify-between bg-surface-container-low px-3 py-2 rounded-lg text-xs">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="material-symbols-outlined text-on-surface-variant text-[18px]">
                          laptop
                        </span>
                        <span className="font-semibold text-on-surface truncate">
                          {alert.unitLabel}
                        </span>
                      </div>
                      <span
                        className={`text-[11px] font-bold flex-shrink-0 tabular-nums ${
                          isCritical ? 'text-error' : 'text-on-surface'
                        }`}
                      >
                        Batas: {alert.dueTime}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 pt-0.5">
                      <button
                        type="button"
                        onClick={() => onSendWhatsApp(alert)}
                        className={`flex-1 flex items-center justify-center gap-1.5 h-10 rounded-lg text-xs font-semibold active:scale-95 transition-transform cursor-pointer ${
                          isCritical
                            ? 'bg-tertiary text-on-tertiary shadow-sm'
                            : 'bg-surface-container-high text-primary'
                        }`}
                      >
                        <span className="material-symbols-outlined text-[18px]">chat</span>
                        <span>
                          {alert.reminded
                            ? 'Terkirim via WA'
                            : isCritical
                              ? 'Ingatkan WhatsApp'
                              : 'Kirim Notifikasi Rutin'}
                        </span>
                      </button>
                      {isCritical && (
                        <button
                          type="button"
                          onClick={() => onSendEmail(alert)}
                          title="Kirim Pengingat Email"
                          className="w-10 h-10 flex items-center justify-center rounded-lg bg-surface-container text-on-surface-variant hover:text-primary active:scale-95 transition-colors cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-[20px]">mail</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onResolveReturn(alert.assetCode)}
                        title="Proses Pengembalian"
                        className="w-10 h-10 flex items-center justify-center rounded-lg bg-surface-container text-tertiary hover:bg-tertiary-fixed/40 active:scale-95 transition-colors cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[20px]">
                          assignment_return
                        </span>
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* 5. Aktivitas Terkini */}
        <section className="lg:col-span-7 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <span className="material-symbols-outlined text-primary text-[20px]">
                history
              </span>
              <h2 className="font-display text-base font-semibold text-on-surface">
                Aktivitas Terkini
              </h2>
            </div>
            <button
              type="button"
              onClick={onNavigateLogs}
              className="text-xs font-semibold text-primary hover:underline cursor-pointer"
            >
              Lihat Log
            </button>
          </div>

          <div className="flex flex-col rounded-xl bg-surface-container-lowest shadow-sm divide-y divide-outline-variant/20 overflow-hidden">
            {recentLogs.map((log) => {
              const meta = getEventIcon(log.eventType);
              return (
                <div
                  key={log.id}
                  className="flex items-center justify-between p-4 hover:bg-surface-container-low/50 transition-colors gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${meta.box}`}
                    >
                      <span className="material-symbols-outlined text-[20px]">
                        {meta.icon}
                      </span>
                    </div>
                    <div className="flex flex-col min-w-0">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-xs font-semibold text-on-surface truncate">
                          {log.borrowerName}
                        </span>
                        <span className="font-mono text-[10px] font-semibold text-on-surface-variant flex-shrink-0">
                          {log.assetCode}
                        </span>
                      </div>
                      <span className="text-xs text-outline truncate mt-0.5">
                        {log.conditionNote}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col items-end flex-shrink-0">
                    <span className={`text-[11px] font-bold tabular-nums ${meta.statusColor}`}>
                      {log.eventType === 'penalty' && log.fineAmount > 0
                        ? `+Rp ${log.fineAmount.toLocaleString('id-ID')}`
                        : meta.label}
                    </span>
                    <span className="text-[11px] text-outline tabular-nums">
                      {log.timeLabel}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
