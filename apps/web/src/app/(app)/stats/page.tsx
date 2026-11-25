import { StatsView } from "@/components/stats-view";
import { requireUser } from "@/lib/session";

/** Data loads client-side so streaks use the browser's local "today". */
export default async function StatsPage() {
  await requireUser();
  return <StatsView />;
}
