import { redirect } from "next/navigation";
import { getT } from "@/lib/i18n";
import { getCurrentUser } from "@/lib/session";
import { AuthSheet } from "@/components/auth-sheet";
import { ChangePasswordForm } from "@/components/change-password-form";

export default async function ChangePasswordPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const t = await getT();
  return (
    <AuthSheet
      title={t("auth.changePasswordTitle")}
      subtitle={user.mustChangePassword ? t("auth.mustChangePassword") : undefined}
    >
      <ChangePasswordForm redirectTo="/" />
    </AuthSheet>
  );
}
