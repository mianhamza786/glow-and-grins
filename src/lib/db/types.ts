export type UserRole = "admin" | "reception" | "doctor";

export interface Doctor {
  id: string;
  name: string;
  specialty: string;
  phone: string;
  createdAt: string;
  updatedAt: string;
}

export interface AppUser {
  id: string;
  username: string;
  role: UserRole;
  doctorId: string | null;
  displayName: string;
  createdAt: string;
}

/** Server-only — never send passwordHash to the client */
export interface AppUserWithHash extends AppUser {
  passwordHash: string;
}

export interface Procedure {
  id: string;
  name: string;
  category: string;
  price: number;
  createdAt: string;
  updatedAt: string;
}

export interface Product {
  id: string;
  name: string;
  quantity: number;
  buyPrice: number;
  sellPrice: number;
  createdAt: string;
  updatedAt: string;
}

export interface Patient {
  id: string;
  name: string;
  phone: string;
  cnic: string;
  address: string;
  createdAt: string;
}

export interface VisitProduct {
  id: string;
  visitId: string;
  productId: string | null;
  productName: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface Visit {
  id: string;
  receiptNumber: string;
  patientId: string;
  doctorId: string;
  procedureId: string;
  procedureName: string;
  procedurePrice: number;
  discount: number;
  productsTotal: number;
  originalAmount: number;
  totalPaid: number;
  visitDate: string;
  createdAt: string;
}

export interface VisitWithDetails extends Visit {
  patient: Patient;
  doctor: Doctor;
  products: VisitProduct[];
}

export interface RateListUpload {
  id: string;
  fileName: string;
  uploadedAt: string;
  proceduresAdded: number;
}

export interface DateRangeFilter {
  from?: string; // ISO date YYYY-MM-DD
  to?: string;
  preset?: "today" | "yesterday" | "month" | "custom" | "all";
}

export interface AdminStats {
  totalPatients: number;
  totalRevenue: number;
  mostDoneProcedure: string | null;
  mostDoneCount: number;
}

export interface CreatePatientInput {
  name: string;
  phone: string;
  cnic: string;
  address: string;
}

export type UpdatePatientInput = CreatePatientInput;

export interface CreateVisitInput {
  /** Existing patient — preferred for returning customers */
  patientId?: string;
  /** New patient details — used when patientId is not provided */
  patient?: CreatePatientInput;
  doctorId: string;
  procedureId: string;
  /** Discount as a percentage of the original amount (0–100). */
  discountPercent: number;
  products: { productId: string; quantity: number }[];
}

export interface CreateDoctorInput {
  name: string;
  specialty: string;
  phone: string;
  username: string;
  password: string;
}

export interface CreateProductInput {
  name: string;
  quantity: number;
  buyPrice: number;
  sellPrice: number;
}

export interface CreateProcedureInput {
  name: string;
  category: string;
  price: number;
}

export interface RateListItem {
  category: string;
  name: string;
  price: number;
}

export interface SessionUser {
  id: string;
  username: string;
  role: UserRole;
  doctorId: string | null;
  displayName: string;
}

export type DataMode = "supabase" | "sample";
