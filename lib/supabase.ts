import { createClient } from "@supabase/supabase-js";
import type { ApplicationRecord, ApplicationRepository } from "./pipeline";

export function createSupabaseAdminClient(schema: "public" | "next_auth" = "public") {
  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required.");
  }

  return createClient(supabaseUrl, serviceRoleKey, {
    db: { schema },
    auth: {
      persistSession: false,
    },
  });
}

export class SupabaseApplicationRepository implements ApplicationRepository {
  constructor(
    private readonly userId: string,
    private readonly tableName = process.env.SUPABASE_APPLICATIONS_TABLE ?? "applications"
  ) {}

  async upsert(application: ApplicationRecord): Promise<ApplicationRecord> {
    const supabase = createSupabaseAdminClient();
    if (!application.userId) {
      throw new Error("Application records must include userId.");
    }
    const { data, error } = await supabase
      .from(this.tableName)
      .upsert(application, { onConflict: "userId,gmailMessageId" })
      .select("*")
      .single();

    if (error) {
      throw new Error(`Failed to upsert application: ${error.message}`);
    }

    return data as ApplicationRecord;
  }

  async list(userId: string = this.userId): Promise<ApplicationRecord[]> {
    const supabase = createSupabaseAdminClient();
    const { data, error } = await supabase
      .from(this.tableName)
      .select("*")
      .eq("userId", userId)
      .order("applicationDate", { ascending: false });

    if (error) {
      throw new Error(`Failed to list applications: ${error.message}`);
    }

    return (data ?? []) as ApplicationRecord[];
  }
}