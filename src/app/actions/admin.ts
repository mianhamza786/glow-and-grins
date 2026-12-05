"use server";

import { revalidatePath } from "next/cache";
import { requireSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { parseRateListText } from "@/lib/utils";

async function guard() {
  await requireSession(["admin"]);
}

export async function createProcedureAction(formData: FormData) {
  await guard();
  const name = String(formData.get("name") ?? "").trim();
  const category = String(formData.get("category") ?? "General").trim();
  const price = Number(formData.get("price") ?? 0);
  if (!name || !Number.isFinite(price)) throw new Error("Invalid procedure");
  await db.createProcedure({ name, category: category || "General", price });
  revalidatePath("/admin/procedures");
  revalidatePath("/reception");
}

export async function updateProcedureAction(formData: FormData) {
  await guard();
  const id = String(formData.get("id") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const category = String(formData.get("category") ?? "General").trim();
  const price = Number(formData.get("price") ?? 0);
  await db.updateProcedure(id, { name, category: category || "General", price });
  revalidatePath("/admin/procedures");
  revalidatePath("/reception");
}

export async function deleteProcedureAction(formData: FormData) {
  await guard();
  const id = String(formData.get("id") ?? "");
  await db.deleteProcedure(id);
  revalidatePath("/admin/procedures");
  revalidatePath("/reception");
}

export async function clearAllProceduresAction(): Promise<{ message?: string; error?: string }> {
  await guard();
  try {
    const count = await db.clearAllProcedures();
    revalidatePath("/admin/procedures");
    revalidatePath("/admin/rate-list");
    revalidatePath("/reception");
    return { message: `Removed ${count} procedure(s). You can upload a new rate list PDF.` };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Failed to clear procedures." };
  }
}

export async function createDoctorAction(formData: FormData): Promise<{ error?: string }> {
  await guard();
  try {
    await db.createDoctor({
      name: String(formData.get("name") ?? "").trim(),
      specialty: String(formData.get("specialty") ?? "").trim(),
      phone: String(formData.get("phone") ?? "").trim(),
      username: String(formData.get("username") ?? "").trim(),
      password: String(formData.get("password") ?? ""),
    });
    revalidatePath("/admin/doctors");
    revalidatePath("/reception");
    return {};
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Failed to create doctor" };
  }
}

export async function updateDoctorAction(formData: FormData) {
  await guard();
  const id = String(formData.get("id") ?? "");
  await db.updateDoctor(id, {
    name: String(formData.get("name") ?? "").trim(),
    specialty: String(formData.get("specialty") ?? "").trim(),
    phone: String(formData.get("phone") ?? "").trim(),
  });
  revalidatePath("/admin/doctors");
  revalidatePath("/reception");
}

export async function deleteDoctorAction(formData: FormData) {
  await guard();
  await db.deleteDoctor(String(formData.get("id") ?? ""));
  revalidatePath("/admin/doctors");
  revalidatePath("/reception");
}

export async function createProductAction(formData: FormData) {
  await guard();
  await db.createProduct({
    name: String(formData.get("name") ?? "").trim(),
    quantity: Number(formData.get("quantity") ?? 0),
    buyPrice: Number(formData.get("buyPrice") ?? 0),
    sellPrice: Number(formData.get("sellPrice") ?? 0),
  });
  revalidatePath("/admin/inventory");
  revalidatePath("/reception");
}

export async function updateProductAction(formData: FormData) {
  await guard();
  await db.updateProduct(String(formData.get("id") ?? ""), {
    name: String(formData.get("name") ?? "").trim(),
    quantity: Number(formData.get("quantity") ?? 0),
    buyPrice: Number(formData.get("buyPrice") ?? 0),
    sellPrice: Number(formData.get("sellPrice") ?? 0),
  });
  revalidatePath("/admin/inventory");
  revalidatePath("/reception");
}

export async function deleteProductAction(formData: FormData) {
  await guard();
  await db.deleteProduct(String(formData.get("id") ?? ""));
  revalidatePath("/admin/inventory");
  revalidatePath("/reception");
}

export async function uploadRateListAction(
  formData: FormData
): Promise<{ error?: string; message?: string }> {
  await guard();
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { error: "Please choose a PDF file." };
  }
  if (!file.name.toLowerCase().endsWith(".pdf") && file.type !== "application/pdf") {
    return { error: "Only PDF files are supported." };
  }

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const text = await extractPdfText(buffer);
    const items = parseRateListText(text);
    if (!items.length) {
      return {
        error:
          "No category services found. Use a Glow & Grins rate list PDF with category headings (e.g. MAKEUP & BRIDAL) and lines like Party Makeup Rs. 20,000.",
      };
    }
    // Replace previous list so categories stay clean with the uploaded file
    await db.clearAllProcedures();
    const result = await db.upsertProceduresFromRateList(items, file.name);
    revalidatePath("/admin/procedures");
    revalidatePath("/admin/rate-list");
    revalidatePath("/reception");
    return {
      message: `Imported ${items.length} services across ${result.categories} categories (${result.added} added).`,
    };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Failed to parse PDF." };
  }
}

async function extractPdfText(buffer: Buffer): Promise<string> {
  // Primary parser (fast path)
  try {
    const pdfParseModule = await import("pdf-parse/lib/pdf-parse.js");
    const pdfParse = (pdfParseModule.default ?? pdfParseModule) as (
      buf: Buffer
    ) => Promise<{ text: string }>;
    const parsed = await pdfParse(buffer);
    if (parsed?.text?.trim()) return parsed.text;
  } catch {
    // Fallback below handles malformed xref PDFs seen in some exports
  }

  // Fallback parser for PDFs that throw "bad XRef entry" in pdf-parse
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const loadingTask = pdfjs.getDocument({ data: new Uint8Array(buffer) });
  const doc = await loadingTask.promise;
  const parts: string[] = [];
  for (let pageNo = 1; pageNo <= doc.numPages; pageNo++) {
    const page = await doc.getPage(pageNo);
    const content = await page.getTextContent();
    const line = content.items
      .map((item) => ("str" in item ? String(item.str) : ""))
      .join(" ")
      .replace(/\s+/g, " ")
      .trim();
    if (line) parts.push(line);
  }
  const text = parts.join("\n");
  if (!text.trim()) throw new Error("Could not extract text from this PDF.");
  return text;
}
