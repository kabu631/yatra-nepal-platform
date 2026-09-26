import { join } from 'path';

/**
 * Root folder for user uploads (product photos, hero images), served at /uploads.
 * Defaults to apps/api/uploads; set UPLOADS_DIR to a mounted volume in production
 * so uploads survive redeploys.
 */
export const UPLOADS_DIR = process.env.UPLOADS_DIR ?? join(__dirname, '..', '..', 'uploads');
