import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getT } from "@/lib/i18n";
import { getCurrentUser } from "@/lib/session";
import { AuthSheet } from "@/components/auth-sheet";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Giriş" };

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) redirect(user.mustChangePassword ? "/change-password" : "/");
  const t = await getT();
  return (
    <AuthSheet title={t("auth.loginTitle")} subtitle={t("auth.loginSubtitle")}>
      <LoginForm />
      <p className="mt-8 text-sm text-muted">{t("auth.inviteOnly")}</p>
    </AuthSheet>
  );
}
