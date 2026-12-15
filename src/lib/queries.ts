/**
 * React Query hooks for our /api routes (owner: Kai). Keys from architecture section 3:
 * ["product", code], ["search", q], ["alternatives", code]. Retries are off globally (main.tsx).
 */
import { useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import type { ProductResponse } from "@shared/contracts";
import { api } from "./api";

export const keys = {
  product: (code: string) => ["product", code] as const,
  search: (q: string) => ["search", q] as const,
  alternatives: (code: string) => ["alternatives", code] as const,
};

export function useProduct(code: string, enabled = true) {
  return useQuery({ queryKey: keys.product(code), queryFn: ({ signal }) => api.product(code, signal), enabled });
}

export function useSearch(q: string | null) {
  return useQuery({
    queryKey: keys.search(q ?? ""),
    queryFn: ({ signal }) => api.search(q as string, signal),
    enabled: q !== null,
  });
}

export function useAlternatives(code: string, enabled: boolean) {
  return useQuery({
    queryKey: keys.alternatives(code),
    queryFn: ({ signal }) => api.alternatives(code, signal),
    enabled,
  });
}

/** Full product for adding or swapping from a list (ADR 003); usually served from cache. */
export function fetchProduct(client: QueryClient, code: string): Promise<ProductResponse> {
  return client.fetchQuery({ queryKey: keys.product(code), queryFn: ({ signal }) => api.product(code, signal) });
}

export function useFetchProduct() {
  const client = useQueryClient();
  return (code: string) => fetchProduct(client, code);
}
