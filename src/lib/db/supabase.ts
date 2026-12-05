import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { generateReceiptNumber, isRegisteredToday, resolveDateRange } from "@/lib/utils";
import type {
  AdminStats,
  AppUser,
  CreateDoctorInput,
  CreateProductInput,
  CreateProcedureInput,
  CreateVisitInput,
  DateRangeFilter,
  Doctor,
  Patient,
  Procedure,
  Product,
  RateListItem,
  SessionUser,
  UpdatePatientInput,
  Visit,
  VisitProduct,
  VisitWithDetails,
} from "./types";

function num(v: unknown): number {
  return typeof v === "number" ? v : Number(v ?? 0);
}

function mapDoctor(row: Record<string, unknown>): Doctor {
  return {
    id: String(row.id),
    name: String(row.name),
    specialty: String(row.specialty ?? ""),
    phone: String(row.phone ?? ""),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function mapProcedure(row: Record<string, unknown>): Procedure {
  return {
    id: String(row.id),
    name: String(row.name),
    category: String(row.category ?? "General"),
    price: num(row.price),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function mapProduct(row: Record<string, unknown>): Product {
  return {
    id: String(row.id),
    name: String(row.name),
    quantity: num(row.quantity),
    buyPrice: num(row.buy_price),
    sellPrice: num(row.sell_price),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function mapPatient(row: Record<string, unknown>): Patient {
  return {
    id: String(row.id),
    name: String(row.name),
    phone: String(row.phone),
    cnic: String(row.cnic ?? ""),
    address: String(row.address ?? ""),
    createdAt: String(row.created_at),
  };
}

function mapVisit(row: Record<string, unknown>): Visit {
  return {
    id: String(row.id),
    receiptNumber: String(row.receipt_number),
    patientId: String(row.patient_id),
    doctorId: String(row.doctor_id),
    procedureId: String(row.procedure_id),
    procedureName: String(row.procedure_name),
    procedurePrice: num(row.procedure_price),
    discount: num(row.discount),
    productsTotal: num(row.products_total),
    originalAmount: num(row.original_amount),
    totalPaid: num(row.total_paid),
    visitDate: String(row.visit_date),
    createdAt: String(row.created_at),
  };
}

function mapVisitProduct(row: Record<string, unknown>): VisitProduct {
  return {
    id: String(row.id),
    visitId: String(row.visit_id),
    productId: row.product_id ? String(row.product_id) : null,
    productName: String(row.product_name),
    unitPrice: num(row.unit_price),
    quantity: num(row.quantity),
    lineTotal: num(row.line_total),
  };
}

function mapUser(row: Record<string, unknown>): AppUser {
  return {
    id: String(row.id),
    username: String(row.username),
    role: row.role as AppUser["role"],
    doctorId: row.doctor_id ? String(row.doctor_id) : null,
    displayName: String(row.display_name ?? ""),
    createdAt: String(row.created_at),
  };
}

let client: SupabaseClient | null = null;

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
  );
}

export function getSupabaseAdmin(): SupabaseClient {
  if (!isSupabaseConfigured()) {
    throw new Error("Supabase is not configured");
  }
  if (!client) {
    client = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      {
        auth: { persistSession: false, autoRefreshToken: false },
      }
    );
  }
  return client;
}

function rangeBounds(filter: DateRangeFilter): { from?: string; to?: string } {
  const range = resolveDateRange(filter);
  if (!range) return {};
  return { from: range.from.toISOString(), to: range.to.toISOString() };
}

export const supabaseStore = {
  mode: "supabase" as const,

  async authenticate(username: string, password: string): Promise<SessionUser | null> {
    const sb = getSupabaseAdmin();
    // Server-only select of password_hash — never expose this via client queries
    const { data, error } = await sb
      .from("app_users")
      .select("id, username, role, doctor_id, display_name, password_hash")
      .eq("username", username.trim().toLowerCase())
      .maybeSingle();

    if (error || !data) return null;
    const ok = await verifyPassword(password, String(data.password_hash));
    if (!ok) return null;

    return {
      id: String(data.id),
      username: String(data.username),
      role: data.role as SessionUser["role"],
      doctorId: data.doctor_id ? String(data.doctor_id) : null,
      displayName: String(data.display_name ?? data.username),
    };
  },

  async listDoctors(): Promise<Doctor[]> {
    const sb = getSupabaseAdmin();
    const { data, error } = await sb.from("doctors").select("*").order("name");
    if (error) throw new Error(error.message);
    return (data ?? []).map((r) => mapDoctor(r as Record<string, unknown>));
  },

  async createDoctor(input: CreateDoctorInput): Promise<{ doctor: Doctor; user: AppUser }> {
    const sb = getSupabaseAdmin();
    const { data: doctorRow, error: dErr } = await sb
      .from("doctors")
      .insert({
        name: input.name.trim(),
        specialty: input.specialty.trim(),
        phone: input.phone.trim(),
      })
      .select("*")
      .single();
    if (dErr) throw new Error(dErr.message);

    const passwordHash = await hashPassword(input.password);
    const { data: userRow, error: uErr } = await sb
      .from("app_users")
      .insert({
        username: input.username.trim().toLowerCase(),
        password_hash: passwordHash,
        role: "doctor",
        doctor_id: doctorRow.id,
        display_name: input.name.trim(),
      })
      .select("id, username, role, doctor_id, display_name, created_at")
      .single();

    if (uErr) {
      await sb.from("doctors").delete().eq("id", doctorRow.id);
      throw new Error(uErr.message);
    }

    return {
      doctor: mapDoctor(doctorRow as Record<string, unknown>),
      user: mapUser(userRow as Record<string, unknown>),
    };
  },

  async updateDoctor(
    id: string,
    data: Partial<Pick<Doctor, "name" | "specialty" | "phone">>
  ): Promise<Doctor> {
    const sb = getSupabaseAdmin();
    const payload: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (data.name !== undefined) payload.name = data.name;
    if (data.specialty !== undefined) payload.specialty = data.specialty;
    if (data.phone !== undefined) payload.phone = data.phone;

    const { data: row, error } = await sb
      .from("doctors")
      .update(payload)
      .eq("id", id)
      .select("*")
      .single();
    if (error) throw new Error(error.message);

    if (data.name) {
      await sb.from("app_users").update({ display_name: data.name }).eq("doctor_id", id);
    }
    return mapDoctor(row as Record<string, unknown>);
  },

  async deleteDoctor(id: string): Promise<void> {
    const sb = getSupabaseAdmin();
    // Cascade removes doctor login via FK
    const { error } = await sb.from("doctors").delete().eq("id", id);
    if (error) throw new Error(error.message);
  },

  async listProcedures(): Promise<Procedure[]> {
    const sb = getSupabaseAdmin();
    const { data, error } = await sb
      .from("procedures")
      .select("*")
      .order("category")
      .order("name");
    if (error) throw new Error(error.message);
    return (data ?? []).map((r) => mapProcedure(r as Record<string, unknown>));
  },

  async createProcedure(input: CreateProcedureInput): Promise<Procedure> {
    const sb = getSupabaseAdmin();
    const { data, error } = await sb
      .from("procedures")
      .insert({
        name: input.name.trim(),
        category: (input.category || "General").trim(),
        price: input.price,
      })
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return mapProcedure(data as Record<string, unknown>);
  },

  async updateProcedure(
    id: string,
    data: Partial<Pick<Procedure, "name" | "price" | "category">>
  ): Promise<Procedure> {
    const sb = getSupabaseAdmin();
    const payload: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (data.name !== undefined) payload.name = data.name;
    if (data.price !== undefined) payload.price = data.price;
    if (data.category !== undefined) payload.category = data.category.trim();
    const { data: row, error } = await sb
      .from("procedures")
      .update(payload)
      .eq("id", id)
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return mapProcedure(row as Record<string, unknown>);
  },

  async deleteProcedure(id: string): Promise<void> {
    const sb = getSupabaseAdmin();
    const { error } = await sb.from("procedures").delete().eq("id", id);
    if (error) throw new Error(error.message);
  },

  async clearAllProcedures(): Promise<number> {
    const sb = getSupabaseAdmin();
    const { data: rows } = await sb.from("procedures").select("id");
    const count = rows?.length ?? 0;
    if (count) {
      const { error } = await sb.from("procedures").delete().neq("id", "00000000-0000-0000-0000-000000000000");
      if (error) throw new Error(error.message);
    }
    return count;
  },

  async upsertProceduresFromRateList(
    items: RateListItem[],
    fileName: string
  ): Promise<{ added: number; updated: number; categories: number }> {
    const sb = getSupabaseAdmin();
    let added = 0;
    let updated = 0;
    const categories = new Set<string>();
    const { data: existingRows, error: existingErr } = await sb
      .from("procedures")
      .select("id,name,category");
    if (existingErr) throw new Error(existingErr.message);

    const existingMap = new Map<string, { id: string }>();
    for (const row of existingRows ?? []) {
      const name = String(row.name ?? "").trim().toLowerCase();
      const category = String(row.category ?? "General").trim().toLowerCase();
      existingMap.set(`${category}::${name}`, { id: String(row.id) });
    }

    for (const item of items) {
      const category = (item.category || "General").trim();
      categories.add(category);
      const key = `${category.toLowerCase()}::${item.name.trim().toLowerCase()}`;
      const existing = existingMap.get(key);

      if (existing) {
        const { error } = await sb
          .from("procedures")
          .update({
            price: item.price,
            category,
            updated_at: new Date().toISOString(),
          })
          .eq("id", existing.id);
        if (error) throw new Error(error.message);
        updated += 1;
      } else {
        const { error } = await sb.from("procedures").insert({
          name: item.name,
          category,
          price: item.price,
        });
        if (error) throw new Error(error.message);
        added += 1;
      }
    }

    await sb.from("rate_lists").insert({
      file_name: fileName,
      procedures_added: added + updated,
    });

    return { added, updated, categories: categories.size };
  },

  async listProducts(): Promise<Product[]> {
    const sb = getSupabaseAdmin();
    const { data, error } = await sb.from("products").select("*").order("name");
    if (error) throw new Error(error.message);
    return (data ?? []).map((r) => mapProduct(r as Record<string, unknown>));
  },

  async createProduct(input: CreateProductInput): Promise<Product> {
    const sb = getSupabaseAdmin();
    const { data, error } = await sb
      .from("products")
      .insert({
        name: input.name.trim(),
        quantity: Math.max(0, Math.floor(input.quantity)),
        buy_price: input.buyPrice,
        sell_price: input.sellPrice,
      })
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return mapProduct(data as Record<string, unknown>);
  },

  async updateProduct(
    id: string,
    data: Partial<Pick<Product, "name" | "quantity" | "buyPrice" | "sellPrice">>
  ): Promise<Product> {
    const sb = getSupabaseAdmin();
    const payload: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (data.name !== undefined) payload.name = data.name;
    if (data.quantity !== undefined) payload.quantity = data.quantity;
    if (data.buyPrice !== undefined) payload.buy_price = data.buyPrice;
    if (data.sellPrice !== undefined) payload.sell_price = data.sellPrice;
    const { data: row, error } = await sb
      .from("products")
      .update(payload)
      .eq("id", id)
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return mapProduct(row as Record<string, unknown>);
  },

  async deleteProduct(id: string): Promise<void> {
    const sb = getSupabaseAdmin();
    const { error } = await sb.from("products").delete().eq("id", id);
    if (error) throw new Error(error.message);
  },

  async getInventoryStats(): Promise<{
    lowStock: Product[];
    soldUnits: number;
    remainingUnits: number;
  }> {
    const sb = getSupabaseAdmin();
    const products = await this.listProducts();
    const lowStock = products.filter((p) => p.quantity <= 5);
    const remainingUnits = products.reduce((s, p) => s + p.quantity, 0);
    const { data: soldRows } = await sb.from("visit_products").select("quantity");
    const soldUnits = (soldRows ?? []).reduce(
      (s, r) => s + num((r as { quantity: number }).quantity),
      0
    );
    return { lowStock, soldUnits, remainingUnits };
  },

  async createVisit(input: CreateVisitInput): Promise<VisitWithDetails> {
    const sb = getSupabaseAdmin();

    const { data: doctorRow, error: doctorErr } = await sb
      .from("doctors")
      .select("*")
      .eq("id", input.doctorId)
      .single();
    if (doctorErr || !doctorRow) throw new Error("Doctor not found");

    const { data: procedureRow, error: procErr } = await sb
      .from("procedures")
      .select("*")
      .eq("id", input.procedureId)
      .single();
    if (procErr || !procedureRow) throw new Error("Procedure not found");

    const doctor = mapDoctor(doctorRow as Record<string, unknown>);
    const procedure = mapProcedure(procedureRow as Record<string, unknown>);

    let patient: Patient;
    if (input.patientId) {
      const existing = await this.getPatient(input.patientId);
      if (!existing) throw new Error("Patient not found");
      patient = existing;
    } else if (input.patient) {
      const { data: patientRow, error: patientErr } = await sb
        .from("patients")
        .insert({
          name: input.patient.name.trim(),
          phone: input.patient.phone.trim(),
          cnic: input.patient.cnic.trim(),
          address: input.patient.address.trim(),
        })
        .select("*")
        .single();
      if (patientErr) throw new Error(patientErr.message);
      patient = mapPatient(patientRow as Record<string, unknown>);
    } else {
      throw new Error("Select an existing patient or enter new patient details.");
    }

    const linePayload: {
      product_id: string;
      product_name: string;
      unit_price: number;
      quantity: number;
      line_total: number;
    }[] = [];
    let productsTotal = 0;

    for (const item of input.products) {
      const { data: productRow, error: pErr } = await sb
        .from("products")
        .select("*")
        .eq("id", item.productId)
        .single();
      if (pErr || !productRow) throw new Error("Product not found");
      const product = mapProduct(productRow as Record<string, unknown>);
      if (product.quantity < item.quantity) {
        throw new Error(`Insufficient stock for ${product.name}`);
      }
      const lineTotal = product.sellPrice * item.quantity;
      productsTotal += lineTotal;
      linePayload.push({
        product_id: product.id,
        product_name: product.name,
        unit_price: product.sellPrice,
        quantity: item.quantity,
        line_total: lineTotal,
      });

      const { error: stockErr } = await sb
        .from("products")
        .update({
          quantity: product.quantity - item.quantity,
          updated_at: new Date().toISOString(),
        })
        .eq("id", product.id)
        .gte("quantity", item.quantity);
      if (stockErr) throw new Error(stockErr.message);
    }

    const discountPercent = Math.min(100, Math.max(0, Number(input.discountPercent) || 0));
    const originalAmount = procedure.price + productsTotal;
    const discount =
      Math.round(((originalAmount * discountPercent) / 100) * 100) / 100;
    const totalPaid = Math.max(0, originalAmount - discount);

    const { data: visitRow, error: visitErr } = await sb
      .from("visits")
      .insert({
        receipt_number: generateReceiptNumber(),
        patient_id: patient.id,
        doctor_id: doctor.id,
        procedure_id: procedure.id,
        procedure_name: procedure.name,
        procedure_price: procedure.price,
        discount,
        products_total: productsTotal,
        original_amount: originalAmount,
        total_paid: totalPaid,
      })
      .select("*")
      .single();
    if (visitErr) throw new Error(visitErr.message);

    const visit = mapVisit(visitRow as Record<string, unknown>);
    let products: VisitProduct[] = [];

    if (linePayload.length) {
      const { data: vpRows, error: vpErr } = await sb
        .from("visit_products")
        .insert(linePayload.map((li) => ({ ...li, visit_id: visit.id })))
        .select("*");
      if (vpErr) throw new Error(vpErr.message);
      products = (vpRows ?? []).map((r) => mapVisitProduct(r as Record<string, unknown>));
    }

    return { ...visit, patient, doctor, products };
  },

  async getVisit(id: string): Promise<VisitWithDetails | null> {
    const sb = getSupabaseAdmin();
    const { data: visitRow, error } = await sb.from("visits").select("*").eq("id", id).maybeSingle();
    if (error) throw new Error(error.message);
    if (!visitRow) return null;

    const visit = mapVisit(visitRow as Record<string, unknown>);
    const [{ data: patientRow }, { data: doctorRow }, { data: productRows }] =
      await Promise.all([
        sb.from("patients").select("*").eq("id", visit.patientId).single(),
        sb.from("doctors").select("*").eq("id", visit.doctorId).single(),
        sb.from("visit_products").select("*").eq("visit_id", visit.id),
      ]);

    if (!patientRow || !doctorRow) return null;
    return {
      ...visit,
      patient: mapPatient(patientRow as Record<string, unknown>),
      doctor: mapDoctor(doctorRow as Record<string, unknown>),
      products: (productRows ?? []).map((r) => mapVisitProduct(r as Record<string, unknown>)),
    };
  },

  async listVisits(options: {
    filter?: DateRangeFilter;
    search?: string;
    doctorId?: string;
  }): Promise<VisitWithDetails[]> {
    const sb = getSupabaseAdmin();
    const filter = options.filter ?? { preset: "all" };
    const bounds = rangeBounds(filter);

    let query = sb.from("visits").select("*").order("visit_date", { ascending: false });
    if (bounds.from) query = query.gte("visit_date", bounds.from);
    if (bounds.to) query = query.lte("visit_date", bounds.to);
    if (options.doctorId) query = query.eq("doctor_id", options.doctorId);

    const { data: visitRows, error } = await query;
    if (error) throw new Error(error.message);
    if (!visitRows?.length) return [];

    const patientIds = [...new Set(visitRows.map((v) => v.patient_id))];
    const doctorIds = [...new Set(visitRows.map((v) => v.doctor_id))];
    const visitIds = visitRows.map((v) => v.id);

    const [{ data: patients }, { data: doctors }, { data: products }] = await Promise.all([
      sb.from("patients").select("*").in("id", patientIds),
      sb.from("doctors").select("*").in("id", doctorIds),
      sb.from("visit_products").select("*").in("visit_id", visitIds),
    ]);

    const patientMap = new Map(
      (patients ?? []).map((p) => [p.id, mapPatient(p as Record<string, unknown>)])
    );
    const doctorMap = new Map(
      (doctors ?? []).map((d) => [d.id, mapDoctor(d as Record<string, unknown>)])
    );
    const productsByVisit = new Map<string, VisitProduct[]>();
    for (const row of products ?? []) {
      const vp = mapVisitProduct(row as Record<string, unknown>);
      const list = productsByVisit.get(vp.visitId) ?? [];
      list.push(vp);
      productsByVisit.set(vp.visitId, list);
    }

    const search = options.search?.trim().toLowerCase() ?? "";
    const result: VisitWithDetails[] = [];

    for (const row of visitRows) {
      const visit = mapVisit(row as Record<string, unknown>);
      const patient = patientMap.get(visit.patientId);
      const doctor = doctorMap.get(visit.doctorId);
      if (!patient || !doctor) continue;
      if (
        search &&
        !patient.name.toLowerCase().includes(search) &&
        !patient.phone.includes(search)
      ) {
        continue;
      }
      result.push({
        ...visit,
        patient,
        doctor,
        products: productsByVisit.get(visit.id) ?? [],
      });
    }

    return result;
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

  async listPatients(search?: string): Promise<Patient[]> {
    const sb = getSupabaseAdmin();
    const { data, error } = await sb
      .from("patients")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    const q = search?.trim().toLowerCase() ?? "";
    let list = (data ?? []).map((r) => mapPatient(r as Record<string, unknown>));
    if (q) {
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.phone.includes(q) ||
          p.cnic.toLowerCase().includes(q)
      );
    }
    return list;
  },

  async getPatient(id: string): Promise<Patient | null> {
    const sb = getSupabaseAdmin();
    const { data, error } = await sb.from("patients").select("*").eq("id", id).maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) return null;
    return mapPatient(data as Record<string, unknown>);
  },

  async updatePatient(id: string, input: UpdatePatientInput): Promise<Patient> {
    const existing = await this.getPatient(id);
    if (!existing) throw new Error("Patient not found");
    if (!isRegisteredToday(existing.createdAt)) {
      throw new Error(
        "Patient details can only be updated on the same day they were registered."
      );
    }
    const sb = getSupabaseAdmin();
    const { data, error } = await sb
      .from("patients")
      .update({
        name: input.name.trim(),
        phone: input.phone.trim(),
        cnic: input.cnic.trim(),
        address: input.address.trim(),
      })
      .eq("id", id)
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return mapPatient(data as Record<string, unknown>);
  },
};
