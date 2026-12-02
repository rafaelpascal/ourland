import type { NestExpressApplication } from '@nestjs/platform-express';
import type { NextFunction, Request, Response } from 'express';
import { existsSync } from 'node:fs';
import { extname, join } from 'node:path';

export function configureFrontend(
  app: NestExpressApplication,
  publicDirectory = join(__dirname, '..', 'public'),
): void {
  if (!existsSync(join(publicDirectory, 'index.html'))) return;

  app.useStaticAssets(publicDirectory, { index: false });
  // React Router pages need index.html; API requests must reach Nest's routes.
  app.use((request: Request, response: Response, next: NextFunction) => {
    const isApi = request.path === '/api' || request.path.startsWith('/api/');
    if (request.method === 'GET' && !isApi && !extname(request.path) && request.accepts('html')) {
      response.sendFile(join(publicDirectory, 'index.html'));
      return;
    }
    next();
  });
}
