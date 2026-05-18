import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.104.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface EmployeePayload {
  name: string;
  employee_code: string;
  email: string;
  role: "Admin" | "Employee";
  status: "Active" | "Inactive";
}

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

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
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
      return json({ error: "Unauthorized" }, 401);
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey);
    const { data: adminProfile, error: adminError } = await adminClient
      .from("profiles")
      .select("role,status")
      .eq("user_id", user.id)
      .single();

    if (adminError || adminProfile?.role !== "Admin" || adminProfile?.status !== "Active") {
      return json({ error: "Admin access required" }, 403);
    }

    const body = await req.json();
    const action = body.action as string;

    if (action === "create") {
      const employee = body.employee as EmployeePayload;
      const password = String(body.password || "");

      if (!employee?.email || !employee?.employee_code || !employee?.name || password.length < 6) {
        return json({ error: "Name, email, employee code, and a 6+ character password are required." }, 400);
      }

      const { data: authUser, error: authError } = await adminClient.auth.admin.createUser({
        email: employee.email.toLowerCase(),
        password,
        email_confirm: true,
        user_metadata: {
          name: employee.name,
          employee_code: employee.employee_code,
        },
      });

      if (authError) throw authError;

      const { data: profile, error: profileError } = await adminClient
        .from("profiles")
        .upsert(
          {
            user_id: authUser.user.id,
            name: employee.name,
            employee_code: employee.employee_code,
            email: employee.email.toLowerCase(),
            role: employee.role,
            status: employee.status,
          },
          { onConflict: "user_id" },
        )
        .select("*")
        .single();

      if (profileError) throw profileError;
      return json({ profile });
    }

    if (action === "update-password") {
      const authUserId = body.authUserId as string | undefined;
      const password = String(body.password || "");

      if (!authUserId || password.length < 6) {
        return json({ error: "Auth user ID and a 6+ character password are required." }, 400);
      }

      const { error: updateError } = await adminClient.auth.admin.updateUserById(authUserId, {
        password,
      });

      if (updateError) throw updateError;
      return json({ ok: true });
    }

    if (action === "delete") {
      const employeeId = body.employeeId as string | undefined;
      const authUserId = body.authUserId as string | undefined;

      if (employeeId) {
        const { error: profileError } = await adminClient
          .from("profiles")
          .delete()
          .eq("id", employeeId);

        if (profileError) throw profileError;
      }

      if (authUserId) {
        const { error: authError } = await adminClient.auth.admin.deleteUser(authUserId);
        if (authError) throw authError;
      }

      return json({ ok: true });
    }

    return json({ error: "Unsupported action" }, 400);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unexpected server error";
    return json({ error: message }, 500);
  }
});
