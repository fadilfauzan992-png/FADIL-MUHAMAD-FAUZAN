import React, { useState } from 'react';
import type { DueAlertItem, TabId, ToastState } from '../types';
import { STITCH_ASSETS } from '../data/initialData';
import type { User } from '../firebase';
import { SafeImage } from './SafeImage';

interface AppShellProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  onOpenNewRental: () => void;
  user: User | null;
  authReady: boolean;
  isSyncing: boolean;
  hasCloudSeed: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  onSyncCloud: () => void;
  dueAlerts: DueAlertItem[];
  toast: ToastState;
  children: React.ReactNode;
}

const NAV_ITEMS: { id: TabId; label: string; icon: string }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
  { id: 'master-data', label: 'Master Data', icon: 'folder_data' },
  { id: 'raw-data', label: 'Raw Data', icon: 'receipt_long' },
  { id: 'laporan', label: 'Laporan', icon: 'analytics' },
];

export const AppShell: React.FC<AppShellProps> = ({
  activeTab,
  onSelectTab,
  onOpenNewRental,
  user,
  authReady,
  isSyncing,
  hasCloudSeed,
  onSignIn,
  onSignOut,
  onSyncCloud,
  dueAlerts,
  toast,
  children,
}) => {
  const [notifOpen, setNotifOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);

  const criticalAlerts = dueAlerts.filter((a) => !a.reminded);

  return (
    <div className="min-h-screen bg-surface text-on-surface flex flex-col">
      {/* Mobile Header (matches Stitch mobile_tab header) */}
      <header className="md:hidden fixed top-0 inset-x-0 z-50 pt-safe bg-surface/90 backdrop-blur-xl shadow-[0_1px_8px_rgba(0,0,0,0.04)]">
        <div className="h-14 px-4 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onSelectTab('dashboard')}
            className="flex items-center gap-2 min-w-0 text-left"
          >
            <SafeImage
              src={STITCH_ASSETS.logoUrl}
              alt="Logo EduRent Laptop Kampus"
              className="h-8 w-8 rounded-lg object-contain flex-shrink-0"
              fallbackIcon="laptop_mac"
            />
            <div className="flex flex-col min-w-0">
              <span className="font-display text-base font-bold text-primary leading-tight truncate">
                EduRent Laptop
              </span>
              <span className="text-[10px] font-bold tracking-wider text-on-surface-variant truncate">
                Unit Layanan TIK Kampus
              </span>
            </div>
          </button>

          <div className="flex items-center gap-1 flex-shrink-0">
            <button
              type="button"
              aria-label="Notifikasi Kampus"
              onClick={() => {
                setNotifOpen((prev) => !prev);
                setAccountOpen(false);
              }}
              className="relative w-11 h-11 flex items-center justify-center rounded-full text-on-surface-variant hover:text-primary transition-colors"
            >
              <span className="material-symbols-outlined text-[22px]">notifications</span>
              {criticalAlerts.length > 0 && (
                <span className="absolute top-2.5 right-2.5 w-2 h-2 rounded-full bg-error ring-2 ring-surface" />
              )}
            </button>

            <button
              type="button"
              aria-label="Akun Petugas TIK"
              onClick={() => {
                setAccountOpen((prev) => !prev);
                setNotifOpen(false);
              }}
              className="flex items-center justify-center w-11 h-11 rounded-full"
            >
              <SafeImage
                src={user?.photoURL || STITCH_ASSETS.avatarUrl}
                alt="Profil Petugas Lab TIK"
                className="w-8 h-8 rounded-full object-cover shadow-[0_1px_4px_rgba(0,0,0,0.1)]"
                fallbackIcon="person"
              />
            </button>
          </div>
        </div>
      </header>

      {/* Desktop 3-Zone Top Bar */}
      <header className="hidden md:block sticky top-0 z-50 bg-surface/90 backdrop-blur-xl border-b border-outline-variant/40">
        <div className="max-w-6xl mx-auto h-16 px-6 flex items-center justify-between gap-8">
          <a
            href="#dashboard"
            onClick={(e) => {
              e.preventDefault();
              onSelectTab('dashboard');
            }}
            className="font-display text-lg font-extrabold tracking-tight text-primary whitespace-nowrap shrink-0"
          >
            EduRent Laptop
          </a>

          <nav className="flex items-center gap-6" aria-label="Navigasi Utama">
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`py-1.5 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                    active
                      ? 'text-primary border-primary'
                      : 'text-on-surface-variant border-transparent hover:text-primary'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={onOpenNewRental}
            className="px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container transition-colors whitespace-nowrap shrink-0 shadow-sm cursor-pointer"
          >
            + Sewa Baru
          </button>
        </div>
      </header>

      {/* Desktop Workspace Utility Strip (Cloud Auth & Notifications outside Top Bar) */}
      <div className="hidden md:block bg-surface-container-low/70 border-b border-outline-variant/30">
        <div className="max-w-6xl mx-auto px-6 py-2 flex items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-2 text-on-surface-variant">
            <span className="font-semibold text-on-surface">Unit Layanan TIK Kampus</span>
            <span aria-hidden="true">·</span>
            <span>Lab Gedung B</span>
            <span aria-hidden="true">·</span>
            <span>
              {user
                ? `Terhubung: ${user.displayName || user.email}`
                : 'Mode Lokal (Masuk Google untuk simpan ke Firestore)'}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setNotifOpen((prev) => !prev);
                setAccountOpen(false);
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-container-lowest text-on-surface-variant hover:text-primary border border-outline-variant/40 transition-colors font-semibold whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-[16px]">notifications</span>
              <span>Peringatan ({criticalAlerts.length})</span>
            </button>

            {authReady && (
              user ? (
                <button
                  type="button"
                  onClick={() => {
                    setAccountOpen((prev) => !prev);
                    setNotifOpen(false);
                  }}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-surface-container-lowest text-on-surface border border-outline-variant/40 hover:bg-surface-container transition-colors font-semibold whitespace-nowrap"
                >
                  <SafeImage
                    src={user.photoURL || STITCH_ASSETS.avatarUrl}
                    alt={user.displayName || 'Petugas'}
                    className="w-5 h-5 rounded-full object-cover"
                    fallbackIcon="person"
                  />
                  <span className="max-w-[140px] truncate">
                    {user.displayName || 'Petugas TIK'}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onSignIn}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-container-high text-primary hover:bg-primary hover:text-on-primary transition-colors font-semibold whitespace-nowrap"
                >
                  <span className="material-symbols-outlined text-[16px]">login</span>
                  <span>Masuk Staff Google</span>
                </button>
              )
            )}
          </div>
        </div>
      </div>

      {/* Popover: Notifications */}
      {notifOpen && (
        <div className="fixed top-16 md:top-28 right-4 md:right-8 z-50 w-80 max-w-[calc(100vw-2rem)] bg-surface-container-lowest rounded-2xl shadow-xl border border-outline-variant/40 p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-on-surface">
              Notifikasi Lab TIK
            </h3>
            <button
              type="button"
              onClick={() => setNotifOpen(false)}
              className="text-on-surface-variant hover:text-primary p-1"
              aria-label="Tutup notifikasi"
            >
              <span className="material-symbols-outlined text-[18px]">close</span>
            </button>
          </div>
          {dueAlerts.length === 0 ? (
            <p className="text-xs text-on-surface-variant py-2">
              Tidak ada peringatan jatuh tempo aktif.
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {dueAlerts.map((item) => (
                <div
                  key={item.id}
                  className="p-2.5 rounded-xl bg-surface-container-low flex items-start justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-on-surface truncate">
                      {item.studentName} · {item.assetCode}
                    </p>
                    <p className="text-on-surface-variant mt-0.5">
                      Batas: {item.dueTime}
                    </p>
                  </div>
                  <span
                    className={`font-semibold shrink-0 ${
                      item.urgency === 'critical' ? 'text-error' : 'text-secondary'
                    }`}
                  >
                    {item.reminded ? 'Terkirim' : item.urgency === 'critical' ? 'Kritis' : 'Aman'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Popover: Account & Cloud Sync */}
      {accountOpen && (
        <div className="fixed top-16 md:top-28 right-4 md:right-8 z-50 w-80 max-w-[calc(100vw-2rem)] bg-surface-container-lowest rounded-2xl shadow-xl border border-outline-variant/40 p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-on-surface">
              Akun & Sinkronisasi Cloud
            </h3>
            <button
              type="button"
              onClick={() => setAccountOpen(false)}
              className="text-on-surface-variant hover:text-primary p-1"
              aria-label="Tutup panel akun"
            >
              <span className="material-symbols-outlined text-[18px]">close</span>
            </button>
          </div>

          {user ? (
            <>
              <div className="flex items-center gap-3 p-2.5 rounded-xl bg-surface-container-low">
                <SafeImage
                  src={user.photoURL || STITCH_ASSETS.avatarUrl}
                  alt={user.displayName || 'Petugas'}
                  className="w-10 h-10 rounded-full object-cover flex-shrink-0"
                  fallbackIcon="person"
                />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-on-surface truncate">
                    {user.displayName || 'Petugas Lab TIK'}
                  </p>
                  <p className="text-xs text-on-surface-variant truncate">{user.email}</p>
                </div>
              </div>
              <button
                type="button"
                disabled={isSyncing}
                onClick={() => {
                  onSyncCloud();
                  setAccountOpen(false);
                }}
                className="w-full py-2.5 px-4 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
              >
                <span className="material-symbols-outlined text-[16px]">cloud_sync</span>
                <span>
                  {hasCloudSeed
                    ? 'Sinkron Ulang Data Firestore'
                    : 'Simpan Data Kampus ke Cloud'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onSignOut();
                  setAccountOpen(false);
                }}
                className="w-full py-2 px-4 rounded-xl bg-surface-container text-on-surface text-xs font-semibold hover:bg-surface-container-high transition-colors"
              >
                Keluar Akun
              </button>
            </>
          ) : (
            <>
              <p className="text-xs text-on-surface-variant leading-relaxed">
                Masuk dengan akun Google kampus untuk menyimpan inventaris, transaksi peminjaman, dan Berita Acara ke Firestore.
              </p>
              <button
                type="button"
                onClick={() => {
                  onSignIn();
                  setAccountOpen(false);
                }}
                className="w-full py-2.5 px-4 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container transition-colors flex items-center justify-center gap-2"
              >
                <span className="material-symbols-outlined text-[18px]">login</span>
                <span>Masuk dengan Google</span>
              </button>
            </>
          )}
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 w-full pt-14 md:pt-0 pb-20 md:pb-10">
        <div className="max-w-6xl mx-auto px-4 md:px-6 pt-3 md:pt-6">
          {children}
        </div>
      </main>

      {/* Interactive Toast */}
      <div
        role="status"
        aria-live="polite"
        className={`fixed bottom-20 md:bottom-6 left-4 right-4 md:left-auto md:right-6 md:w-96 p-3.5 rounded-xl bg-inverse-surface text-inverse-on-surface shadow-xl flex items-center gap-3 transition-all duration-200 z-50 ${
          toast.visible
            ? 'translate-y-0 opacity-100'
            : 'translate-y-6 opacity-0 pointer-events-none'
        }`}
      >
        <span className="material-symbols-outlined text-tertiary-fixed text-[22px] flex-shrink-0">
          {toast.tone === 'warning' ? 'warning' : 'check_circle'}
        </span>
        <div className="flex flex-col min-w-0">
          <span className="text-xs font-bold text-white truncate">{toast.title}</span>
          <span className="text-xs text-surface-dim truncate">{toast.message}</span>
        </div>
      </div>

      {/* Mobile Fixed Bottom Navigation Bar (4 Tabs matching Stitch) */}
      <nav
        aria-label="Navigasi Bawah"
        className="md:hidden fixed bottom-0 inset-x-0 z-50 pb-safe bg-surface/95 backdrop-blur-xl shadow-[0_-2px_12px_rgba(0,0,0,0.05)] border-t border-outline-variant/30"
      >
        <div className="grid grid-cols-4 items-center h-14 px-1">
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => onSelectTab(item.id)}
                className={`flex flex-col items-center justify-center min-h-[44px] gap-0.5 transition-colors ${
                  active
                    ? 'text-primary font-semibold'
                    : 'text-on-surface-variant hover:text-primary'
                }`}
              >
                <span
                  className="material-symbols-outlined text-[22px]"
                  style={{
                    fontVariationSettings: active ? "'FILL' 1" : "'FILL' 0",
                  }}
                >
                  {item.icon}
                </span>
                <span className="text-[10px] font-bold leading-none whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
