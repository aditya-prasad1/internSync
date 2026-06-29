import type { ApplicationRecord } from "./pipeline";
import { SupabaseApplicationRepository } from "./supabase";

const repository = (userId: string) => new SupabaseApplicationRepository(userId);

export async function getApplications(userId: string): Promise<ApplicationRecord[]> {
  return repository(userId).list(userId);
}