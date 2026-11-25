import type {
  CalendarResponse,
  Entry,
  EntryListResponse,
  EntrySummary,
  StatsResponse,
  User,
} from "@diary/shared";
import { todayISO } from "@diary/shared";
import { useInfiniteQuery, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { api } from "./api";

export type ListFilters = { q?: string; tags: string[]; from?: string; to?: string; moodMin?: number; moodMax?: number };

export function filtersToParams(f: ListFilters) {
  const p = new URLSearchParams();
  if (f.q) p.set("q", f.q);
  if (f.tags.length) p.set("tags", f.tags.join(","));
  if (f.from) p.set("from", f.from);
  if (f.to) p.set("to", f.to);
  if (f.moodMin) p.set("moodMin", String(f.moodMin));
  if (f.moodMax) p.set("moodMax", String(f.moodMax));
  return p;
}

export function useEntries(f: ListFilters) {
  return useInfiniteQuery({
    queryKey: ["entries", f],
    initialPageParam: null as string | null,
    queryFn: ({ pageParam }) => {
      const p = filtersToParams(f);
      if (pageParam) p.set("cursor", pageParam);
      return api<EntryListResponse>(`/entries?${p}`);
    },
    getNextPageParam: (last) => last.nextCursor,
  });
}

export const useEntry = (id: string | null) =>
  useQuery({
    queryKey: ["entry", id],
    enabled: Boolean(id),
    queryFn: () => api<{ entry: Entry }>(`/entries/${id}`).then((r) => r.entry),
  });

export const useTags = () =>
  useQuery({ queryKey: ["tags"], queryFn: () => api<{ tags: { name: string; count: number }[] }>("/tags").then((r) => r.tags) });

export const useCalendar = (month: string) =>
  useQuery({ queryKey: ["calendar", month], queryFn: () => api<CalendarResponse>(`/calendar?month=${month}`) });

export const useDay = (date: string | null) =>
  useQuery({
    queryKey: ["day", date],
    enabled: Boolean(date),
    queryFn: () => api<{ entries: EntrySummary[] }>(`/calendar/day?date=${date}`).then((r) => r.entries),
  });

export const useStats = (range: number) =>
  useQuery({ queryKey: ["stats", range], queryFn: () => api<StatsResponse>(`/stats?today=${todayISO()}&range=${range}`) });

export const useTrash = () =>
  useQuery({ queryKey: ["trash"], queryFn: () => api<{ entries: EntrySummary[] }>("/trash").then((r) => r.entries) });

export const useUsers = () =>
  useQuery({ queryKey: ["users"], queryFn: () => api<{ users: User[] }>("/admin/users").then((r) => r.users) });

/** After any entry change, everything derived from entries is stale. */
export function invalidateEntries(qc: QueryClient) {
  for (const key of ["entries", "entry", "tags", "calendar", "day", "stats", "trash"]) qc.invalidateQueries({ queryKey: [key] });
}

export const useInvalidateEntries = () => {
  const qc = useQueryClient();
  return () => invalidateEntries(qc);
};
