import React, { useMemo, useState } from 'react';
import type { Borrower, LaptopAsset, LaptopStatus, MasterSubTab } from '../types';
import { CATEGORY_SPECS, TARIFF_RULES } from '../data/initialData';
import { SafeImage } from './SafeImage';

interface MasterDataViewProps {
  laptops: LaptopAsset[];
  borrowers: Borrower[];
  onOpenNewAsset: () => void;
  onOpenNewBorrower: () => void;
  onOpenScanUnit: () => void;
  onSelectLaptopDetail: (laptop: LaptopAsset) => void;
  onOpenCheckoutForLaptop: (laptop: LaptopAsset) => void;
  onOpenServiceUpdate: (laptop: LaptopAsset) => void;
  onToggleVerifyBorrower: (borrower: Borrower) => void;
}

export const MasterDataView: React.FC<MasterDataViewProps> = ({
  laptops,
  borrowers,
  onOpenNewAsset,
  onOpenNewBorrower,
  onOpenScanUnit,
  onSelectLaptopDetail,
  onOpenCheckoutForLaptop,
  onOpenServiceUpdate,
  onToggleVerifyBorrower,
}) => {
  const [subTab, setSubTab] = useState<MasterSubTab>('laptops');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | LaptopStatus>('all');
  const [visibleCount, setVisibleCount] = useState(4);

  const readyInSample = laptops.filter((l) => l.status === 'tersedia').length;
  const loanedInSample = laptops.filter((l) => l.status === 'dipinjam').length;
  const maintInSample = laptops.filter((l) => l.status === 'maintenance').length;
  const totalUnitBadge = 120 + Math.max(0, laptops.length - 8);

  const filteredLaptops = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return laptops.filter((item) => {
      const matchesStatus = statusFilter === 'all' || item.status === statusFilter;
      const matchesSearch =
        !q ||
        item.assetCode.toLowerCase().includes(q) ||
        item.model.toLowerCase().includes(q) ||
        item.series.toLowerCase().includes(q) ||
        item.location.toLowerCase().includes(q) ||
        (item.borrowerName || '').toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [laptops, searchQuery, statusFilter]);

  const filteredBorrowers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return borrowers.filter(
      (b) =>
        !q ||
        b.name.toLowerCase().includes(q) ||
        b.nim.toLowerCase().includes(q) ||
        b.faculty.toLowerCase().includes(q) ||
        b.studyProgram.toLowerCase().includes(q),
    );
  }, [borrowers, searchQuery]);

  const displayedLaptops = filteredLaptops.slice(0, visibleCount);
  const progressPct = Math.min(
    100,
    Math.round((displayedLaptops.length / Math.max(1, totalUnitBadge)) * 100),
  );

  return (
    <div className="flex flex-col gap-4 pb-8">
      {/* Top Academic Context */}
      <section className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-primary-fixed text-on-primary-fixed flex items-center justify-center">
              <span className="material-symbols-outlined text-[18px]">inventory_2</span>
            </span>
            <h1 className="font-display text-[22px] font-bold text-on-surface">
              Master Data Aset
            </h1>
          </div>
          <button
            type="button"
            onClick={subTab === 'borrowers' ? onOpenNewBorrower : onOpenNewAsset}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary text-on-primary text-xs font-semibold shadow-sm hover:bg-primary-container active:scale-95 transition-all whitespace-nowrap cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">add</span>
            <span>{subTab === 'borrowers' ? 'Mahasiswa Baru' : 'Aset Baru'}</span>
          </button>
        </div>
        <p className="text-xs md:text-sm text-on-surface-variant">
          Kelola inventaris perangkat keras, data mahasiswa, kategori komputasi, dan regulasi sewa kampus.
        </p>
      </section>

      {/* Segmented Tabs Switcher */}
      <section className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
        <button
          type="button"
          onClick={() => setSubTab('laptops')}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap flex-shrink-0 transition-colors cursor-pointer ${
            subTab === 'laptops'
              ? 'bg-primary text-on-primary shadow-sm'
              : 'bg-surface-container text-on-surface-variant hover:text-on-surface'
          }`}
        >
          <span className="material-symbols-outlined text-[18px]">laptop_mac</span>
          <span>Unit Laptop</span>
          <span
            className={`ml-1 px-1.5 py-0.5 rounded text-[10px] font-bold tabular-nums ${
              subTab === 'laptops'
                ? 'bg-primary-container text-on-primary-container'
                : 'bg-surface-container-highest text-on-surface-variant'
            }`}
          >
            {totalUnitBadge}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('borrowers')}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap flex-shrink-0 transition-colors cursor-pointer ${
            subTab === 'borrowers'
              ? 'bg-primary text-on-primary shadow-sm'
              : 'bg-surface-container text-on-surface-variant hover:text-on-surface'
          }`}
        >
          <span className="material-symbols-outlined text-[18px]">school</span>
          <span>Mahasiswa / Peminjam</span>
          <span
            className={`ml-1 px-1.5 py-0.5 rounded text-[10px] font-bold tabular-nums ${
              subTab === 'borrowers'
                ? 'bg-primary-container text-on-primary-container'
                : 'bg-surface-container-highest text-on-surface-variant'
            }`}
          >
            {450 + Math.max(0, borrowers.length - 6)}+
          </span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('categories')}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap flex-shrink-0 transition-colors cursor-pointer ${
            subTab === 'categories'
              ? 'bg-primary text-on-primary shadow-sm'
              : 'bg-surface-container text-on-surface-variant hover:text-on-surface'
          }`}
        >
          <span className="material-symbols-outlined text-[18px]">memory</span>
          <span>Kategori / Spek</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('rules')}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap flex-shrink-0 transition-colors cursor-pointer ${
            subTab === 'rules'
              ? 'bg-primary text-on-primary shadow-sm'
              : 'bg-surface-container text-on-surface-variant hover:text-on-surface'
          }`}
        >
          <span className="material-symbols-outlined text-[18px]">gavel</span>
          <span>Tarif & Aturan</span>
        </button>
      </section>

      {/* Search & Barcode Bar (shown for laptops & borrowers) */}
      {(subTab === 'laptops' || subTab === 'borrowers') && (
        <section className="flex flex-col gap-2.5">
          <div className="relative flex items-center w-full shadow-sm rounded-xl overflow-hidden bg-surface-container-lowest border border-outline-variant/30">
            <span className="material-symbols-outlined absolute left-3.5 text-on-surface-variant text-[20px]">
              search
            </span>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                subTab === 'laptops'
                  ? 'Cari No. Seri, Model, atau Barcode...'
                  : 'Cari Nama Mahasiswa, NIM, atau Fakultas...'
              }
              className="w-full h-11 pl-11 pr-12 text-sm text-on-surface bg-transparent focus:outline-none placeholder:text-outline"
            />
            <button
              type="button"
              onClick={onOpenScanUnit}
              title="Pindai QR / Barcode Fisik"
              className="absolute right-2 p-1.5 rounded-lg bg-surface-container-high text-primary hover:bg-primary hover:text-on-primary transition-colors flex items-center justify-center cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]">
                qr_code_scanner
              </span>
            </button>
          </div>

          {subTab === 'laptops' && (
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
              <button
                type="button"
                onClick={() => setStatusFilter('all')}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-bold whitespace-nowrap transition-colors cursor-pointer ${
                  statusFilter === 'all'
                    ? 'bg-primary-fixed text-on-primary-fixed'
                    : 'bg-surface-container-low text-on-surface hover:bg-surface-container'
                }`}
              >
                Semua ({laptops.length})
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('tersedia')}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-bold whitespace-nowrap flex items-center gap-1.5 transition-colors cursor-pointer ${
                  statusFilter === 'tersedia'
                    ? 'bg-tertiary-fixed text-on-tertiary-fixed'
                    : 'bg-surface-container-low text-on-surface hover:bg-surface-container'
                }`}
              >
                <span>Tersedia ({readyInSample})</span>
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('dipinjam')}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-bold whitespace-nowrap flex items-center gap-1.5 transition-colors cursor-pointer ${
                  statusFilter === 'dipinjam'
                    ? 'bg-secondary-fixed text-on-secondary-fixed'
                    : 'bg-surface-container-low text-on-surface hover:bg-surface-container'
                }`}
              >
                <span>Dipinjam ({loanedInSample})</span>
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('maintenance')}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-bold whitespace-nowrap flex items-center gap-1.5 transition-colors cursor-pointer ${
                  statusFilter === 'maintenance'
                    ? 'bg-error-container text-on-error-container'
                    : 'bg-surface-container-low text-on-surface hover:bg-surface-container'
                }`}
              >
                <span>Maintenance ({maintInSample})</span>
              </button>
            </div>
          )}
        </section>
      )}

      {/* TAB 1: UNIT LAPTOP */}
      {subTab === 'laptops' && (
        <>
          {displayedLaptops.length === 0 ? (
            <div className="bg-surface-container-lowest rounded-2xl p-8 text-center shadow-sm flex flex-col items-center gap-3">
              <span className="material-symbols-outlined text-[36px] text-outline">
                laptop_mac
              </span>
              <p className="text-sm font-semibold text-on-surface">
                Tidak ada unit laptop sesuai pencarian
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setStatusFilter('all');
                }}
                className="px-4 py-2 rounded-xl bg-surface-container text-primary text-xs font-semibold cursor-pointer"
              >
                Reset Filter
              </button>
            </div>
          ) : (
            <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {displayedLaptops.map((unit) => {
                const statusBadge =
                  unit.status === 'tersedia'
                    ? {
                        bg: 'bg-tertiary-fixed text-on-tertiary-fixed',
                        icon: 'check_circle',
                        label: 'Tersedia',
                        codeColor: 'text-primary',
                      }
                    : unit.status === 'dipinjam'
                      ? {
                          bg: 'bg-secondary-fixed text-on-secondary-fixed-variant',
                          icon: 'schedule',
                          label: 'Dipinjam',
                          codeColor: 'text-secondary',
                        }
                      : {
                          bg: 'bg-error-container text-on-error-container',
                          icon: 'build',
                          label: 'Maintenance',
                          codeColor: 'text-error',
                        };

                return (
                  <article
                    key={unit.id}
                    className="flex flex-col justify-between bg-surface-container-lowest rounded-2xl p-4 shadow-sm gap-3"
                  >
                    <div className="flex flex-col gap-3">
                      {/* Header */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-14 h-14 rounded-xl overflow-hidden bg-surface-container flex-shrink-0">
                            <SafeImage
                              src={unit.imageUrl}
                              alt={unit.model}
                              className="w-full h-full object-cover"
                              fallbackIcon="laptop_mac"
                            />
                          </div>
                          <div className="flex flex-col min-w-0">
                            <div className="flex items-center gap-1.5 text-[11px]">
                              <span
                                className={`font-mono font-bold tracking-wide ${statusBadge.codeColor}`}
                              >
                                {unit.assetCode}
                              </span>
                              <span className="text-outline" aria-hidden="true">
                                ·
                              </span>
                              <span className="text-on-surface-variant truncate">
                                {unit.series}
                              </span>
                            </div>
                            <h2 className="font-display text-base font-semibold text-on-surface truncate">
                              {unit.model}
                            </h2>
                            <div className="flex items-center gap-1 text-on-surface-variant text-xs mt-0.5">
                              <span className="material-symbols-outlined text-[14px]">
                                {unit.status === 'maintenance' ? 'build' : 'meeting_room'}
                              </span>
                              <span className="truncate">{unit.location}</span>
                            </div>
                          </div>
                        </div>

                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold flex-shrink-0 ${statusBadge.bg}`}
                        >
                          <span className="material-symbols-outlined text-[13px]">
                            {statusBadge.icon}
                          </span>
                          <span>{statusBadge.label}</span>
                        </span>
                      </div>

                      {/* Specs clean inline metadata */}
                      <div className="text-xs text-on-surface-variant flex flex-wrap items-center gap-x-2 gap-y-1">
                        {unit.specs.map((spec, idx) => (
                          <React.Fragment key={spec}>
                            {idx > 0 && (
                              <span className="text-outline-variant" aria-hidden="true">
                                ·
                              </span>
                            )}
                            <span className="font-medium text-on-surface-variant">
                              {spec}
                            </span>
                          </React.Fragment>
                        ))}
                      </div>

                      {/* State-specific middle block */}
                      {unit.status === 'tersedia' && (
                        <div className="flex items-center justify-between p-2.5 rounded-xl bg-surface-container-low text-on-surface-variant text-xs font-semibold">
                          <div className="flex items-center gap-1.5">
                            <span className="material-symbols-outlined text-[16px] text-tertiary">
                              verified
                            </span>
                            <span>{unit.conditionLabel}</span>
                          </div>
                          <div className="flex items-center gap-1 text-tertiary font-bold tabular-nums">
                            <span className="material-symbols-outlined text-[15px]">
                              battery_charging_90
                            </span>
                            <span>{unit.batteryHealth}%</span>
                          </div>
                        </div>
                      )}

                      {unit.status === 'dipinjam' && (
                        <div className="flex flex-col gap-1.5 p-2.5 rounded-xl bg-surface-container-low">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <div className="w-6 h-6 rounded-full bg-secondary text-on-secondary text-[10px] flex items-center justify-center font-bold flex-shrink-0">
                                {(unit.borrowerName || 'MH')
                                  .split(' ')
                                  .slice(0, 2)
                                  .map((s) => s[0])
                                  .join('')
                                  .toUpperCase()}
                              </div>
                              <span className="text-xs font-semibold text-on-surface truncate">
                                {unit.borrowerName || 'Mahasiswa Aktif'}
                              </span>
                            </div>
                            <span className="text-[11px] font-semibold text-on-surface-variant tabular-nums">
                              {unit.borrowerNim || '-'}
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-xs text-on-surface-variant">
                            <div className="flex items-center gap-1">
                              <span className="material-symbols-outlined text-[15px] text-secondary">
                                schedule
                              </span>
                              <span>{unit.borrowDuration || '2 Hari'}</span>
                            </div>
                            <span className="text-[11px] text-error font-semibold tabular-nums">
                              Batas: {unit.dueDateText || '17:00 WIB'}
                            </span>
                          </div>
                        </div>
                      )}

                      {unit.status === 'maintenance' && (
                        <div className="flex items-start gap-2 p-2.5 rounded-xl bg-error-container/40 text-on-surface text-xs">
                          <span className="material-symbols-outlined text-[18px] text-error flex-shrink-0 mt-0.5">
                            warning
                          </span>
                          <div className="flex flex-col">
                            <span className="font-bold text-on-error-container">
                              Kerusakan Dilaporkan:
                            </span>
                            <span className="text-on-surface-variant mt-0.5">
                              {unit.maintenanceNote ||
                                'Unit sedang dalam pemeriksaan teknisi Lab TIK.'}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2 pt-1">
                      {unit.status === 'tersedia' && (
                        <>
                          <button
                            type="button"
                            onClick={() => onSelectLaptopDetail(unit)}
                            className="flex-1 py-2.5 px-3 rounded-xl bg-surface-container text-on-surface text-xs font-semibold hover:bg-surface-container-high active:scale-[0.98] transition-all cursor-pointer"
                          >
                            Lihat Detail
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenCheckoutForLaptop(unit)}
                            className="flex-1 py-2.5 px-3 rounded-xl bg-primary text-on-primary text-xs font-semibold flex items-center justify-center gap-1 hover:bg-primary-container active:scale-[0.98] transition-all shadow-sm cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-[16px]">
                              outbox
                            </span>
                            <span>Pinjamkan</span>
                          </button>
                        </>
                      )}

                      {unit.status === 'dipinjam' && (
                        <>
                          <button
                            type="button"
                            onClick={() => onSelectLaptopDetail(unit)}
                            className="flex-1 py-2.5 px-3 rounded-xl bg-surface-container text-on-surface text-xs font-semibold hover:bg-surface-container-high active:scale-[0.98] transition-all cursor-pointer"
                          >
                            Lihat Peminjam
                          </button>
                          <button
                            type="button"
                            onClick={() => onSelectLaptopDetail(unit)}
                            className="flex-1 py-2.5 px-3 rounded-xl bg-surface-container-highest text-primary text-xs font-semibold flex items-center justify-center gap-1 hover:bg-primary-fixed active:scale-[0.98] transition-all cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-[16px]">
                              location_on
                            </span>
                            <span>Track Unit</span>
                          </button>
                        </>
                      )}

                      {unit.status === 'maintenance' && (
                        <button
                          type="button"
                          onClick={() => onOpenServiceUpdate(unit)}
                          className="w-full py-2.5 px-3 rounded-xl bg-surface-container-high text-on-surface text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-surface-container-highest active:scale-[0.98] transition-all cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-[16px] text-primary">
                            sync
                          </span>
                          <span>Update Status Servis</span>
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </section>
          )}

          {/* Load More & Counter */}
          <section className="pt-2 flex flex-col items-center gap-2.5">
            <span className="text-xs font-semibold text-on-surface-variant tabular-nums">
              Menampilkan {displayedLaptops.length} dari {totalUnitBadge} Unit Terdaftar
            </span>
            <div className="w-48 h-1.5 bg-surface-container-highest rounded-full overflow-hidden">
              <div
                className="h-full bg-primary rounded-full transition-all"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            {visibleCount < filteredLaptops.length && (
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + 4)}
                className="w-full md:w-auto md:min-w-[260px] mt-1 py-3 px-6 rounded-xl bg-surface-container-low hover:bg-surface-container text-primary text-xs font-semibold flex items-center justify-center gap-2 active:scale-[0.99] transition-all cursor-pointer"
              >
                <span>Muat Unit Selanjutnya</span>
                <span className="material-symbols-outlined text-[18px]">expand_more</span>
              </button>
            )}
          </section>
        </>
      )}

      {/* TAB 2: MAHASISWA / PEMINJAM */}
      {subTab === 'borrowers' && (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filteredBorrowers.map((b) => (
            <div
              key={b.id}
              className="bg-surface-container-lowest rounded-2xl p-4 shadow-sm flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-full bg-primary-fixed text-on-primary-fixed font-display font-bold text-sm flex items-center justify-center flex-shrink-0">
                  {b.name
                    .split(' ')
                    .slice(0, 2)
                    .map((s) => s[0])
                    .join('')
                    .toUpperCase()}
                </div>
                <div className="flex flex-col min-w-0">
                  <h3 className="text-sm font-semibold text-on-surface truncate">
                    {b.name}
                  </h3>
                  <span className="font-mono text-xs text-on-surface-variant tabular-nums">
                    NIM {b.nim} · {b.studyProgram}
                  </span>
                  <span className="text-[11px] text-outline truncate">{b.faculty}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onToggleVerifyBorrower(b)}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 flex-shrink-0 cursor-pointer transition-colors ${
                  b.verified
                    ? 'bg-tertiary-fixed text-on-tertiary-fixed'
                    : 'bg-error-container text-on-error-container'
                }`}
              >
                <span className="material-symbols-outlined text-[14px]">
                  {b.verified ? 'verified' : 'pending'}
                </span>
                <span>{b.verified ? 'Terverifikasi' : 'Verifikasi'}</span>
              </button>
            </div>
          ))}
        </section>
      )}

      {/* TAB 3: KATEGORI / SPEK */}
      {subTab === 'categories' && (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {CATEGORY_SPECS.map((cat) => (
            <div
              key={cat.id}
              className="bg-surface-container-lowest rounded-2xl p-4 shadow-sm flex flex-col gap-2"
            >
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-display text-base font-bold text-on-surface">
                  {cat.name}
                </h3>
                <span className="text-xs font-bold text-primary tabular-nums">
                  {cat.unitCount} Unit
                </span>
              </div>
              <p className="text-xs text-on-surface-variant">{cat.targetUse}</p>
              <div className="p-2.5 rounded-xl bg-surface-container-low text-xs font-mono text-on-surface">
                {cat.minSpecs}
              </div>
              <div className="text-[11px] font-semibold text-secondary tabular-nums">
                Batas Pinjam Standar: Maksimal {cat.maxLoanDays} Hari Kerja
              </div>
            </div>
          ))}
        </section>
      )}

      {/* TAB 4: TARIF & ATURAN */}
      {subTab === 'rules' && (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {TARIFF_RULES.map((rule) => (
            <div
              key={rule.id}
              className="bg-surface-container-lowest rounded-2xl p-4 shadow-sm flex flex-col gap-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-bold text-primary">
                  {rule.code}
                </span>
                <span className="text-xs font-bold text-tertiary">{rule.rateLabel}</span>
              </div>
              <h3 className="font-display text-sm font-bold text-on-surface">
                {rule.title}
              </h3>
              <p className="text-xs text-on-surface-variant leading-relaxed">
                {rule.description}
              </p>
            </div>
          ))}
        </section>
      )}
    </div>
  );
};
