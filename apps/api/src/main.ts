import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import helmet from 'helmet';
import { UPLOADS_DIR } from './common/uploads-dir';
import { corsOrigins } from './common/cors-origins';
import { AppModule } from './app.module';

/**
 * TRUST_PROXY tells Express how many reverse proxies sit in front of the API so
 * req.ip is the visitor's address, not the proxy's. Without it, rate limiting
 * behind nginx/Render/Fly would bucket every visitor into one shared IP.
 * Accepts a hop count ("1"), "true", or an Express preset like "loopback".
 */
function parseTrustProxy(value: string | undefined): boolean | number | string | undefined {
  if (!value) return undefined;
  if (value === 'true') return true;
  if (value === 'false') return false;
  if (/^\d+$/.test(value)) return parseInt(value, 10);
  return value;
}

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.disable('x-powered-by');
  app.enableShutdownHooks();

  const trustProxy = parseTrustProxy(process.env.TRUST_PROXY);
  if (trustProxy !== undefined) app.set('trust proxy', trustProxy);

  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.enableCors({
    origin: corsOrigins(process.env.WEB_ORIGIN, process.env.NODE_ENV === 'production'),
    credentials: true,
  });
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
  );
  // Serve uploaded images at /uploads/*. Files are named by random UUID and never
  // overwritten, so browsers and the Next.js image optimizer can cache them for a year.
  app.useStaticAssets(UPLOADS_DIR, {
    prefix: '/uploads',
    maxAge: '365d',
    immutable: true,
  });
  const port = process.env.PORT ?? 4000;
  await app.listen(port);
  console.log(`API running on http://localhost:${port}`);
}
bootstrap();
