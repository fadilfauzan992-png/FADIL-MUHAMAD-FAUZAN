import React, { useState } from 'react';
import type { Borrower, IncidentReport, LaptopAsset } from '../types';

export type ActiveModalType =
  | null
  | { type: 'new-rental'; presetLaptopId?: string }
  | { type: 'scan-unit' }
  | { type: 'verify-student' }
  | { type: 'service-form'; presetLaptopId?: string }
  | { type: 'new-asset' }
  | { type: 'laptop-detail'; laptop: LaptopAsset }
  | { type: 'create-ba' };

interface ModalsProps {
  modal: ActiveModalType;
  laptops: LaptopAsset[];
  borrowers: Borrower[];
  onClose: () => void;
  onCreateRental: (payload: {
    laptopId: string;
    borrowerName: string;
    borrowerNim: string;
    borrowerFaculty: string;
    durationDays: number;
    conditionNote: string;
  }) => void;
  onReturnLaptop: (payload: {
    laptopId: string;
    conditionLabel: string;
    batteryHealth: number;
    lateFine: number;
  }) => void;
  onSaveService: (payload: {
    laptopId: string;
    mode: 'send_service' | 'mark_ready';
    note: string;
  }) => void;
  onCreateAsset: (payload: {
    assetCode: string;
    model: string;
    series: string;
    location: string;
    category: string;
    specs: string[];
    batteryHealth: number;
  }) => void;
  onVerifyBorrower: (payload: {
    name: string;
    nim: string;
    faculty: string;
    studyProgram: string;
  }) => void;
  onCreateIncident: (payload: {
    assetCode: string;
    laptopModel: string;
    borrowerName: string;
    incidentType: IncidentReport['incidentType'];
    description: string;
    estimatedCost: number;
  }) => void;
  onSelectScanResult: (laptop: LaptopAsset) => void;
}

const ModalWrapper: React.FC<{
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
}> = ({ title, subtitle, onClose, children }) => (
  <div
    className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
    onClick={onClose}
  >
    <div
      className="w-full sm:max-w-lg bg-surface-container-lowest rounded-t-3xl sm:rounded-2xl shadow-2xl p-5 sm:p-6 max-h-[88vh] overflow-y-auto flex flex-col gap-4"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="sm:hidden w-10 h-1.5 bg-outline-variant rounded-full mx-auto -mt-1 mb-1" />
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-lg font-bold text-on-surface">{title}</h3>
          {subtitle && (
            <p className="text-xs text-on-surface-variant mt-0.5">{subtitle}</p>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup dialog"
          className="w-9 h-9 rounded-full bg-surface-container flex items-center justify-center text-on-surface-variant hover:text-primary cursor-pointer"
        >
          <span className="material-symbols-outlined text-[20px]">close</span>
        </button>
      </div>
      {children}
    </div>
  </div>
);

export const Modals: React.FC<ModalsProps> = ({
  modal,
  laptops,
  borrowers,
  onClose,
  onCreateRental,
  onReturnLaptop,
  onSaveService,
  onCreateAsset,
  onVerifyBorrower,
  onCreateIncident,
  onSelectScanResult,
}) => {
  const availableLaptops = laptops.filter((l) => l.status === 'tersedia');
  const [rentalLaptopId, setRentalLaptopId] = useState(
    (modal?.type === 'new-rental' && modal.presetLaptopId) ||
      availableLaptops[0]?.id ||
      '',
  );
  const [selectedBorrowerId, setSelectedBorrowerId] = useState(borrowers[0]?.id || '');
  const [customBorrowerName, setCustomBorrowerName] = useState('');
  const [customBorrowerNim, setCustomBorrowerNim] = useState('');
  const [customFaculty, setCustomFaculty] = useState('Fakultas Ilmu Komputer');
  const [durationDays, setDurationDays] = useState(2);
  const [rentalCondition, setRentalCondition] = useState(
    'Mulus, Charger + Tas, Bat 100%',
  );

  // Scan state
  const [scanInput, setScanInput] = useState('');

  // Verify student state
  const [stuName, setStuName] = useState('');
  const [stuNim, setStuNim] = useState('');
  const [stuFaculty, setStuFaculty] = useState('Fakultas Ilmu Komputer');
  const [stuProgram, setStuProgram] = useState('');

  // Service state
  const [serviceLaptopId, setServiceLaptopId] = useState(
    (modal?.type === 'service-form' && modal.presetLaptopId) || laptops[0]?.id || '',
  );
  const [serviceMode, setServiceMode] = useState<'send_service' | 'mark_ready'>(
    modal?.type === 'service-form' &&
      laptops.find((l) => l.id === modal.presetLaptopId)?.status === 'maintenance'
      ? 'mark_ready'
      : 'send_service',
  );
  const [serviceNote, setServiceNote] = useState(
    'Pembersihan kipas, penggantian thermal paste, & QC port.',
  );

  // New Asset state
  const [newCode, setNewCode] = useState(`#LAP-${121 + laptops.length}`);
  const [newModel, setNewModel] = useState('');
  const [newSeries, setNewSeries] = useState('Unit Layanan Lab TIK');
  const [newLocation, setNewLocation] = useState('Gedung TIK Lantai 2');
  const [newCategory, setNewCategory] = useState('Produktivitas & Skripsi');
  const [newSpecs, setNewSpecs] = useState('Core i5-1335U, 16GB RAM, SSD 512GB, Win 11 Edu');
  const [newBattery, setNewBattery] = useState(100);

  // Return state
  const [returnCond, setReturnCond] = useState('Normal, QC Fisik OK');
  const [returnBat, setReturnBat] = useState(95);
  const [returnFine, setReturnFine] = useState(0);

  // BA state
  const [baAssetCode, setBaAssetCode] = useState(laptops[0]?.assetCode || '#LAP-034');
  const [baBorrower, setBaBorrower] = useState('Dimas Pratama');
  const [baType, setBaType] = useState<IncidentReport['incidentType']>('kerusakan');
  const [baDesc, setBaDesc] = useState('');
  const [baCost, setBaCost] = useState(250000);

  if (!modal) return null;

  if (modal.type === 'new-rental') {
    const chosenLaptopId = modal.presetLaptopId || rentalLaptopId || availableLaptops[0]?.id;
    const chosenBorrower = borrowers.find((b) => b.id === selectedBorrowerId);

    return (
      <ModalWrapper
        title="Checkout Sewa Laptop Baru"
        subtitle="Catat serah-terima unit kepada mahasiswa aktif terverifikasi."
        onClose={onClose}
      >
        {availableLaptops.length === 0 ? (
          <div className="p-4 rounded-xl bg-error-container/50 text-on-error-container text-xs font-semibold">
            Saat ini belum ada unit berstatus Tersedia. Proses pengembalian atau selesaikan servis terlebih dahulu.
          </div>
        ) : (
          <form
            className="flex flex-col gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              const bName = customBorrowerName.trim() || chosenBorrower?.name || 'Mahasiswa Kampus';
              const bNim = customBorrowerNim.trim() || chosenBorrower?.nim || '2108561001';
              const bFac = customBorrowerName.trim()
                ? customFaculty
                : chosenBorrower?.faculty || customFaculty;
              onCreateRental({
                laptopId: chosenLaptopId,
                borrowerName: bName,
                borrowerNim: bNim,
                borrowerFaculty: bFac,
                durationDays,
                conditionNote: rentalCondition,
              });
            }}
          >
            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-on-surface-variant">
                Unit Laptop Tersedia
              </label>
              <select
                value={chosenLaptopId}
                onChange={(e) => setRentalLaptopId(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-surface-container-low text-sm text-on-surface border border-outline-variant/40"
              >
                {availableLaptops.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.assetCode} — {l.model} ({l.location})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-on-surface-variant">
                Pilih Mahasiswa Terdaftar
              </label>
              <select
                value={selectedBorrowerId}
                onChange={(e) => setSelectedBorrowerId(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-surface-container-low text-sm text-on-surface border border-outline-variant/40"
              >
                {borrowers.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} (NIM {b.nim})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-on-surface-variant">
                  Nama Peminjam (Opsional)
                </label>
                <input
                  type="text"
                  value={customBorrowerName}
                  onChange={(e) => setCustomBorrowerName(e.target.value)}
                  placeholder="Isi jika peminjam baru"
                  className="h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/40"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-on-surface-variant">
                  NIM (Opsional)
                </label>
                <input
                  type="text"
                  value={customBorrowerNim}
                  onChange={(e) => setCustomBorrowerNim(e.target.value)}
                  placeholder="Contoh: 2108561099"
                  className="h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/40"
                />
              </div>
            </div>

            {customBorrowerName.trim() && (
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-on-surface-variant">
                  Fakultas
                </label>
                <select
                  value={customFaculty}
                  onChange={(e) => setCustomFaculty(e.target.value)}
                  className="h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/40"
                >
                  <option>Fakultas Ilmu Komputer</option>
                  <option>Fakultas Teknik</option>
                  <option>Fakultas Ekonomi & Bisnis</option>
                  <option>Fakultas Hukum</option>
                  <option>Fakultas Kedokteran</option>
                </select>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-on-surface-variant">
                  Durasi Pinjam
                </label>
                <select
                  value={durationDays}
                  onChange={(e) => setDurationDays(Number(e.target.value))}
                  className="h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/40"
                >
                  <option value={1}>1 Hari (Hari Ini 17:00 WIB)</option>
                  <option value={2}>2 Hari</option>
                  <option value={3}>3 Hari (Maksimal)</option>
                </select>
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-on-surface-variant">
                  Kelengkapan QC
                </label>
                <input
                  type="text"
                  value={rentalCondition}
                  onChange={(e) => setRentalCondition(e.target.value)}
                  required
                  className="h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/40"
                />
              </div>
            </div>

            <button
              type="submit"
              className="mt-2 w-full py-3 rounded-xl bg-primary text-on-primary text-xs font-bold hover:bg-primary-container transition-colors cursor-pointer"
            >
              Simpan & Serahkan Unit
            </button>
          </form>
        )}
      </ModalWrapper>
    );
  }

  if (modal.type === 'scan-unit') {
    const matched = laptops.filter(
      (l) =>
        !scanInput.trim() ||
        l.assetCode.toLowerCase().includes(scanInput.trim().toLowerCase()) ||
        l.model.toLowerCase().includes(scanInput.trim().toLowerCase()),
    );

    return (
      <ModalWrapper
        title="Scan Barcode / QR Unit"
        subtitle="Masukkan kode aset atau pilih tag RFID yang terdeteksi scanner."
        onClose={onClose}
      >
        <div className="flex flex-col gap-3">
          <div className="relative">
            <span className="material-symbols-outlined absolute left-3 top-3 text-primary text-[20px]">
              qr_code_scanner
            </span>
            <input
              type="text"
              value={scanInput}
              onChange={(e) => setScanInput(e.target.value)}
              placeholder="Ketik kode seperti #LAP-015 atau #LAP-042..."
              autoFocus
              className="w-full h-11 pl-10 pr-4 rounded-xl bg-surface-container-low text-sm font-mono border border-outline-variant/40 focus:outline-none focus:border-primary"
            />
          </div>

          <div className="flex flex-col gap-2 max-h-60 overflow-y-auto">
            {matched.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectScanResult(item)}
                className="flex items-center justify-between p-3 rounded-xl bg-surface-container-low hover:bg-surface-container text-left transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <span className="font-mono text-xs font-bold text-primary">
                    {item.assetCode}
                  </span>
                  <p className="text-xs font-semibold text-on-surface truncate">
                    {item.model}
                  </p>
                </div>
                <span className="text-[11px] font-bold text-on-surface-variant capitalize">
                  {item.status}
                </span>
              </button>
            ))}
          </div>
        </div>
      </ModalWrapper>
    );
  }

  if (modal.type === 'verify-student') {
    return (
      <ModalWrapper
        title="Verifikasi KTM Mahasiswa"
        subtitle="Validasi status mahasiswa aktif untuk hak pinjam Lab TIK."
        onClose={onClose}
      >
        <form
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            onVerifyBorrower({
              name: stuName.trim(),
              nim: stuNim.trim(),
              faculty: stuFaculty,
              studyProgram: stuProgram.trim() || 'Teknik Informatika',
            });
          }}
        >
          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-on-surface-variant">
              Nama Lengkap Mahasiswa
            </label>
            <input
              type="text"
              required
              value={stuName}
              onChange={(e) => setStuName(e.target.value)}
              placeholder="Contoh: Arif Rahman Hakim"
              className="h-11 px-3 rounded-xl bg-surface-container-low text-sm border border-outline-variant/40"
            />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-on-surface-variant">
                NIM
              </label>
              <input
                type="text"
                required
                value={stuNim}
                onChange={(e) => setStuNim(e.target.value)}
                placeholder="2108561077"
                className="h-11 px-3 rounded-xl bg-surface-container-low text-sm font-mono border border-outline-variant/40"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-on-surface-variant">
                Program Studi
              </label>
              <input
                type="text"
                value={stuProgram}
                onChange={(e) => setStuProgram(e.target.value)}
                placeholder="Sistem Informasi"
                className="h-11 px-3 rounded-xl bg-surface-container-low text-sm border border-outline-variant/40"
              />
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-on-surface-variant">
              Fakultas
            </label>
            <select
              value={stuFaculty}
              onChange={(e) => setStuFaculty(e.target.value)}
              className="h-11 px-3 rounded-xl bg-surface-container-low text-sm border border-outline-variant/40"
            >
              <option>Fakultas Ilmu Komputer</option>
              <option>Fakultas Teknik</option>
              <option>Fakultas Ekonomi & Bisnis</option>
              <option>Fakultas Hukum</option>
              <option>Fakultas Kedokteran</option>
            </select>
          </div>
          <button
            type="submit"
            className="mt-2 w-full py-3 rounded-xl bg-primary text-on-primary text-xs font-bold hover:bg-primary-container transition-colors cursor-pointer"
          >
            Verifikasi & Simpan Data Mahasiswa
          </button>
        </form>
      </ModalWrapper>
    );
  }

  if (modal.type === 'service-form') {
    const targetId = modal.presetLaptopId || serviceLaptopId;
    return (
      <ModalWrapper
        title="Input & Update Status Servis"
        subtitle="Kelola jadwal perawatan berkala atau selesaikan perbaikan unit."
        onClose={onClose}
      >
        <form
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            onSaveService({
              laptopId: targetId,
              mode: serviceMode,
              note: serviceNote.trim(),
            });
          }}
        >
          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-on-surface-variant">
              Pilih Unit Laptop
            </label>
            <select
              value={targetId}
              onChange={(e) => setServiceLaptopId(e.target.value)}
              className="h-11 px-3 rounded-xl bg-surface-container-low text-sm border border-outline-variant/40"
            >
              {laptops.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.assetCode} — {l.model} ({l.status})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setServiceMode('send_service')}
              className={`py-2.5 px-3 rounded-xl text-xs font-semibold border cursor-pointer ${
                serviceMode === 'send_service'
                  ? 'bg-error-container text-on-error-container border-error'
                  : 'bg-surface-container-low text-on-surface border-transparent'
              }`}
            >
              Masuk Maintenance
            </button>
            <button
              type="button"
              onClick={() => setServiceMode('mark_ready')}
              className={`py-2.5 px-3 rounded-xl text-xs font-semibold border cursor-pointer ${
                serviceMode === 'mark_ready'
                  ? 'bg-tertiary-fixed text-on-tertiary-fixed border-tertiary'
                  : 'bg-surface-container-low text-on-surface border-transparent'
              }`}
            >
              Selesai (Siap Edar)
            </button>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-on-surface-variant">
              Catatan Teknisi
            </label>
            <textarea
              rows={3}
              required
              value={serviceNote}
              onChange={(e) => setServiceNote(e.target.value)}
              className="p-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/40"
            />
          </div>

          <button
            type="submit"
            className="mt-1 w-full py-3 rounded-xl bg-primary text-on-primary text-xs font-bold hover:bg-primary-container transition-colors cursor-pointer"
          >
            Simpan Status Servis
          </button>
        </form>
      </ModalWrapper>
    );
  }

  if (modal.type === 'new-asset') {
    return (
      <ModalWrapper
        title="Tambah Aset Laptop Baru"
        subtitle="Registrasikan perangkat keras baru ke Master Data Inventaris Kampus."
        onClose={onClose}
      >
        <form
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            onCreateAsset({
              assetCode: newCode.trim().startsWith('#LAP-')
                ? newCode.trim()
                : `#LAP-${newCode.trim().replace(/[^0-9]/g, '') || '129'}`,
              model: newModel.trim(),
              series: newSeries.trim(),
              location: newLocation.trim(),
              category: newCategory,
              specs: newSpecs
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean)
                .slice(0, 6),
              batteryHealth: newBattery,
            });
          }}
        >
          <div className="grid grid-cols-2 gap-2.5">
            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-on-surface-variant">
                Kode Aset
              </label>
              <input
                type="text"
                required
                value={newCode}
                onChange={(e) => setNewCode(e.target.value)}
                placeholder="#LAP-125"
                className="h-10 px-3 rounded-xl bg-surface-container-low text-xs font-mono border border-outline-variant/40"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-on-surface-variant">
                Kategori
              </label>
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                className="h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/40"
              >
                <option>Produktivitas & Skripsi</option>
                <option>Komputasi Berat & Render</option>
                <option>Desain & Multimedia</option>
                <option>Mobilitas Ringan</option>
              </select>
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-on-surface-variant">
              Model Perangkat
            </label>
            <input
              type="text"
              required
              value={newModel}
              onChange={(e) => setNewModel(e.target.value)}
              placeholder="Contoh: Lenovo ThinkPad T14 Gen 4"
              className="h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/40"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-on-surface-variant">
                Seri / Label Rak
              </label>
              <input
                type="text"
                required
                value={newSeries}
                onChange={(e) => setNewSeries(e.target.value)}
                className="h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/40"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-on-surface-variant">
                Lokasi Lab
              </label>
              <input
                type="text"
                required
                value={newLocation}
                onChange={(e) => setNewLocation(e.target.value)}
                className="h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/40"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="col-span-2 flex flex-col gap-1">
              <label className="text-xs font-semibold text-on-surface-variant">
                Spesifikasi (pisah koma)
              </label>
              <input
                type="text"
                required
                value={newSpecs}
                onChange={(e) => setNewSpecs(e.target.value)}
                className="h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/40"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-on-surface-variant">
                Baterai (%)
              </label>
              <input
                type="number"
                min={10}
                max={100}
                value={newBattery}
                onChange={(e) => setNewBattery(Number(e.target.value))}
                className="h-10 px-3 rounded-xl bg-surface-container-low text-xs tabular-nums border border-outline-variant/40"
              />
            </div>
          </div>

          <button
            type="submit"
            className="mt-1 w-full py-3 rounded-xl bg-primary text-on-primary text-xs font-bold hover:bg-primary-container transition-colors cursor-pointer"
          >
            Simpan Unit ke Inventaris
          </button>
        </form>
      </ModalWrapper>
    );
  }

  if (modal.type === 'laptop-detail') {
    const unit = laptops.find((l) => l.id === modal.laptop.id) || modal.laptop;
    return (
      <ModalWrapper
        title={`${unit.assetCode} — ${unit.model}`}
        subtitle={`${unit.category} · ${unit.location}`}
        onClose={onClose}
      >
        <div className="flex flex-col gap-3 text-xs">
          <div className="p-3 rounded-xl bg-surface-container-low flex flex-col gap-1.5">
            <div className="flex justify-between">
              <span className="text-on-surface-variant">Status Unit</span>
              <span className="font-bold text-primary uppercase">{unit.status}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-on-surface-variant">Kesehatan Baterai</span>
              <span className="font-bold text-tertiary tabular-nums">
                {unit.batteryHealth}%
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-on-surface-variant">Spesifikasi</span>
              <span className="font-semibold text-on-surface text-right">
                {unit.specs.join(' · ')}
              </span>
            </div>
          </div>

          {unit.status === 'dipinjam' && (
            <form
              className="flex flex-col gap-3 p-3.5 rounded-xl bg-surface-container border border-outline-variant/30"
              onSubmit={(e) => {
                e.preventDefault();
                onReturnLaptop({
                  laptopId: unit.id,
                  conditionLabel: returnCond,
                  batteryHealth: returnBat,
                  lateFine: returnFine,
                });
              }}
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-on-surface">
                  Peminjam: {unit.borrowerName}
                </span>
                <span className="text-on-surface-variant tabular-nums">
                  {unit.dueDateText}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="flex flex-col gap-1">
                  <label className="text-[11px] font-semibold text-on-surface-variant">
                    Hasil QC Pengembalian
                  </label>
                  <input
                    type="text"
                    value={returnCond}
                    onChange={(e) => setReturnCond(e.target.value)}
                    className="h-9 px-2.5 rounded-lg bg-surface-container-lowest text-xs"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[11px] font-semibold text-on-surface-variant">
                    Denda Telat (Rp)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={5000}
                    value={returnFine}
                    onChange={(e) => setReturnFine(Number(e.target.value))}
                    className="h-9 px-2.5 rounded-lg bg-surface-container-lowest text-xs tabular-nums"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[11px] font-semibold text-on-surface-variant">
                  Baterai Saat Kembali ({returnBat}%)
                </label>
                <input
                  type="range"
                  min={20}
                  max={100}
                  value={returnBat}
                  onChange={(e) => setReturnBat(Number(e.target.value))}
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-tertiary text-on-tertiary font-bold text-xs cursor-pointer"
              >
                Proses Check-in Pengembalian
              </button>
            </form>
          )}
        </div>
      </ModalWrapper>
    );
  }

  if (modal.type === 'create-ba') {
    const pickedLaptop = laptops.find((l) => l.assetCode === baAssetCode) || laptops[0];
    return (
      <ModalWrapper
        title="Buat Berita Acara (BA) BMN"
        subtitle="Catat kerusakan perangkat keras atau kehilangan aksesoris resmi."
        onClose={onClose}
      >
        <form
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            onCreateIncident({
              assetCode: baAssetCode,
              laptopModel: pickedLaptop?.model || 'Unit Laptop Kampus',
              borrowerName: baBorrower.trim(),
              incidentType: baType,
              description: baDesc.trim(),
              estimatedCost: baCost,
            });
          }}
        >
          <div className="grid grid-cols-2 gap-2.5">
            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-on-surface-variant">
                Kode Aset
              </label>
              <select
                value={baAssetCode}
                onChange={(e) => setBaAssetCode(e.target.value)}
                className="h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/40"
              >
                {laptops.map((l) => (
                  <option key={l.id} value={l.assetCode}>
                    {l.assetCode} — {l.model}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-on-surface-variant">
                Jenis Kejadian
              </label>
              <select
                value={baType}
                onChange={(e) =>
                  setBaType(e.target.value as IncidentReport['incidentType'])
                }
                className="h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/40"
              >
                <option value="kerusakan">Kerusakan Fisik</option>
                <option value="hilang">Kehilangan Unit / Aksesoris</option>
                <option value="klaim_garansi">Klaim Garansi Vendor</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-on-surface-variant">
                Penanggung Jawab / Peminjam
              </label>
              <input
                type="text"
                required
                value={baBorrower}
                onChange={(e) => setBaBorrower(e.target.value)}
                className="h-10 px-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/40"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-on-surface-variant">
                Estimasi Biaya (Rp)
              </label>
              <input
                type="number"
                min={0}
                step={25000}
                value={baCost}
                onChange={(e) => setBaCost(Number(e.target.value))}
                className="h-10 px-3 rounded-xl bg-surface-container-low text-xs tabular-nums border border-outline-variant/40"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-on-surface-variant">
              Kronologi & Detail Kerusakan
            </label>
            <textarea
              rows={3}
              required
              value={baDesc}
              onChange={(e) => setBaDesc(e.target.value)}
              placeholder="Jelaskan kondisi komponen atau aksesoris yang terdampak..."
              className="p-3 rounded-xl bg-surface-container-low text-xs border border-outline-variant/40"
            />
          </div>

          <button
            type="submit"
            className="mt-1 w-full py-3 rounded-xl bg-primary text-on-primary text-xs font-bold hover:bg-primary-container transition-colors cursor-pointer"
          >
            Terbitkan Berita Acara Resmi
          </button>
        </form>
      </ModalWrapper>
    );
  }

  return null;
};
