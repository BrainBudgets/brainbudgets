import { createNextApiHandler } from "@trpc/server/adapters/next";
import { appRouter, createContext } from "@mental-health/api";
import { NextApiRequest, NextApiResponse } from "next";

// Enable CORS for the mobile app
function enableCors(req: NextApiRequest, res: NextApiResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  
  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return true;
  }
  return false;
}

const handler = createNextApiHandler({
  router: appRouter,
  createContext,
  // Temporarily remove transformer to avoid ESM/CommonJS issues
  transformer: undefined,
  onError:
    process.env.NODE_ENV === "development"
      ? ({ path, error }) => {
          console.error(
            `❌ tRPC failed on ${path ?? "<no-path>"}: ${error.message}`,
          );
        }
      : undefined,
});

export default function apiHandler(req: NextApiRequest, res: NextApiResponse) {
  if (enableCors(req, res)) {
    return; // Early return for OPTIONS requests
  }
  return handler(req, res);
}