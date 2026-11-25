import { TrashList } from "@/components/trash-list";
import { listTrash } from "@/lib/entries";
import { requireUser } from "@/lib/session";

export default async function TrashPage() {
  const user = await requireUser();
  return <TrashList initial={await listTrash(user.id)} />;
}
