/** App providers (owner: Kai): React Query, Motion, live region, toast, basket. Shared by main.tsx and tests. */
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";
import type { BasketItem } from "@shared/model";
import { AnnouncerProvider } from "@/lib/announcer";
import { ToastProvider } from "@/lib/toast";
import { BasketProvider } from "@/features/basket/BasketProvider";

/**
 * Server state: no automatic retries (the function already retries Open Food Facts, and extra calls
 * cost rate limit budget), no refetch on focus, 5 minute freshness.
 */
export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, refetchOnWindowFocus: false, staleTime: 5 * 60_000, gcTime: 30 * 60_000 },
    },
  });
}

export function AppProviders({
  client,
  children,
  initialBasket,
}: {
  client: QueryClient;
  children: ReactNode;
  initialBasket?: BasketItem[];
}) {
  return (
    <QueryClientProvider client={client}>
      <MotionConfig reducedMotion="user">
        <AnnouncerProvider>
          <ToastProvider>
            <BasketProvider initialItems={initialBasket}>{children}</BasketProvider>
          </ToastProvider>
        </AnnouncerProvider>
      </MotionConfig>
    </QueryClientProvider>
  );
}
