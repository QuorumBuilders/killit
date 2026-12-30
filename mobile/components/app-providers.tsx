import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { type PropsWithChildren, useState } from "react";

import { ThemeProvider } from "@/components/theme-provider";
import { SessionProvider } from "@/features/auth/session-provider";

export function AppProviders({ children }: PropsWithChildren) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            retry: 1,
          },
        },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider><SessionProvider>{children}</SessionProvider></ThemeProvider>
    </QueryClientProvider>
  );
}
