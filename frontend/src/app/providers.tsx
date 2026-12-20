"use client";

import { QueryClientProvider } from "@tanstack/react-query";
import { useAuthStore, useLocalCartStore, useOrderContextStore } from "@/store";
import { useEffect, useState, type ReactNode } from "react";

import { createQueryClient } from "@/lib/query-client";

export function AppProviders({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => createQueryClient());

  useEffect(() => {
    useAuthStore.persist.rehydrate();
    useLocalCartStore.persist.rehydrate();
    useOrderContextStore.persist.rehydrate();
    return useAuthStore.subscribe((state, previous) => {
      if (state.user?.id === previous.user?.id) return;
      queryClient.clear();
      if (previous.user) {
        useLocalCartStore.getState().clear();
        useOrderContextStore.getState().reset();
      }
    });
  }, [queryClient]);

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
