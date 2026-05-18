import "@supabase/functions-js/edge-runtime.d.ts";
import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { createClient, type SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2.104.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

interface EmployeePayload {
  name: string;
  employee_code: string;
  email: string;
  role: "Admin" | "Employee";
  status: "Active" | "Inactive";
}

type AdminClient = SupabaseClient<any, "public", any>;

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function requireEnv(name: string) {
  const value = Deno.env.get(name);
  if (!value) throw new Error(`${name} is not configured`);
  return value;
}

function toEmployeePayload(input: unknown): EmployeePayload {
  const raw = (input || {}) as Partial<EmployeePayload>;
  const employee = {
    name: String(raw.name || "").trim(),
    employee_code: String(raw.employee_code || "").trim(),
    email: String(raw.email || "").trim().toLowerCase(),
    role: raw.role === "Admin" ? "Admin" : "Employee",
    status: raw.status === "Inactive" ? "Inactive" : "Active",
  } satisfies EmployeePayload;

  if (!employee.name || !employee.employee_code || !employee.email) {
    throw new Error("Name, email, and employee code are required.");
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(employee.email)) {
    throw new Error("Please enter a valid employee email address.");
  }

  return employee;
}

function authAttributes(employee: EmployeePayload, password?: string) {
  return {
    email: employee.email,
    email_confirm: true,
    user_metadata: {
      name: employee.name,
      employee_code: employee.employee_code,
    },
    ...(password ? { password } : {}),
  };
}

async function getAdminClient(req: Request) {
  const supabaseUrl = requireEnv("SUPABASE_URL");
  const anonKey = requireEnv("SUPABASE_ANON_KEY");
  const serviceRoleKey = requireEnv("SUPABASE_SERVICE_ROLE_KEY");
  const authorization = req.headers.get("Authorization") ?? "";

  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authorization } },
  });

  const {
    data: { user },
    error: userError,
  } = await userClient.auth.getUser();

  if (userError || !user) {
    return { response: json({ error: "Unauthorized" }, 401) };
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey);
  const { data: adminProfile, error: adminError } = await adminClient
    .from("profiles")
    .select("role,status")
    .eq("user_id", user.id)
    .single();

  if (adminError || adminProfile?.role !== "Admin" || adminProfile?.status !== "Active") {
    return { response: json({ error: "Admin access required" }, 403) };
  }

  return { adminClient };
}

async function createEmployee(adminClient: AdminClient, body: Record<string, unknown>) {
  const employee = toEmployeePayload(body.employee);
  const password = String(body.password || "");

  if (password.length < 6) {
    return json({ error: "Initial password must be at least 6 characters." }, 400);
  }

  const { data: authUser, error: authError } = await adminClient.auth.admin.createUser(
    authAttributes(employee, password),
  );

  if (authError) throw authError;
  if (!authUser.user) throw new Error("Unable to create the authentication user.");

  const { data: profile, error: profileError } = await adminClient
    .from("profiles")
    .upsert(
      {
        user_id: authUser.user.id,
        ...employee,
      },
      { onConflict: "user_id" },
    )
    .select("*")
    .single();

  if (profileError) throw profileError;
  return json({ profile });
}

async function updateEmployee(adminClient: AdminClient, body: Record<string, unknown>) {
  const employeeId = String(body.employeeId || "");
  const suppliedAuthUserId = body.authUserId ? String(body.authUserId) : "";
  const password = String(body.password || "");
  const employee = toEmployeePayload(body.employee);

  if (!employeeId) {
    return json({ error: "Employee profile ID is required." }, 400);
  }

  if (password && password.length < 6) {
    return json({ error: "New password must be at least 6 characters." }, 400);
  }

  const { data: existingProfile, error: fetchError } = await adminClient
    .from("profiles")
    .select("id,user_id")
    .eq("id", employeeId)
    .maybeSingle();

  if (fetchError) throw fetchError;
  if (!existingProfile) return json({ error: "Employee profile not found." }, 404);

  const authUserId = suppliedAuthUserId || existingProfile.user_id;

  if (authUserId) {
    const { error: updateAuthError } = await adminClient.auth.admin.updateUserById(
      authUserId,
      authAttributes(employee, password || undefined),
    );

    if (updateAuthError) throw updateAuthError;
  } else if (password) {
    return json(
      {
        error:
          "This employee profile is not linked to an auth user. Create a new employee with an initial password, or link the profile in Supabase first.",
      },
      400,
    );
  }

  const { data: profile, error: profileError } = await adminClient
    .from("profiles")
    .update(employee)
    .eq("id", employeeId)
    .select("*")
    .single();

  if (profileError) throw profileError;
  return json({ profile });
}

async function updatePassword(adminClient: AdminClient, body: Record<string, unknown>) {
  const authUserId = String(body.authUserId || "");
  const password = String(body.password || "");

  if (!authUserId || password.length < 6) {
    return json({ error: "Auth user ID and a 6+ character password are required." }, 400);
  }

  const { error } = await adminClient.auth.admin.updateUserById(authUserId, { password });
  if (error) throw error;
  return json({ ok: true });
}

async function deleteEmployee(adminClient: AdminClient, body: Record<string, unknown>) {
  const employeeId = body.employeeId ? String(body.employeeId) : "";
  let authUserId = body.authUserId ? String(body.authUserId) : "";

  if (!employeeId && !authUserId) {
    return json({ error: "Employee profile ID or auth user ID is required." }, 400);
  }

  if (employeeId && !authUserId) {
    const { data: profile, error: fetchError } = await adminClient
      .from("profiles")
      .select("user_id")
      .eq("id", employeeId)
      .maybeSingle();

    if (fetchError) throw fetchError;
    authUserId = profile?.user_id || "";
  }

  if (authUserId) {
    const { error: authError } = await adminClient.auth.admin.deleteUser(authUserId);
    if (authError) throw authError;
  }

  if (employeeId) {
    const { error: profileError } = await adminClient
      .from("profiles")
      .delete()
      .eq("id", employeeId);

    if (profileError) throw profileError;
  }

  return json({ ok: true });
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return json({ error: "Method not allowed" }, 405);
  }

  try {
    const { adminClient, response } = await getAdminClient(req);
    if (response) return response;
    if (!adminClient) return json({ error: "Admin client unavailable" }, 500);

    const body = (await req.json()) as Record<string, unknown>;
    const action = String(body.action || "");

    if (action === "create") return await createEmployee(adminClient, body);
    if (action === "update") return await updateEmployee(adminClient, body);
    if (action === "update-password") return await updatePassword(adminClient, body);
    if (action === "delete") return await deleteEmployee(adminClient, body);

    return json({ error: "Unsupported action" }, 400);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unexpected server error";
    return json({ error: message }, 500);
  }
});
