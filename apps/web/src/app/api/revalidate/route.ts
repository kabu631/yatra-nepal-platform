import { NextRequest, NextResponse } from 'next/server';
import { revalidateTag, revalidatePath } from 'next/cache';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const { tag, path, secret } = body;

    const REVALIDATE_SECRET = process.env.REVALIDATE_SECRET ?? 'yatra-nepal-revalidate-secret';
    if (secret !== REVALIDATE_SECRET) {
      return NextResponse.json({ message: 'Invalid secret token' }, { status: 401 });
    }

    if (tag) {
      revalidateTag(tag);
    }
    if (path) {
      revalidatePath(path);
    }

    return NextResponse.json({
      revalidated: true,
      tag: tag ?? null,
      path: path ?? null,
      now: Date.now(),
    });
  } catch (error: any) {
    return NextResponse.json({ message: error?.message ?? 'Revalidation failed' }, { status: 500 });
  }
}
