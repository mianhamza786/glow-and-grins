/**
 * Database facade — swap providers by changing env vars.
 * UI and server actions should import ONLY from this module.
 */
import { sampleStore } from "./sample-store";
import { isSupabaseConfigured, supabaseStore } from "./supabase";
import type { DataMode } from "./types";

export type * from "./types";

export function getDataMode(): DataMode {
  return isSupabaseConfigured() ? "supabase" : "sample";
}

export function isSampleMode(): boolean {
  return getDataMode() === "sample";
}

function store() {
  return isSupabaseConfigured() ? supabaseStore : sampleStore;
}

export const db = {
  getMode: getDataMode,
  isSampleMode,
  authenticate: (...args: Parameters<typeof sampleStore.authenticate>) =>
    store().authenticate(...args),
  listDoctors: () => store().listDoctors(),
  createDoctor: (...args: Parameters<typeof sampleStore.createDoctor>) =>
    store().createDoctor(...args),
  updateDoctor: (...args: Parameters<typeof sampleStore.updateDoctor>) =>
    store().updateDoctor(...args),
  deleteDoctor: (...args: Parameters<typeof sampleStore.deleteDoctor>) =>
    store().deleteDoctor(...args),
  listProcedures: () => store().listProcedures(),
  createProcedure: (...args: Parameters<typeof sampleStore.createProcedure>) =>
    store().createProcedure(...args),
  updateProcedure: (...args: Parameters<typeof sampleStore.updateProcedure>) =>
    store().updateProcedure(...args),
  deleteProcedure: (...args: Parameters<typeof sampleStore.deleteProcedure>) =>
    store().deleteProcedure(...args),
  clearAllProcedures: () => store().clearAllProcedures(),
  upsertProceduresFromRateList: (
    ...args: Parameters<typeof sampleStore.upsertProceduresFromRateList>
  ) => store().upsertProceduresFromRateList(...args),
  listProducts: () => store().listProducts(),
  createProduct: (...args: Parameters<typeof sampleStore.createProduct>) =>
    store().createProduct(...args),
  updateProduct: (...args: Parameters<typeof sampleStore.updateProduct>) =>
    store().updateProduct(...args),
  deleteProduct: (...args: Parameters<typeof sampleStore.deleteProduct>) =>
    store().deleteProduct(...args),
  getInventoryStats: () => store().getInventoryStats(),
  createVisit: (...args: Parameters<typeof sampleStore.createVisit>) =>
    store().createVisit(...args),
  getVisit: (...args: Parameters<typeof sampleStore.getVisit>) => store().getVisit(...args),
  listVisits: (...args: Parameters<typeof sampleStore.listVisits>) =>
    store().listVisits(...args),
  getAdminStats: (...args: Parameters<typeof sampleStore.getAdminStats>) =>
    store().getAdminStats(...args),
  listPatients: (...args: Parameters<typeof sampleStore.listPatients>) =>
    store().listPatients(...args),
  getPatient: (...args: Parameters<typeof sampleStore.getPatient>) =>
    store().getPatient(...args),
  updatePatient: (...args: Parameters<typeof sampleStore.updatePatient>) =>
    store().updatePatient(...args),
};
