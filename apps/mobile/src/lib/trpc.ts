import { createTRPCReact } from '@trpc/react-query';
import { createTRPCClient, httpBatchLink } from '@trpc/client';
import type { AppRouter } from '@mental-health/api';
// import SuperJSON from 'superjson';

export const trpc = createTRPCReact<AppRouter>();

const API_URL = process.env.API_URL || 'http://localhost:3002';

export const trpcClient = createTRPCClient<AppRouter>({
  // Temporarily disable transformer to avoid ESM/CommonJS issues
  // transformer: SuperJSON,
  links: [
    httpBatchLink({
      url: `${API_URL}/trpc`,
      headers() {
        // TODO: Add authentication headers when user is logged in
        return {};
      },
    }),
  ],
});