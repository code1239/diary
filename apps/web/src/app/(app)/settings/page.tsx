import { SettingsView } from "@/components/settings-view";
import { requireUser } from "@/lib/session";

export default async function SettingsPage() {
  const user = await requireUser();
  return <SettingsView user={user} />;
}
