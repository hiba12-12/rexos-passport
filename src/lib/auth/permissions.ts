
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export type UserRole =
  | "customer"
  | "cashier"
  | "admin";

export type UserProfile = {
  id: string;
  full_name: string;
  phone: string | null;
  role: UserRole;
  member_code: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

/* Get authenticated user profile */

export async function getCurrentProfile():
  Promise<UserProfile | null> {

  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return null;
  }

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (
    error ||
    !profile ||
    !profile.is_active
  ) {
    return null;
  }

  return profile as UserProfile;
}

/* Check required role */

export async function requireRole(
  allowedRoles: UserRole[]
) {
  const profile = await getCurrentProfile();

 if (!profile) {
  redirect(
    allowedRoles.includes("customer")
      ? "/login"
      : "/staff/login"
  );
}

  if (!allowedRoles.includes(profile.role)) {
    redirect("/unauthorized");
  }

  return profile;
}
