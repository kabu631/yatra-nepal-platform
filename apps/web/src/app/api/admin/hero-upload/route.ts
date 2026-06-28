import { NextRequest, NextResponse } from 'next/server';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';

const VALID_SLOTS = ['tours', 'flights', 'hotels', 'buses'] as const;
type Slot = (typeof VALID_SLOTS)[number];

async function verifyAdmin(req: NextRequest): Promise<boolean> {
  const auth = req.headers.get('authorization') ?? '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  if (!token) return false;

  try {
    const apiBase = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';
    const res = await fetch(`${apiBase}/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return false;
    const user = await res.json();
    return user?.role === 'ADMIN';
  } catch {
    return false;
  }
}

export async function POST(req: NextRequest) {
  const isAdmin = await verifyAdmin(req);
  if (!isAdmin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const form = await req.formData().catch(() => null);
  if (!form) return NextResponse.json({ error: 'Invalid form data' }, { status: 400 });

  const slot   = form.get('slot') as string;
  const file   = form.get('file') as File | null;

  if (!VALID_SLOTS.includes(slot as Slot)) {
    return NextResponse.json({ error: 'Invalid slot. Must be one of: tours, flights, hotels, buses' }, { status: 400 });
  }
  if (!file || file.size === 0) {
    return NextResponse.json({ error: 'No file provided' }, { status: 400 });
  }
  if (!file.type.startsWith('image/')) {
    return NextResponse.json({ error: 'File must be an image (JPG, PNG, WebP)' }, { status: 400 });
  }
  if (file.size > 5 * 1024 * 1024) {
    return NextResponse.json({ error: 'File must be under 5 MB' }, { status: 400 });
  }

  // Determine extension from mime type
  const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
  const filename = `${slot}.${ext}`;

  const heroDir = path.join(process.cwd(), 'public', 'hero');
  await mkdir(heroDir, { recursive: true });

  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(path.join(heroDir, filename), buffer);

  // If ext isn't jpg, also save as .jpg so the existing img src="/hero/tours.jpg" still works
  if (ext !== 'jpg') {
    await writeFile(path.join(heroDir, `${slot}.jpg`), buffer);
  }

  return NextResponse.json({ ok: true, path: `/hero/${filename}` });
}
