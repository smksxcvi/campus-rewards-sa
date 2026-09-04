export type UserRole = "student" | "university_admin" | "operator";

export type MaterialType = "PET" | "ALUMINIUM" | "OTHER";

export type TransactionStatus =
  | "received"
  | "verified"
  | "rejected"
  | "reversed";

export interface Student {
  id: string;
  email: string;
  displayName?: string;
  universityId: string;
  campusId: string;
  recyclingIdentifier: string;
  role: "student";
  createdAt: string;
}

export interface University {
  id: string;
  name: string;
  country: string;
  active: boolean;
}

export interface Campus {
  id: string;
  universityId: string;
  name: string;
  active: boolean;
}

export interface RVM {
  id: string;
  supplier: string;
  campusId: string;
  name: string;
  locationDescription: string;
  latitude?: number;
  longitude?: number;
  supportedMaterials: MaterialType[];
  active: boolean;
}

export interface MaterialStream {
  id: string;
  type: MaterialType;
  name: string;
  unit: "item" | "kg";
  pointsPerUnit: number;
  active: boolean;
}

export interface RVMTransaction {
  transactionId: string;
  rvmId: string;
  studentId: string;
  timestamp: string;
  material: MaterialType;
  quantity: number;
  unit: "item" | "kg";
  validationStatus: "accepted" | "rejected";
  status: TransactionStatus;
  processedAt?: string;
}

export interface RewardTransaction {
  id: string;
  recyclingTransactionId: string;
  studentId: string;
  points: number;
  type: "earned" | "reversed" | "redeemed";
  createdAt: string;
}
