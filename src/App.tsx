import { useCallback, useEffect, useRef, useState } from 'react';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  handleFirestoreError,
  onAuthStateChanged,
  OperationType,
  signInWithGoogle,
  signOutStaff,
  testConnection,
  type User,
} from './firebase';
import {
  INITIAL_BORROWERS,
  INITIAL_DUE_ALERTS,
  INITIAL_INCIDENTS,
  INITIAL_LAPTOPS,
  INITIAL_TRANSACTIONS,
} from './data/initialData';
import type {
  Borrower,
  DueAlertItem,
  IncidentReport,
  LaptopAsset,
  TabId,
  ToastState,
  TransactionLog,
} from './types';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AppShell } from './components/AppShell';
import { DashboardView } from './components/DashboardView';
import { MasterDataView } from './components/MasterDataView';
import { RawDataView } from './components/RawDataView';
import { LaporanView } from './components/LaporanView';
import { Modals, type ActiveModalType } from './components/Modals';

function EduRentApp() {
  const [activeTab, setActiveTab] = useState<TabId>('dashboard');
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [hasCloudSeed, setHasCloudSeed] = useState(false);

  const [laptops, setLaptops] = useState<LaptopAsset[]>(INITIAL_LAPTOPS);
  const [borrowers, setBorrowers] = useState<Borrower[]>(INITIAL_BORROWERS);
  const [transactions, setTransactions] = useState<TransactionLog[]>(INITIAL_TRANSACTIONS);
  const [incidents, setIncidents] = useState<IncidentReport[]>(INITIAL_INCIDENTS);
  const [dueAlerts, setDueAlerts] = useState<DueAlertItem[]>(INITIAL_DUE_ALERTS);

  const [modal, setModal] = useState<ActiveModalType>(null);
  const [toast, setToast] = useState<ToastState>({
    visible: false,
    title: '',
    message: '',
  });
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback(
    (title: string, message: string, tone: ToastState['tone'] = 'info') => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
      setToast({ visible: true, title, message, tone });
      toastTimerRef.current = window.setTimeout(() => {
        setToast((prev) => ({ ...prev, visible: false }));
      }, 2800);
    },
    [],
  );

  // Test Firestore connectivity once on startup
  useEffect(() => {
    testConnection();
  }, []);

  // Load persisted user data from Firestore when authenticated
  const loadCloudData = useCallback(async (uid: string, displayName: string) => {
    setIsSyncing(true);
    try {
      const userRef = doc(db, 'users', uid);
      let seededFlag = false;
      try {
        const userSnap = await getDoc(userRef);
        if (userSnap.exists()) {
          seededFlag = Boolean(userSnap.data()?.seeded);
        } else {
          await setDoc(userRef, {
            uid,
            displayName: displayName || 'Petugas Lab TIK',
            role: 'staff',
            shift: 'Shift Pagi · Lab Gedung B',
            seeded: false,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
      }
      setHasCloudSeed(seededFlag);

      const [lapSnap, borSnap, trxSnap, incSnap] = await Promise.all([
        getDocs(query(collection(db, 'laptops'), where('ownerId', '==', uid), limit(50))).catch(
          (err) => handleFirestoreError(err, OperationType.LIST, 'laptops'),
        ),
        getDocs(query(collection(db, 'borrowers'), where('ownerId', '==', uid), limit(50))).catch(
          (err) => handleFirestoreError(err, OperationType.LIST, 'borrowers'),
        ),
        getDocs(
          query(collection(db, 'transactions'), where('ownerId', '==', uid), limit(50)),
        ).catch((err) => handleFirestoreError(err, OperationType.LIST, 'transactions')),
        getDocs(query(collection(db, 'incidents'), where('ownerId', '==', uid), limit(50))).catch(
          (err) => handleFirestoreError(err, OperationType.LIST, 'incidents'),
        ),
      ]);

      if (!lapSnap.empty) {
        setLaptops(
          lapSnap.docs.map((d) => ({ ...(d.data() as LaptopAsset), id: d.id })),
        );
      }
      if (!borSnap.empty) {
        setBorrowers(
          borSnap.docs.map((d) => ({ ...(d.data() as Borrower), id: d.id })),
        );
      }
      if (!trxSnap.empty) {
        const loadedTrx = trxSnap.docs.map((d) => ({
          ...(d.data() as TransactionLog),
          id: d.id,
        }));
        setTransactions(loadedTrx);
      }
      if (!incSnap.empty) {
        setIncidents(
          incSnap.docs.map((d) => ({ ...(d.data() as IncidentReport), id: d.id })),
        );
      }
    } finally {
      setIsSyncing(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (firebaseUser) {
        loadCloudData(firebaseUser.uid, firebaseUser.displayName || 'Petugas Lab TIK');
      } else {
        setHasCloudSeed(false);
      }
    });
    return unsubscribe;
  }, [loadCloudData]);

  // Explicit Cloud Seed / Sync action (<= 10 docs guarded by user.seeded sentinel)
  const handleSyncCloud = async () => {
    if (!user) {
      showToast(
        'Sinkronisasi Lokal Selesai',
        'Masuk dengan akun Google untuk sinkronisasi ke Firestore.',
        'info',
      );
      return;
    }

    setIsSyncing(true);
    try {
      const uid = user.uid;
      if (!hasCloudSeed) {
        // Seed <= 10 docs (1 profile update + 4 primary laptops + 4 primary logs = 9 docs)
        const batch = writeBatch(db);
        const nowTs = serverTimestamp();

        INITIAL_LAPTOPS.slice(0, 4).forEach((lap) => {
          const ref = doc(db, 'laptops', `${uid}_${lap.id}`);
          batch.set(ref, {
            ownerId: uid,
            assetCode: lap.assetCode,
            model: lap.model,
            series: lap.series,
            location: lap.location,
            category: lap.category,
            specs: lap.specs.slice(0, 6),
            status: lap.status,
            conditionLabel: lap.conditionLabel,
            batteryHealth: lap.batteryHealth,
            ...(lap.borrowerName ? { borrowerName: lap.borrowerName } : {}),
            ...(lap.borrowerNim ? { borrowerNim: lap.borrowerNim } : {}),
            ...(lap.borrowerFaculty ? { borrowerFaculty: lap.borrowerFaculty } : {}),
            ...(lap.borrowDuration ? { borrowDuration: lap.borrowDuration } : {}),
            ...(lap.dueDateText ? { dueDateText: lap.dueDateText } : {}),
            ...(lap.maintenanceNote ? { maintenanceNote: lap.maintenanceNote } : {}),
            ...(lap.imageUrl ? { imageUrl: lap.imageUrl } : {}),
            createdAt: nowTs,
            updatedAt: nowTs,
          });
        });

        INITIAL_TRANSACTIONS.slice(0, 4).forEach((trx) => {
          const ref = doc(db, 'transactions', `${uid}_${trx.id}`);
          batch.set(ref, {
            ownerId: uid,
            eventCode: trx.eventCode,
            trxCode: trx.trxCode,
            eventType: trx.eventType,
            assetCode: trx.assetCode,
            laptopModel: trx.laptopModel,
            borrowerName: trx.borrowerName,
            borrowerInfo: trx.borrowerInfo,
            staffName: trx.staffName,
            conditionNote: trx.conditionNote,
            timeLabel: trx.timeLabel,
            dateKey: trx.dateKey,
            fineAmount: trx.fineAmount,
            ...(trx.durationStatus ? { durationStatus: trx.durationStatus } : {}),
            ...(trx.fineStatus ? { fineStatus: trx.fineStatus } : {}),
            ...(trx.checkpointInfo ? { checkpointInfo: trx.checkpointInfo } : {}),
            ...(trx.signalInfo ? { signalInfo: trx.signalInfo } : {}),
            createdAt: nowTs,
            updatedAt: nowTs,
          });
        });

        batch.update(doc(db, 'users', uid), {
          seeded: true,
          updatedAt: nowTs,
        });

        await batch.commit();
        setHasCloudSeed(true);
        await loadCloudData(uid, user.displayName || 'Petugas Lab TIK');
        showToast(
          'Data Kampus Tersimpan ke Cloud',
          'Inventaris dan log transaksi berhasil disinkronkan ke Firestore.',
          'success',
        );
      } else {
        await loadCloudData(uid, user.displayName || 'Petugas Lab TIK');
        showToast(
          'Sinkronisasi Berhasil',
          'Data inventaris dan log transaksi diperbarui dari Firestore.',
          'success',
        );
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'batch_seed_sync');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleSignIn = async () => {
    try {
      const signedUser = await signInWithGoogle();
      showToast(
        'Masuk Berhasil',
        `Selamat bertugas, ${signedUser.displayName || 'Petugas Lab TIK'}.`,
        'success',
      );
    } catch (err) {
      showToast(
        'Login Dibatalkan',
        err instanceof Error ? err.message : 'Gagal masuk dengan Google.',
        'warning',
      );
    }
  };

  const handleSignOut = async () => {
    await signOutStaff();
    setLaptops(INITIAL_LAPTOPS);
    setBorrowers(INITIAL_BORROWERS);
    setTransactions(INITIAL_TRANSACTIONS);
    setIncidents(INITIAL_INCIDENTS);
    showToast('Keluar Akun', 'Kembali ke tampilan lokal Lab TIK.', 'info');
  };

  const nowTimeWib = () => {
    const d = new Date();
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return `${hh}:${mm} WIB`;
  };

  // Actions
  const handleCreateRental = async (payload: {
    laptopId: string;
    borrowerName: string;
    borrowerNim: string;
    borrowerFaculty: string;
    durationDays: number;
    conditionNote: string;
  }) => {
    const target = laptops.find((l) => l.id === payload.laptopId);
    if (!target) return;

    const dueLabel =
      payload.durationDays === 1
        ? 'Hari Ini, 17:00 WIB'
        : payload.durationDays === 2
          ? 'Besok, 17:00 WIB'
          : 'Lusa, 17:00 WIB';

    const updatedLaptop: LaptopAsset = {
      ...target,
      status: 'dipinjam',
      borrowerName: payload.borrowerName,
      borrowerNim: payload.borrowerNim,
      borrowerFaculty: payload.borrowerFaculty,
      borrowDuration: `${payload.durationDays} Hari`,
      dueDateText: dueLabel,
    };

    const evtId = `evt-${Date.now()}`;
    const newLog: TransactionLog = {
      id: evtId,
      eventCode: `#EVT-${Math.floor(9843 + Math.random() * 140)}`,
      trxCode: `TRX-20241024-${String(Math.floor(100 + Math.random() * 899))}`,
      eventType: 'checkout',
      assetCode: target.assetCode,
      laptopModel: target.model,
      borrowerName: payload.borrowerName,
      borrowerInfo: `NIM ${payload.borrowerNim} · ${payload.borrowerFaculty}`,
      staffName: user?.displayName || 'Petugas Lab TIK',
      conditionNote: payload.conditionNote,
      timeLabel: nowTimeWib(),
      dateKey: '2024-10-24',
      fineAmount: 0,
    };

    setLaptops((prev) =>
      prev.map((item) => (item.id === target.id ? updatedLaptop : item)),
    );
    setTransactions((prev) => [newLog, ...prev]);

    if (payload.durationDays === 1) {
      const initials = payload.borrowerName
        .split(' ')
        .slice(0, 2)
        .map((s) => s[0])
        .join('')
        .toUpperCase();
      setDueAlerts((prev) => [
        {
          id: `due-${Date.now()}`,
          initials,
          studentName: payload.borrowerName,
          nimProgram: `NIM ${payload.borrowerNim}`,
          unitLabel: `${target.model} ${target.assetCode}`,
          assetCode: target.assetCode,
          dueTime: '17:00 WIB',
          urgency: 'safe',
          statusLabel: 'Status: Aman',
        },
        ...prev,
      ]);
    }

    setModal(null);
    showToast(
      'Check-Out Berhasil',
      `${target.assetCode} diserahkan ke ${payload.borrowerName}.`,
      'success',
    );

    if (user && target.ownerId === user.uid) {
      try {
        await updateDoc(doc(db, 'laptops', target.id), {
          status: 'dipinjam',
          borrowerName: payload.borrowerName,
          borrowerNim: payload.borrowerNim,
          borrowerFaculty: payload.borrowerFaculty,
          borrowDuration: `${payload.durationDays} Hari`,
          dueDateText: dueLabel,
          updatedAt: serverTimestamp(),
        });
        await setDoc(doc(db, 'transactions', evtId), {
          ownerId: user.uid,
          eventCode: newLog.eventCode,
          trxCode: newLog.trxCode,
          eventType: newLog.eventType,
          assetCode: newLog.assetCode,
          laptopModel: newLog.laptopModel,
          borrowerName: newLog.borrowerName,
          borrowerInfo: newLog.borrowerInfo,
          staffName: newLog.staffName,
          conditionNote: newLog.conditionNote,
          timeLabel: newLog.timeLabel,
          dateKey: newLog.dateKey,
          fineAmount: 0,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `laptops/${target.id}`);
      }
    }
  };

  const handleReturnLaptop = async (payload: {
    laptopId: string;
    conditionLabel: string;
    batteryHealth: number;
    lateFine: number;
  }) => {
    const target = laptops.find((l) => l.id === payload.laptopId);
    if (!target) return;

    const prevBorrower = target.borrowerName || 'Mahasiswa Aktif';
    const prevNim = target.borrowerNim || '-';

    setLaptops((prev) =>
      prev.map((item) =>
        item.id === target.id
          ? {
              ...item,
              status: 'tersedia',
              conditionLabel: payload.conditionLabel,
              batteryHealth: payload.batteryHealth,
              borrowerName: '',
              borrowerNim: '',
              borrowerFaculty: '',
              borrowDuration: '',
              dueDateText: '',
            }
          : item,
      ),
    );
    setDueAlerts((prev) => prev.filter((a) => a.assetCode !== target.assetCode));

    const evtId = `evt-${Date.now()}`;
    const newLog: TransactionLog = {
      id: evtId,
      eventCode: `#EVT-${Math.floor(9843 + Math.random() * 140)}`,
      trxCode: `TRX-20241024-${String(Math.floor(100 + Math.random() * 899))}`,
      eventType: payload.lateFine > 0 ? 'penalty' : 'checkin',
      assetCode: target.assetCode,
      laptopModel: target.model,
      borrowerName: prevBorrower,
      borrowerInfo: prevNim,
      staffName: user?.displayName || 'Petugas Lab TIK',
      conditionNote: payload.conditionLabel,
      timeLabel: nowTimeWib(),
      dateKey: '2024-10-24',
      durationStatus: payload.lateFine > 0 ? 'Terlambat' : 'Tepat Waktu',
      fineAmount: payload.lateFine,
      fineStatus: payload.lateFine > 0 ? 'QRIS Pending' : 'Lunas',
    };

    setTransactions((prev) => [newLog, ...prev]);
    setModal(null);
    showToast(
      'Pengembalian Diproses',
      `${target.assetCode} kembali berstatus Tersedia.`,
      'success',
    );

    if (user && target.ownerId === user.uid) {
      try {
        await updateDoc(doc(db, 'laptops', target.id), {
          status: 'tersedia',
          conditionLabel: payload.conditionLabel,
          batteryHealth: payload.batteryHealth,
          borrowerName: '',
          borrowerNim: '',
          borrowerFaculty: '',
          borrowDuration: '',
          dueDateText: '',
          updatedAt: serverTimestamp(),
        });
        await setDoc(doc(db, 'transactions', evtId), {
          ownerId: user.uid,
          eventCode: newLog.eventCode,
          trxCode: newLog.trxCode,
          eventType: newLog.eventType,
          assetCode: newLog.assetCode,
          laptopModel: newLog.laptopModel,
          borrowerName: newLog.borrowerName,
          borrowerInfo: newLog.borrowerInfo,
          staffName: newLog.staffName,
          conditionNote: newLog.conditionNote,
          timeLabel: newLog.timeLabel,
          dateKey: newLog.dateKey,
          durationStatus: newLog.durationStatus,
          fineAmount: newLog.fineAmount,
          fineStatus: newLog.fineStatus,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `laptops/${target.id}`);
      }
    }
  };

  const handleSaveService = async (payload: {
    laptopId: string;
    mode: 'send_service' | 'mark_ready';
    note: string;
  }) => {
    const target = laptops.find((l) => l.id === payload.laptopId);
    if (!target) return;

    const nextStatus = payload.mode === 'send_service' ? 'maintenance' : 'tersedia';
    const nextCond =
      payload.mode === 'send_service'
        ? 'Dalam Perawatan'
        : 'QC Fisik OK (Selesai Servis)';

    setLaptops((prev) =>
      prev.map((item) =>
        item.id === target.id
          ? {
              ...item,
              status: nextStatus,
              conditionLabel: nextCond,
              maintenanceNote: payload.note,
            }
          : item,
      ),
    );

    const evtId = `evt-${Date.now()}`;
    const newLog: TransactionLog = {
      id: evtId,
      eventCode: `#EVT-${Math.floor(9843 + Math.random() * 140)}`,
      trxCode: `SRV-20241024-${String(Math.floor(100 + Math.random() * 899))}`,
      eventType: 'service',
      assetCode: target.assetCode,
      laptopModel: target.model,
      borrowerName: 'Teknisi Lab TIK',
      borrowerInfo: 'Sentral IT Kampus',
      staffName: user?.displayName || 'Petugas Lab TIK',
      conditionNote: payload.note,
      timeLabel: nowTimeWib(),
      dateKey: '2024-10-24',
      fineAmount: 0,
    };
    setTransactions((prev) => [newLog, ...prev]);
    setModal(null);

    showToast(
      payload.mode === 'send_service' ? 'Unit Masuk Servis' : 'Servis Selesai',
      `${target.assetCode} kini berstatus ${nextStatus === 'maintenance' ? 'Maintenance' : 'Tersedia'}.`,
      'success',
    );

    if (user && target.ownerId === user.uid) {
      try {
        await updateDoc(doc(db, 'laptops', target.id), {
          status: nextStatus,
          conditionLabel: nextCond,
          maintenanceNote: payload.note,
          updatedAt: serverTimestamp(),
        });
        await setDoc(doc(db, 'transactions', evtId), {
          ownerId: user.uid,
          eventCode: newLog.eventCode,
          trxCode: newLog.trxCode,
          eventType: newLog.eventType,
          assetCode: newLog.assetCode,
          laptopModel: newLog.laptopModel,
          borrowerName: newLog.borrowerName,
          borrowerInfo: newLog.borrowerInfo,
          staffName: newLog.staffName,
          conditionNote: newLog.conditionNote,
          timeLabel: newLog.timeLabel,
          dateKey: newLog.dateKey,
          fineAmount: 0,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `laptops/${target.id}`);
      }
    }
  };

  const handleCreateAsset = async (payload: {
    assetCode: string;
    model: string;
    series: string;
    location: string;
    category: string;
    specs: string[];
    batteryHealth: number;
  }) => {
    const newId = `lap-${Date.now()}`;
    const newAsset: LaptopAsset = {
      id: newId,
      ownerId: user?.uid,
      assetCode: payload.assetCode,
      model: payload.model,
      series: payload.series,
      location: payload.location,
      category: payload.category,
      specs: payload.specs.length ? payload.specs : ['Core i5', '16GB RAM'],
      status: 'tersedia',
      conditionLabel: 'Kondisi Fisik: Sangat Baik',
      batteryHealth: payload.batteryHealth,
    };

    setLaptops((prev) => [newAsset, ...prev]);
    setModal(null);
    showToast(
      'Aset Baru Ditambahkan',
      `${newAsset.assetCode} (${newAsset.model}) siap dipinjamkan.`,
      'success',
    );

    if (user) {
      try {
        await setDoc(doc(db, 'laptops', newId), {
          ownerId: user.uid,
          assetCode: newAsset.assetCode,
          model: newAsset.model,
          series: newAsset.series,
          location: newAsset.location,
          category: newAsset.category,
          specs: newAsset.specs.slice(0, 6),
          status: 'tersedia',
          conditionLabel: newAsset.conditionLabel,
          batteryHealth: newAsset.batteryHealth,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `laptops/${newId}`);
      }
    }
  };

  const handleVerifyBorrower = async (payload: {
    name: string;
    nim: string;
    faculty: string;
    studyProgram: string;
  }) => {
    const newId = `mhs-${Date.now()}`;
    const newBorrower: Borrower = {
      id: newId,
      ownerId: user?.uid,
      name: payload.name,
      nim: payload.nim,
      faculty: payload.faculty,
      studyProgram: payload.studyProgram,
      verified: true,
      activeLoansCount: 0,
    };

    setBorrowers((prev) => [newBorrower, ...prev]);
    setModal(null);
    showToast(
      'KTM Mahasiswa Terverifikasi',
      `${newBorrower.name} (NIM ${newBorrower.nim}) aktif untuk peminjaman.`,
      'success',
    );

    if (user) {
      try {
        await setDoc(doc(db, 'borrowers', newId), {
          ownerId: user.uid,
          name: newBorrower.name,
          nim: newBorrower.nim,
          faculty: newBorrower.faculty,
          studyProgram: newBorrower.studyProgram,
          verified: true,
          activeLoansCount: 0,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `borrowers/${newId}`);
      }
    }
  };

  const handleCreateIncident = async (payload: {
    assetCode: string;
    laptopModel: string;
    borrowerName: string;
    incidentType: IncidentReport['incidentType'];
    description: string;
    estimatedCost: number;
  }) => {
    const newId = `ba-${Date.now()}`;
    const baNumber = `BA-TIK/2024/10/${String(15 + incidents.length).padStart(3, '0')}`;
    const newBa: IncidentReport = {
      id: newId,
      ownerId: user?.uid,
      baNumber,
      assetCode: payload.assetCode,
      laptopModel: payload.laptopModel,
      borrowerName: payload.borrowerName,
      incidentType: payload.incidentType,
      description: payload.description,
      estimatedCost: payload.estimatedCost,
      status: 'diproses',
      createdAtLabel: '24 Okt 2024',
    };

    setIncidents((prev) => [newBa, ...prev]);
    setModal(null);
    showToast(
      'Berita Acara Diterbitkan',
      `Dokumen ${baNumber} tersimpan untuk ${payload.assetCode}.`,
      'success',
    );

    if (user) {
      try {
        await setDoc(doc(db, 'incidents', newId), {
          ownerId: user.uid,
          baNumber: newBa.baNumber,
          assetCode: newBa.assetCode,
          laptopModel: newBa.laptopModel,
          borrowerName: newBa.borrowerName,
          incidentType: newBa.incidentType,
          description: newBa.description,
          estimatedCost: newBa.estimatedCost,
          status: newBa.status,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `incidents/${newId}`);
      }
    }
  };

  const handleMarkFinePaid = async (trx: TransactionLog) => {
    setTransactions((prev) =>
      prev.map((item) =>
        item.id === trx.id ? { ...item, fineStatus: 'Lunas QRIS' } : item,
      ),
    );
    showToast(
      'Denda Lunas',
      `Pembayaran Rp ${trx.fineAmount.toLocaleString('id-ID')} (${trx.borrowerName}) diverifikasi.`,
      'success',
    );

    if (user && trx.ownerId === user.uid) {
      try {
        await updateDoc(doc(db, 'transactions', trx.id), {
          fineStatus: 'Lunas QRIS',
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `transactions/${trx.id}`);
      }
    }
  };

  const handleRecordRfidScan = async () => {
    const sample = laptops[Math.floor(Math.random() * laptops.length)] || laptops[0];
    const evtId = `evt-${Date.now()}`;
    const newLog: TransactionLog = {
      id: evtId,
      eventCode: `#EVT-${Math.floor(9843 + Math.random() * 140)}`,
      trxCode: `RFID-ANT-A-${String(Math.floor(1000 + Math.random() * 8999))}`,
      eventType: 'rfid',
      assetCode: sample.assetCode,
      laptopModel: sample.model,
      borrowerName: 'Gateway Gerbang Lab TIK',
      borrowerInfo: 'Sensor Telemetri Antenna A',
      staffName: 'Auto Checkpoint',
      conditionNote: 'Perangkat terdeteksi melintas gerbang utama Lab TIK',
      timeLabel: nowTimeWib(),
      dateKey: '2024-10-24',
      fineAmount: 0,
      checkpointInfo: 'Gateway Gerbang Lab TIK',
      signalInfo: 'Signal Good (-51dBm)',
    };
    setTransactions((prev) => [newLog, ...prev]);
    showToast(
      'RFID Checkpoint Tercatat',
      `${sample.assetCode} terdeteksi pada Gateway Lab TIK.`,
      'info',
    );
  };

  return (
    <ErrorBoundary>
      <AppShell
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenNewRental={() => setModal({ type: 'new-rental' })}
        user={user}
        authReady={authReady}
        isSyncing={isSyncing}
        hasCloudSeed={hasCloudSeed}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
        onSyncCloud={handleSyncCloud}
        dueAlerts={dueAlerts}
        toast={toast}
      >
        {activeTab === 'dashboard' && (
          <DashboardView
            staffName={user?.displayName || 'Petugas Lab TIK'}
            laptops={laptops}
            transactions={transactions}
            dueAlerts={dueAlerts}
            isSyncing={isSyncing}
            onSync={handleSyncCloud}
            onOpenNewRental={() => setModal({ type: 'new-rental' })}
            onOpenScanUnit={() => setModal({ type: 'scan-unit' })}
            onOpenVerifyStudent={() => setModal({ type: 'verify-student' })}
            onOpenServiceForm={() => setModal({ type: 'service-form' })}
            onSendWhatsApp={(alertItem) => {
              setDueAlerts((prev) =>
                prev.map((a) =>
                  a.id === alertItem.id ? { ...a, reminded: true } : a,
                ),
              );
              showToast(
                'Peringatan WA Terkirim',
                `Pesan terkirim ke ${alertItem.studentName} (${alertItem.assetCode}) batas ${alertItem.dueTime}.`,
                'success',
              );
            }}
            onSendEmail={(alertItem) => {
              showToast(
                'Email Pengingat Terkirim',
                `Pengingat email dikirim ke ${alertItem.studentName} (${alertItem.assetCode}).`,
                'info',
              );
            }}
            onResolveReturn={(assetCode) => {
              const found = laptops.find((l) => l.assetCode === assetCode);
              if (found) {
                setModal({ type: 'laptop-detail', laptop: found });
              }
            }}
            onNavigateLogs={() => setActiveTab('raw-data')}
          />
        )}

        {activeTab === 'master-data' && (
          <MasterDataView
            laptops={laptops}
            borrowers={borrowers}
            onOpenNewAsset={() => setModal({ type: 'new-asset' })}
            onOpenNewBorrower={() => setModal({ type: 'verify-student' })}
            onOpenScanUnit={() => setModal({ type: 'scan-unit' })}
            onSelectLaptopDetail={(laptop) =>
              setModal({ type: 'laptop-detail', laptop })
            }
            onOpenCheckoutForLaptop={(laptop) =>
              setModal({ type: 'new-rental', presetLaptopId: laptop.id })
            }
            onOpenServiceUpdate={(laptop) =>
              setModal({ type: 'service-form', presetLaptopId: laptop.id })
            }
            onToggleVerifyBorrower={async (b) => {
              const nextVerified = !b.verified;
              setBorrowers((prev) =>
                prev.map((item) =>
                  item.id === b.id ? { ...item, verified: nextVerified } : item,
                ),
              );
              showToast(
                'Status Mahasiswa Diperbarui',
                `${b.name} (${b.nim}) ${nextVerified ? 'diverifikasi' : 'ditangguhkan'}.`,
                'info',
              );
              if (user && b.ownerId === user.uid) {
                try {
                  await updateDoc(doc(db, 'borrowers', b.id), {
                    verified: nextVerified,
                    updatedAt: serverTimestamp(),
                  });
                } catch (err) {
                  handleFirestoreError(err, OperationType.UPDATE, `borrowers/${b.id}`);
                }
              }
            }}
          />
        )}

        {activeTab === 'raw-data' && (
          <RawDataView
            transactions={transactions}
            onOpenScanUnit={() => setModal({ type: 'scan-unit' })}
            onMarkFinePaid={handleMarkFinePaid}
            onRecordRfidScan={handleRecordRfidScan}
            onShowToast={showToast}
          />
        )}

        {activeTab === 'laporan' && (
          <LaporanView
            laptops={laptops}
            transactions={transactions}
            incidents={incidents}
            onOpenCreateBa={() => setModal({ type: 'create-ba' })}
            onAdvanceIncidentStatus={async (inc) => {
              const nextStatus: IncidentReport['status'] =
                inc.status === 'draft' ? 'diproses' : 'selesai';
              setIncidents((prev) =>
                prev.map((item) =>
                  item.id === inc.id ? { ...item, status: nextStatus } : item,
                ),
              );
              showToast(
                'Status BA Diperbarui',
                `${inc.baNumber} kini berstatus ${nextStatus.toUpperCase()}.`,
                'success',
              );
              if (user && inc.ownerId === user.uid) {
                try {
                  await updateDoc(doc(db, 'incidents', inc.id), {
                    status: nextStatus,
                    updatedAt: serverTimestamp(),
                  });
                } catch (err) {
                  handleFirestoreError(err, OperationType.UPDATE, `incidents/${inc.id}`);
                }
              }
            }}
            onShowToast={showToast}
          />
        )}

        {modal && (
          <Modals
            modal={modal}
            laptops={laptops}
            borrowers={borrowers}
            onClose={() => setModal(null)}
            onCreateRental={handleCreateRental}
            onReturnLaptop={handleReturnLaptop}
            onSaveService={handleSaveService}
            onCreateAsset={handleCreateAsset}
            onVerifyBorrower={handleVerifyBorrower}
            onCreateIncident={handleCreateIncident}
            onSelectScanResult={(laptop) =>
              setModal({ type: 'laptop-detail', laptop })
            }
          />
        )}
      </AppShell>
    </ErrorBoundary>
  );
}

export default function App() {
  return <EduRentApp />;
}
