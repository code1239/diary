import { UsersAdmin } from "@/components/users-admin";
import { requireAdmin } from "@/lib/session";
import { listUsers } from "@/lib/users";

export default async function UsersPage() {
  const me = await requireAdmin();
  return <UsersAdmin meId={me.id} initial={await listUsers()} />;
}
