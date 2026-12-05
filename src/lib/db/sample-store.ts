import { promises as fs } from "fs";
import path from "path";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import {
  generateId,
  generateReceiptNumber,
  isRegisteredToday,
  resolveDateRange,
} from "@/lib/utils";
import type {
  AdminStats,
  AppUser,
  AppUserWithHash,
  CreateDoctorInput,
  CreatePatientInput,
  CreateProductInput,
  CreateProcedureInput,
  CreateVisitInput,
  DateRangeFilter,
  Doctor,
  Patient,
  Procedure,
  Product,
  RateListUpload,
  SessionUser,
  RateListItem,
  UpdatePatientInput,
  Visit,
  VisitProduct,
  VisitWithDetails,
} from "./types";

interface SampleDb {
  users: AppUserWithHash[];
  doctors: Doctor[];
  procedures: Procedure[];
  products: Product[];
  patients: Patient[];
  visits: Visit[];
  visitProducts: VisitProduct[];
  rateLists: RateListUpload[];
}

const DATA_DIR = path.join(process.cwd(), ".data");
const DATA_FILE = path.join(DATA_DIR, "sample-db.json");
const DATA_TMP = path.join(DATA_DIR, "sample-db.json.tmp");

/** Survive Next.js HMR / multi-module instances in dev */
const globalStore = globalThis as unknown as {
  __ggSampleDb?: SampleDb;
  __ggSampleDbInit?: Promise<SampleDb>;
  __ggSampleDbWrite?: Promise<void>;
};

async function defaultDb(): Promise<SampleDb> {
  const now = new Date().toISOString();
  const adminHash = await hashPassword("admin123");
  const receptionHash = await hashPassword("reception123");
  const doctorHash = await hashPassword("doctor123");

  const doctorId = generateId();
  const doctor2Id = generateId();

  return {
    users: [
      {
        id: generateId(),
        username: "admin",
        passwordHash: adminHash,
        role: "admin",
        doctorId: null,
        displayName: "Clinic Admin",
        createdAt: now,
      },
      {
        id: generateId(),
        username: "reception",
        passwordHash: receptionHash,
        role: "reception",
        doctorId: null,
        displayName: "Front Desk",
        createdAt: now,
      },
      {
        id: generateId(),
        username: "drsara",
        passwordHash: doctorHash,
        role: "doctor",
        doctorId,
        displayName: "Dr. Sara Khan",
        createdAt: now,
      },
    ],
    doctors: [
      {
        id: doctorId,
        name: "Dr. Sara Khan",
        specialty: "Aesthetic Dermatology",
        phone: "0300-1112233",
        createdAt: now,
        updatedAt: now,
      },
      {
        id: doctor2Id,
        name: "Dr. Ahmed Raza",
        specialty: "Cosmetic Dentistry",
        phone: "0300-4455667",
        createdAt: now,
        updatedAt: now,
      },
    ],
    // Empty by default — Admin uploads category-wise rate list PDF
    procedures: [],
    products: [
      {
        id: generateId(),
        name: "Vitamin C Serum",
        quantity: 24,
        buyPrice: 1200,
        sellPrice: 2500,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: generateId(),
        name: "SPF 50 Sunscreen",
        quantity: 8,
        buyPrice: 800,
        sellPrice: 1800,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: generateId(),
        name: "Hydrating Face Mask",
        quantity: 3,
        buyPrice: 400,
        sellPrice: 950,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: generateId(),
        name: "Lip Care Kit",
        quantity: 15,
        buyPrice: 600,
        sellPrice: 1400,
        createdAt: now,
        updatedAt: now,
      },
    ],
    patients: [],
    visits: [],
    visitProducts: [],
    rateLists: [],
  };
}

async function persist(db: SampleDb): Promise<void> {
  globalStore.__ggSampleDb = db;
  const write = (async () => {
    await fs.mkdir(DATA_DIR, { recursive: true });
    const payload = JSON.stringify(db, null, 2);
    // Atomic-ish write so concurrent readers never see a half-written JSON file
    await fs.writeFile(DATA_TMP, payload, "utf8");
    try {
      await fs.unlink(DATA_FILE);
    } catch {
      /* first write */
    }
    await fs.rename(DATA_TMP, DATA_FILE);
  })();

  // Serialize writes
  globalStore.__ggSampleDbWrite = (globalStore.__ggSampleDbWrite ?? Promise.resolve())
    .then(() => write)
    .catch(() => write);
  await globalStore.__ggSampleDbWrite;
}

async function readFromDisk(): Promise<SampleDb | null> {
  try {
    const raw = await fs.readFile(DATA_FILE, "utf8");
    if (!raw.trim()) return null;
    return JSON.parse(raw) as SampleDb;
  } catch {
    return null;
  }
}

async function load(): Promise<SampleDb> {
  if (globalStore.__ggSampleDb) return globalStore.__ggSampleDb;
  if (globalStore.__ggSampleDbInit) return globalStore.__ggSampleDbInit;

  globalStore.__ggSampleDbInit = (async () => {
    // Retry once — another request may be mid-write
    let disk = await readFromDisk();
    if (!disk) {
      await new Promise((r) => setTimeout(r, 50));
      disk = await readFromDisk();
    }
    if (disk) {
      globalStore.__ggSampleDb = disk;
      return disk;
    }
    const fresh = await defaultDb();
    await persist(fresh);
    return fresh;
  })();

  try {
    return await globalStore.__ggSampleDbInit;
  } finally {
    globalStore.__ggSampleDbInit = undefined;
  }
}

/** Re-read disk when an ID is missing (handles split module instances) */
async function loadFresh(): Promise<SampleDb> {
  const disk = await readFromDisk();
  if (disk) {
    globalStore.__ggSampleDb = disk;
    return disk;
  }
  return load();
}

function stripHash(u: AppUserWithHash): AppUser {
  return {
    id: u.id,
    username: u.username,
    role: u.role,
    doctorId: u.doctorId,
    displayName: u.displayName,
    createdAt: u.createdAt,
  };
}

function inRange(iso: string, filter: DateRangeFilter): boolean {
  const range = resolveDateRange(filter);
  if (!range) return true;
  const t = new Date(iso).getTime();
  return t >= range.from.getTime() && t <= range.to.getTime();
}

export const sampleStore = {
  mode: "sample" as const,

  async authenticate(username: string, password: string): Promise<SessionUser | null> {
    const db = await load();
    const user = db.users.find(
      (u) => u.username.toLowerCase() === username.trim().toLowerCase()
    );
    if (!user) return null;
    const ok = await verifyPassword(password, user.passwordHash);
    if (!ok) return null;
    return {
      id: user.id,
      username: user.username,
      role: user.role,
      doctorId: user.doctorId,
      displayName: user.displayName,
    };
  },

  async listDoctors(): Promise<Doctor[]> {
    const db = await load();
    return [...db.doctors].sort((a, b) => a.name.localeCompare(b.name));
  },

  async createDoctor(input: CreateDoctorInput): Promise<{ doctor: Doctor; user: AppUser }> {
    const db = await load();
    if (db.users.some((u) => u.username.toLowerCase() === input.username.toLowerCase())) {
      throw new Error("Username already exists");
    }
    const now = new Date().toISOString();
    const doctor: Doctor = {
      id: generateId(),
      name: input.name.trim(),
      specialty: input.specialty.trim(),
      phone: input.phone.trim(),
      createdAt: now,
      updatedAt: now,
    };
    const user: AppUserWithHash = {
      id: generateId(),
      username: input.username.trim().toLowerCase(),
      passwordHash: await hashPassword(input.password),
      role: "doctor",
      doctorId: doctor.id,
      displayName: doctor.name,
      createdAt: now,
    };
    db.doctors.push(doctor);
    db.users.push(user);
    await persist(db);
    return { doctor, user: stripHash(user) };
  },

  async updateDoctor(
    id: string,
    data: Partial<Pick<Doctor, "name" | "specialty" | "phone">>
  ): Promise<Doctor> {
    const db = await load();
    const idx = db.doctors.findIndex((d) => d.id === id);
    if (idx < 0) throw new Error("Doctor not found");
    const updated: Doctor = {
      ...db.doctors[idx],
      ...data,
      updatedAt: new Date().toISOString(),
    };
    db.doctors[idx] = updated;
    const linked = db.users.find((u) => u.doctorId === id);
    if (linked && data.name) linked.displayName = data.name;
    await persist(db);
    return updated;
  },

  async deleteDoctor(id: string): Promise<void> {
    const db = await load();
    db.doctors = db.doctors.filter((d) => d.id !== id);
    db.users = db.users.filter((u) => u.doctorId !== id);
    await persist(db);
  },

  async listProcedures(): Promise<Procedure[]> {
    const db = await load();
    return [...db.procedures]
      .map((p) => ({ ...p, category: p.category || "General" }))
      .sort((a, b) =>
        a.category === b.category
          ? a.name.localeCompare(b.name)
          : a.category.localeCompare(b.category)
      );
  },

  async createProcedure(input: CreateProcedureInput): Promise<Procedure> {
    const db = await load();
    const now = new Date().toISOString();
    const procedure: Procedure = {
      id: generateId(),
      name: input.name.trim(),
      category: (input.category || "General").trim(),
      price: Number(input.price),
      createdAt: now,
      updatedAt: now,
    };
    db.procedures.push(procedure);
    await persist(db);
    return procedure;
  },

  async updateProcedure(
    id: string,
    data: Partial<Pick<Procedure, "name" | "price" | "category">>
  ): Promise<Procedure> {
    const db = await load();
    const idx = db.procedures.findIndex((p) => p.id === id);
    if (idx < 0) throw new Error("Procedure not found");
    const updated: Procedure = {
      ...db.procedures[idx],
      ...data,
      category: data.category?.trim() || db.procedures[idx].category || "General",
      updatedAt: new Date().toISOString(),
    };
    db.procedures[idx] = updated;
    await persist(db);
    return updated;
  },

  async deleteProcedure(id: string): Promise<void> {
    const db = await load();
    db.procedures = db.procedures.filter((p) => p.id !== id);
    await persist(db);
  },

  async clearAllProcedures(): Promise<number> {
    const db = await load();
    const count = db.procedures.length;
    db.procedures = [];
    await persist(db);
    return count;
  },

  async upsertProceduresFromRateList(
    items: RateListItem[],
    fileName: string
  ): Promise<{ added: number; updated: number; categories: number }> {
    const db = await load();
    let added = 0;
    let updated = 0;
    const now = new Date().toISOString();
    const categories = new Set<string>();

    for (const item of items) {
      const category = (item.category || "General").trim();
      categories.add(category);
      const existing = db.procedures.find(
        (p) =>
          p.name.toLowerCase() === item.name.toLowerCase() &&
          (p.category || "General").toLowerCase() === category.toLowerCase()
      );
      if (existing) {
        existing.price = item.price;
        existing.category = category;
        existing.updatedAt = now;
        updated += 1;
      } else {
        db.procedures.push({
          id: generateId(),
          name: item.name,
          category,
          price: item.price,
          createdAt: now,
          updatedAt: now,
        });
        added += 1;
      }
    }
    db.rateLists.push({
      id: generateId(),
      fileName,
      uploadedAt: now,
      proceduresAdded: added + updated,
    });
    await persist(db);
    return { added, updated, categories: categories.size };
  },

  async listProducts(): Promise<Product[]> {
    const db = await load();
    return [...db.products].sort((a, b) => a.name.localeCompare(b.name));
  },

  async createProduct(input: CreateProductInput): Promise<Product> {
    const db = await load();
    const now = new Date().toISOString();
    const product: Product = {
      id: generateId(),
      name: input.name.trim(),
      quantity: Math.max(0, Math.floor(input.quantity)),
      buyPrice: Number(input.buyPrice),
      sellPrice: Number(input.sellPrice),
      createdAt: now,
      updatedAt: now,
    };
    db.products.push(product);
    await persist(db);
    return product;
  },

  async updateProduct(
    id: string,
    data: Partial<Pick<Product, "name" | "quantity" | "buyPrice" | "sellPrice">>
  ): Promise<Product> {
    const db = await load();
    const idx = db.products.findIndex((p) => p.id === id);
    if (idx < 0) throw new Error("Product not found");
    const updated: Product = {
      ...db.products[idx],
      ...data,
      updatedAt: new Date().toISOString(),
    };
    db.products[idx] = updated;
    await persist(db);
    return updated;
  },

  async deleteProduct(id: string): Promise<void> {
    const db = await load();
    db.products = db.products.filter((p) => p.id !== id);
    await persist(db);
  },

  async getInventoryStats(): Promise<{
    lowStock: Product[];
    soldUnits: number;
    remainingUnits: number;
  }> {
    const db = await load();
    const lowStock = db.products.filter((p) => p.quantity <= 5);
    const soldUnits = db.visitProducts.reduce((s, vp) => s + vp.quantity, 0);
    const remainingUnits = db.products.reduce((s, p) => s + p.quantity, 0);
    return { lowStock, soldUnits, remainingUnits };
  },

  async createVisit(input: CreateVisitInput): Promise<VisitWithDetails> {
    const db = await load();
    const doctor = db.doctors.find((d) => d.id === input.doctorId);
    const procedure = db.procedures.find((p) => p.id === input.procedureId);
    if (!doctor) throw new Error("Doctor not found");
    if (!procedure) throw new Error("Procedure not found");

    const now = new Date().toISOString();
    let patient: Patient;
    let isNewPatient = false;

    if (input.patientId) {
      const existing = db.patients.find((p) => p.id === input.patientId);
      if (!existing) throw new Error("Patient not found");
      patient = existing;
    } else if (input.patient) {
      patient = {
        id: generateId(),
        name: input.patient.name.trim(),
        phone: input.patient.phone.trim(),
        cnic: input.patient.cnic.trim(),
        address: input.patient.address.trim(),
        createdAt: now,
      };
      isNewPatient = true;
    } else {
      throw new Error("Select an existing patient or enter new patient details.");
    }

    const lineItems: VisitProduct[] = [];
    let productsTotal = 0;

    for (const item of input.products) {
      const product = db.products.find((p) => p.id === item.productId);
      if (!product) throw new Error("Product not found");
      if (product.quantity < item.quantity) {
        throw new Error(`Insufficient stock for ${product.name}`);
      }
      const lineTotal = product.sellPrice * item.quantity;
      productsTotal += lineTotal;
      lineItems.push({
        id: generateId(),
        visitId: "", // filled below
        productId: product.id,
        productName: product.name,
        unitPrice: product.sellPrice,
        quantity: item.quantity,
        lineTotal,
      });
      product.quantity -= item.quantity;
      product.updatedAt = now;
    }

    const discountPercent = Math.min(100, Math.max(0, Number(input.discountPercent) || 0));
    const originalAmount = procedure.price + productsTotal;
    const discount =
      Math.round(((originalAmount * discountPercent) / 100) * 100) / 100;
    const totalPaid = Math.max(0, originalAmount - discount);

    const visitId = generateId();
    const visit: Visit = {
      id: visitId,
      receiptNumber: generateReceiptNumber(),
      patientId: patient.id,
      doctorId: doctor.id,
      procedureId: procedure.id,
      procedureName: procedure.name,
      procedurePrice: procedure.price,
      discount,
      productsTotal,
      originalAmount,
      totalPaid,
      visitDate: now,
      createdAt: now,
    };

    for (const li of lineItems) li.visitId = visitId;

    if (isNewPatient) db.patients.push(patient);
    db.visits.push(visit);
    db.visitProducts.push(...lineItems);
    await persist(db);

    return { ...visit, patient, doctor, products: lineItems };
  },

  async getVisit(id: string): Promise<VisitWithDetails | null> {
    let db = await load();
    let visit = db.visits.find((v) => v.id === id);
    if (!visit) {
      db = await loadFresh();
      visit = db.visits.find((v) => v.id === id);
    }
    if (!visit) return null;
    const patient = db.patients.find((p) => p.id === visit.patientId);
    const doctor = db.doctors.find((d) => d.id === visit.doctorId);
    if (!patient || !doctor) return null;
    const products = db.visitProducts.filter((vp) => vp.visitId === id);
    return { ...visit, patient, doctor, products };
  },

  async listVisits(options: {
    filter?: DateRangeFilter;
    search?: string;
    doctorId?: string;
  }): Promise<VisitWithDetails[]> {
    const db = await load();
    const filter = options.filter ?? { preset: "all" };
    const search = options.search?.trim().toLowerCase() ?? "";

    let visits = db.visits.filter((v) => inRange(v.visitDate, filter));
    if (options.doctorId) {
      visits = visits.filter((v) => v.doctorId === options.doctorId);
    }

    const detailed: VisitWithDetails[] = [];
    for (const visit of visits) {
      const patient = db.patients.find((p) => p.id === visit.patientId);
      const doctor = db.doctors.find((d) => d.id === visit.doctorId);
      if (!patient || !doctor) continue;
      if (
        search &&
        !patient.name.toLowerCase().includes(search) &&
        !patient.phone.includes(search)
      ) {
        continue;
      }
      detailed.push({
        ...visit,
        patient,
        doctor,
        products: db.visitProducts.filter((vp) => vp.visitId === visit.id),
      });
    }

    return detailed.sort(
      (a, b) => new Date(b.visitDate).getTime() - new Date(a.visitDate).getTime()
    );
  },

  async getAdminStats(filter: DateRangeFilter): Promise<AdminStats> {
    const visits = await this.listVisits({ filter });
    const totalPatients = new Set(visits.map((v) => v.patientId)).size;
    const totalRevenue = visits.reduce((s, v) => s + v.totalPaid, 0);
    const counts = new Map<string, number>();
    for (const v of visits) {
      counts.set(v.procedureName, (counts.get(v.procedureName) ?? 0) + 1);
    }
    let mostDoneProcedure: string | null = null;
    let mostDoneCount = 0;
    for (const [name, count] of counts) {
      if (count > mostDoneCount) {
        mostDoneProcedure = name;
        mostDoneCount = count;
      }
    }
    return { totalPatients, totalRevenue, mostDoneProcedure, mostDoneCount };
  },

  async createPatient(input: CreatePatientInput): Promise<Patient> {
    const db = await load();
    const patient: Patient = {
      id: generateId(),
      name: input.name.trim(),
      phone: input.phone.trim(),
      cnic: input.cnic.trim(),
      address: input.address.trim(),
      createdAt: new Date().toISOString(),
    };
    db.patients.push(patient);
    await persist(db);
    return patient;
  },

  async listPatients(search?: string): Promise<Patient[]> {
    const db = await load();
    const q = search?.trim().toLowerCase() ?? "";
    let list = [...db.patients];
    if (q) {
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.phone.includes(q) ||
          p.cnic.toLowerCase().includes(q)
      );
    }
    return list.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  },

  async getPatient(id: string): Promise<Patient | null> {
    const db = await load();
    return db.patients.find((p) => p.id === id) ?? null;
  },

  async updatePatient(id: string, input: UpdatePatientInput): Promise<Patient> {
    const db = await load();
    const idx = db.patients.findIndex((p) => p.id === id);
    if (idx < 0) throw new Error("Patient not found");
    if (!isRegisteredToday(db.patients[idx].createdAt)) {
      throw new Error(
        "Patient details can only be updated on the same day they were registered."
      );
    }
    const updated: Patient = {
      ...db.patients[idx],
      name: input.name.trim(),
      phone: input.phone.trim(),
      cnic: input.cnic.trim(),
      address: input.address.trim(),
    };
    db.patients[idx] = updated;
    await persist(db);
    return updated;
  },
};
