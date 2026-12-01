import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import type { IncomingMessage, ServerResponse } from 'node:http';
import kramaHandler from './api/krama';
import sujalaHandler from './api/sujala';
import agmarknetHandler from './api/agmarknet';

function localServerlessPlugin(): Plugin {
  return {
    name: 'kisan-pulse-local-api',
    configureServer(server) {
      server.middlewares.use(async (req: IncomingMessage, res: ServerResponse, next) => {
        if (!req.url?.startsWith('/api/')) return next();

        const url = new URL(req.url, 'http://localhost');
        const query: Record<string, string> = {};
        url.searchParams.forEach((v, k) => {
          query[k] = v;
        });

        const fakeReq = { query, method: req.method, url: req.url } as unknown as Parameters<
          typeof kramaHandler
        >[0];

        const fakeRes = {
          setHeader: (k: string, v: string) => res.setHeader(k, v),
          status: (code: number) => {
            res.statusCode = code;
            return fakeRes;
          },
          json: (body: unknown) => {
            if (!res.headersSent) {
              res.setHeader('Content-Type', 'application/json');
            }
            res.end(JSON.stringify(body));
            return fakeRes;
          },
        } as unknown as Parameters<typeof kramaHandler>[1];

        try {
          if (url.pathname === '/api/krama') {
            await kramaHandler(fakeReq, fakeRes);
            return;
          }
          if (url.pathname === '/api/sujala') {
            await sujalaHandler(fakeReq, fakeRes);
            return;
          }
          if (url.pathname === '/api/agmarknet') {
            await agmarknetHandler(fakeReq, fakeRes);
            return;
          }
          res.statusCode = 404;
          res.end(JSON.stringify({ ok: false, error: 'Unknown API route' }));
        } catch (err) {
          res.statusCode = 500;
          res.end(
            JSON.stringify({
              ok: false,
              error: err instanceof Error ? err.message : 'Local API error',
            })
          );
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), localServerlessPlugin()],
});
