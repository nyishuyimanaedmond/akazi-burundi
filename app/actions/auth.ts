"use server";

import { createClient } from "../../utils/supabase/server";

export async function inscrireUtilisateur(formData: {
  fullName: string;
  email: string;
  phone: string;
  city: string;
  role: string;
  password: string;
}) {
  const supabase = await createClient();

  const { data, error } = await supabase.auth.signUp({
    email: formData.email,
    password: formData.password,
    options: {
      data: {
        full_name: formData.fullName,
        phone: formData.phone,
        city: formData.city,
        role: formData.role,
      },
    },
  });

  if (error) {
    return { error: error.message };
  }

  return { user: data.user, session: data.session };
}

export async function connecterUtilisateur(email: string, password: string) {
  const supabase = await createClient();

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    return { error: error.message };
  }

  if (!data.user) {
    return { error: "Utilisateur introuvable." };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", data.user.id)
    .maybeSingle();

  return { role: profile?.role ?? "candidat" };
}