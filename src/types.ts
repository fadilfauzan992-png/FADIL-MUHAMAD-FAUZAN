export type TabId = 'dashboard' | 'master-data' | 'raw-data' | 'laporan';

export type LaptopStatus = 'tersedia' | 'dipinjam' | 'maintenance';

export type TransactionEventType = 'checkout' | 'checkin' | 'penalty' | 'rfid' | 'service';

export type MasterSubTab = 'laptops' | 'borrowers' | 'categories' | 'rules';

export interface LaptopAsset {
  id: string;
  ownerId?: string;
  assetCode: string;
  model: string;
  series: string;
  location: string;
  category: string;
  specs: string[];
  status: LaptopStatus;
  conditionLabel: string;
  batteryHealth: number;
  borrowerName?: string;
  borrowerNim?: string;
  borrowerFaculty?: string;
  borrowDuration?: string;
  dueDateText?: string;
  maintenanceNote?: string;
  imageUrl?: string;
}

export interface Borrower {
  id: string;
  ownerId?: string;
  name: string;
  nim: string;
  faculty: string;
  studyProgram: string;
  verified: boolean;
  activeLoansCount: number;
}

export interface TransactionLog {
  id: string;
  ownerId?: string;
  eventCode: string;
  trxCode: string;
  eventType: TransactionEventType;
  assetCode: string;
  laptopModel: string;
  borrowerName: string;
  borrowerInfo: string;
  staffName: string;
  conditionNote: string;
  timeLabel: string;
  dateKey: string;
  durationStatus?: string;
  fineAmount: number;
  fineStatus?: string;
  checkpointInfo?: string;
  signalInfo?: string;
}

export interface IncidentReport {
  id: string;
  ownerId?: string;
  baNumber: string;
  assetCode: string;
  laptopModel: string;
  borrowerName: string;
  incidentType: 'kerusakan' | 'hilang' | 'klaim_garansi';
  description: string;
  estimatedCost: number;
  status: 'draft' | 'diproses' | 'selesai';
  createdAtLabel?: string;
}

export interface CategorySpec {
  id: string;
  name: string;
  targetUse: string;
  minSpecs: string;
  unitCount: number;
  maxLoanDays: number;
}

export interface TariffRule {
  id: string;
  title: string;
  code: string;
  rateLabel: string;
  description: string;
}

export interface DueAlertItem {
  id: string;
  initials: string;
  studentName: string;
  nimProgram: string;
  unitLabel: string;
  assetCode: string;
  dueTime: string;
  urgency: 'critical' | 'safe';
  statusLabel: string;
  reminded?: boolean;
}

export interface ToastState {
  visible: boolean;
  title: string;
  message: string;
  tone?: 'info' | 'success' | 'warning';
}
