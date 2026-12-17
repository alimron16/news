"use server";

import { AuthError } from "next-auth";
import { signIn } from "@/lib/auth";
import { loginSchema } from "@/lib/security/sanitize";

export interface LoginState {
  error?: string;
}

export async function loginAdminAction(
  _prevState: LoginState,
  formData: FormData
): Promise<LoginState> {
  const parsed = loginSchema.safeParse({
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
  });

  if (!parsed.success) {
    return { error: "Masukkan email dan password yang valid." };
  }

  const callbackUrl = String(formData.get("callbackUrl") ?? "/admin");
  const safeRedirect =
    callbackUrl.startsWith("/admin") && !callbackUrl.startsWith("//")
      ? callbackUrl
      : "/admin";

  try {
    await signIn("credentials", {
      email: parsed.data.email,
      password: parsed.data.password,
      redirectTo: safeRedirect,
    });
    return {};
  } catch (error) {
    if (error instanceof AuthError) {
      if (error.type === "CredentialsSignin") {
        return { error: "Email/password salah atau akun admin dinonaktifkan." };
      }
      return { error: "Gagal melakukan autentikasi. Silakan coba lagi." };
    }
    // Re-throw NEXT_REDIRECT so Next.js performs the redirect
    throw error;
  }
}
