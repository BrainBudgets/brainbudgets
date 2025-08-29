import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { createExpressMiddleware } from '@trpc/server/adapters/express';
import { appRouter, createContext } from './index';

const app = express();
const port = process.env.PORT || 3002;

// CORS middleware
app.use(cors({
  origin: [
    'http://localhost:8081', // Mobile dev server
    'http://localhost:8082', // Mobile dev server (alt port)
    'http://localhost:8083', // Mobile dev server (alt port)
    'http://localhost:8084', // Mobile dev server (alt port)
    'http://localhost:8085', // Mobile dev server (alt port)
    'http://localhost:8086', // Mobile dev server (current port)
    'http://localhost:3000', // Admin portal  
    'http://localhost:3001', // Therapist portal
    'exp://127.0.0.1:8081', // Expo dev
    'exp://127.0.0.1:8086', // Expo dev (current port)
  ],
  credentials: true,
}));

// Create Express-compatible context function
const createExpressContext = ({ req, res }: { req: express.Request; res: express.Response }) => {
  // Adapt Express request/response to Next.js format for compatibility
  const adaptedReq = {
    ...req,
    query: req.query as any,
    cookies: req.cookies || {},
    body: req.body,
    env: process.env,
    headers: req.headers,
  };
  
  const adaptedRes = {
    ...res,
  };
  
  return createContext({ 
    req: adaptedReq as any, 
    res: adaptedRes as any,
    info: {} as any // Add missing info property
  });
};

// tRPC middleware
app.use(
  '/trpc',
  createExpressMiddleware({
    router: appRouter,
    createContext: createExpressContext,
    onError:
      process.env.NODE_ENV === 'development'
        ? ({ path, error }) => {
            console.error(`❌ tRPC failed on ${path ?? '<no-path>'}: ${error.message}`);
          }
        : undefined,
  })
);

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

const server = app.listen(port, () => {
  console.log(`🚀 API Server listening on http://localhost:${port}`);
  console.log(`📱 Mobile app should connect to: http://localhost:${port}/trpc`);
  console.log(`🩺 Health check: http://localhost:${port}/health`);
});

// Keep the process alive
process.on('SIGTERM', () => {
  console.log('SIGTERM signal received: closing HTTP server');
  server.close(() => {
    console.log('HTTP server closed');
  });
});

process.on('SIGINT', () => {
  console.log('SIGINT signal received: closing HTTP server');
  server.close(() => {
    console.log('HTTP server closed');
    process.exit(0);
  });
});