'use client';

import { useEffect, useRef, useState } from 'react';
import { uploadsApi, ApiError } from '@/lib/api';
import { Icon } from './ui';

type ImagesUpdate = string[] | ((prev: string[]) => string[]);

interface Props {
  images: string[];
  /** Accepts a value or an updater, so parallel uploads never overwrite each other. */
  onChange: (next: ImagesUpdate) => void;
  token: string;
  max?: number;
}

interface PendingUpload {
  id: string;
  name: string;
  preview: string;
  status: 'working' | 'error';
  error?: string;
  file: File;
}

const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // the API's limit
const MAX_SOURCE_BYTES = 40 * 1024 * 1024; // what we're willing to shrink in the browser
const MAX_EDGE = 2400; // px — plenty for full-width heroes on retina screens
const PARALLEL = 3;
const TILE_DRAG_TYPE = 'application/x-yatra-image-index';

/**
 * Shrink large photos in the browser before upload: phone pictures are often
 * 4000px+ and 5–12 MB. Keeps GIFs (animation) and already-small files as-is.
 */
export async function prepareImage(file: File, maxEdge = MAX_EDGE): Promise<File> {
  if (file.type === 'image/gif') return file;
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    return file; // let the server judge it
  }
  const longest = Math.max(bitmap.width, bitmap.height);
  if (longest <= maxEdge && file.size <= 1.5 * 1024 * 1024) {
    bitmap.close();
    return file;
  }
  const scale = Math.min(1, maxEdge / longest);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    bitmap.close();
    return file;
  }
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const encode = (type: string, quality: number) =>
    new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));

  let blob = await encode('image/webp', 0.84);
  let type = 'image/webp';
  if (!blob || blob.type !== 'image/webp') {
    // Older Safari can't encode WebP — fall back to JPEG on a white background.
    ctx.globalCompositeOperation = 'destination-over';
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    blob = await encode('image/jpeg', 0.86);
    type = 'image/jpeg';
  }
  if (!blob || blob.size >= file.size) return file;
  const base = file.name.replace(/\.[^.]+$/, '') || 'photo';
  return new File([blob], `${base}.${type === 'image/webp' ? 'webp' : 'jpg'}`, { type });
}

function readableSize(bytes: number) {
  return bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.round(bytes / 1024)} KB`;
}

export default function ImageManager({ images, onChange, token, max = 24 }: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<PendingUpload[]>([]);
  const [notice, setNotice] = useState('');
  const [urlInput, setUrlInput] = useState('');
  const [urlErr, setUrlErr] = useState('');
  const [dropActive, setDropActive] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);
  const [broken, setBroken] = useState<Set<string>>(new Set());

  // Free preview object URLs when the component goes away.
  const previews = useRef(new Set<string>());
  useEffect(() => {
    const urls = previews.current;
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, []);

  const slotsLeft = max - images.length - pending.filter((p) => p.status === 'working').length;

  async function uploadOne(item: PendingUpload) {
    try {
      const prepared = await prepareImage(item.file);
      if (prepared.size > MAX_UPLOAD_BYTES) {
        throw new Error(`Still ${readableSize(prepared.size)} after compression — the limit is 5 MB.`);
      }
      const { url } = await uploadsApi.uploadImage(prepared, token);
      onChange((prev) => (prev.includes(url) ? prev : [...prev, url]));
      setPending((list) => list.filter((p) => p.id !== item.id));
      URL.revokeObjectURL(item.preview);
      previews.current.delete(item.preview);
    } catch (e) {
      const message = e instanceof ApiError || e instanceof Error ? e.message : 'Upload failed';
      setPending((list) => list.map((p) => (p.id === item.id ? { ...p, status: 'error', error: message } : p)));
    }
  }

  async function runQueue(items: PendingUpload[]) {
    const queue = [...items];
    const worker = async () => {
      for (let next = queue.shift(); next; next = queue.shift()) await uploadOne(next);
    };
    await Promise.all(Array.from({ length: Math.min(PARALLEL, queue.length) }, worker));
  }

  function addFiles(list: FileList | File[]) {
    setNotice('');
    const files = Array.from(list);
    const rejected = files.filter((f) => !ACCEPTED.includes(f.type) || f.size > MAX_SOURCE_BYTES);
    let usable = files.filter((f) => !rejected.includes(f));
    const messages: string[] = [];
    if (rejected.length) messages.push(`${rejected.length} file(s) skipped — use JPEG, PNG, WebP or GIF under 40 MB.`);
    if (usable.length > slotsLeft) {
      messages.push(`Only ${Math.max(0, slotsLeft)} more photo(s) fit — the gallery holds ${max}.`);
      usable = usable.slice(0, Math.max(0, slotsLeft));
    }
    if (messages.length) setNotice(messages.join(' '));
    if (!usable.length) return;

    const items: PendingUpload[] = usable.map((file) => {
      const preview = URL.createObjectURL(file);
      previews.current.add(preview);
      return { id: `${Date.now()}-${Math.random().toString(36).slice(2)}`, name: file.name, preview, status: 'working', file };
    });
    setPending((list) => [...list, ...items]);
    void runQueue(items);
  }

  function retry(item: PendingUpload) {
    const again = { ...item, status: 'working' as const, error: undefined };
    setPending((list) => list.map((p) => (p.id === item.id ? again : p)));
    void uploadOne(again);
  }

  function dismiss(item: PendingUpload) {
    setPending((list) => list.filter((p) => p.id !== item.id));
    URL.revokeObjectURL(item.preview);
    previews.current.delete(item.preview);
  }

  function addUrl() {
    const url = urlInput.trim();
    if (!url) return;
    let parsed: URL;
    try {
      parsed = new URL(url);
    } catch {
      return setUrlErr('That doesn’t look like a web address.');
    }
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return setUrlErr('Use an http(s) image address.');
    if (images.includes(url)) return setUrlErr('That photo is already in the gallery.');
    if (images.length >= max) return setUrlErr(`The gallery holds ${max} photos.`);
    onChange((prev) => [...prev, url]);
    setUrlInput('');
    setUrlErr('');
  }

  function move(from: number, to: number) {
    if (from === to || to < 0 || to >= images.length) return;
    onChange((prev) => {
      const next = [...prev];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      return next;
    });
  }

  function remove(index: number) {
    onChange((prev) => prev.filter((_, i) => i !== index));
  }

  const isFileDrag = (e: React.DragEvent) => Array.from(e.dataTransfer.types).includes('Files');

  return (
    <div className="space-y-4">
      {/* Drop zone */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => fileRef.current?.click()}
        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), fileRef.current?.click())}
        onDragOver={(e) => {
          if (!isFileDrag(e)) return;
          e.preventDefault();
          setDropActive(true);
        }}
        onDragLeave={() => setDropActive(false)}
        onDrop={(e) => {
          if (!isFileDrag(e)) return;
          e.preventDefault();
          setDropActive(false);
          addFiles(e.dataTransfer.files);
        }}
        aria-label="Upload photos"
        className={`flex cursor-pointer flex-col items-center justify-center gap-2 border-2 border-dashed px-6 py-8 text-center transition-colors ${
          dropActive ? 'border-brand-500 bg-brand-50' : 'border-sand-300 bg-sand-50 hover:border-brand-500 hover:bg-white'
        } ${slotsLeft <= 0 ? 'pointer-events-none opacity-50' : ''}`}
      >
        <input
          ref={fileRef}
          type="file"
          accept={ACCEPTED.join(',')}
          multiple
          className="hidden"
          onChange={(e) => {
            if (e.target.files?.length) addFiles(e.target.files);
            e.target.value = '';
          }}
        />
        <span className="flex h-11 w-11 items-center justify-center bg-white text-brand-500 shadow-card">
          <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 16V4m0 0l-4 4m4-4l4 4M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2" />
          </svg>
        </span>
        <p className="text-sm font-extrabold text-navy-800">
          Drop photos here or <span className="text-brand-600 underline underline-offset-2">browse</span>
        </p>
        <p className="text-xs text-navy-800/50">
          Select several at once · JPEG, PNG, WebP or GIF · large photos are resized automatically
        </p>
      </div>

      {notice && <p className="border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800">{notice}</p>}

      {/* Gallery */}
      {(images.length > 0 || pending.length > 0) && (
        <div>
          <div className="mb-2 flex items-center justify-between text-[11px] font-bold text-navy-800/55">
            <span>
              {images.length} of {max} photos
              {pending.some((p) => p.status === 'working') && ` · uploading ${pending.filter((p) => p.status === 'working').length}…`}
            </span>
            <span className="hidden sm:inline">Drag to reorder · the first photo is the cover</span>
          </div>
          <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {images.map((url, i) => {
              const cover = i === 0;
              return (
                <li
                  key={url}
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData(TILE_DRAG_TYPE, String(i));
                    e.dataTransfer.effectAllowed = 'move';
                    setDragIndex(i);
                  }}
                  onDragEnd={() => {
                    setDragIndex(null);
                    setOverIndex(null);
                  }}
                  onDragOver={(e) => {
                    if (!Array.from(e.dataTransfer.types).includes(TILE_DRAG_TYPE)) return;
                    e.preventDefault();
                    setOverIndex(i);
                  }}
                  onDrop={(e) => {
                    const from = Number(e.dataTransfer.getData(TILE_DRAG_TYPE));
                    if (Number.isNaN(from)) return;
                    e.preventDefault();
                    move(from, i);
                    setDragIndex(null);
                    setOverIndex(null);
                  }}
                  className={`group relative aspect-square cursor-grab overflow-hidden bg-sand-100 active:cursor-grabbing ${
                    cover ? 'col-span-2 row-span-2' : ''
                  } ${overIndex === i && dragIndex !== i ? 'outline-2 outline-offset-2 outline-brand-500' : ''} ${dragIndex === i ? 'opacity-40' : ''}`}
                >
                  {broken.has(url) ? (
                    <div className="flex h-full flex-col items-center justify-center gap-1 p-2 text-center text-[11px] font-semibold text-navy-800/45">
                      <Icon name="eyeOff" className="h-5 w-5" />
                      Can’t load this image
                    </div>
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={url}
                      alt={`Photo ${i + 1}`}
                      loading="lazy"
                      draggable={false}
                      onError={() => setBroken((b) => new Set(b).add(url))}
                      className="h-full w-full object-cover"
                    />
                  )}

                  <span
                    className={`absolute left-2 top-2 px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.12em] ${
                      cover ? 'bg-brand-500 text-white' : 'bg-navy-950/60 text-white'
                    }`}
                  >
                    {cover ? 'Cover' : i + 1}
                  </span>

                  <button
                    type="button"
                    onClick={() => remove(i)}
                    aria-label={`Remove photo ${i + 1}`}
                    title="Remove"
                    className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center bg-navy-950/70 text-white opacity-0 transition-opacity hover:bg-red-600 focus-visible:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100"
                  >
                    <svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2.4} aria-hidden="true">
                      <path d="M5 5l10 10M15 5L5 15" />
                    </svg>
                  </button>

                  <div className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-1 bg-gradient-to-t from-navy-950/80 to-transparent p-1.5 pt-6 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100 [@media(hover:none)]:opacity-100">
                    <button
                      type="button"
                      onClick={() => move(i, i - 1)}
                      disabled={i === 0}
                      aria-label={`Move photo ${i + 1} earlier`}
                      title="Move earlier"
                      className="flex h-7 w-7 items-center justify-center bg-white/95 text-base font-bold leading-none text-navy-800 hover:bg-white disabled:opacity-30"
                    >
                      ‹
                    </button>
                    {!cover && (
                      <button
                        type="button"
                        onClick={() => move(i, 0)}
                        aria-label={`Make photo ${i + 1} the cover`}
                        title="Make cover"
                        className="flex h-7 w-7 items-center justify-center bg-brand-500 text-white hover:bg-brand-600"
                      >
                        <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                          <path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6-4.5-4.2 6.1-.7L12 3z" />
                        </svg>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => move(i, i + 1)}
                      disabled={i === images.length - 1}
                      aria-label={`Move photo ${i + 1} later`}
                      title="Move later"
                      className="flex h-7 w-7 items-center justify-center bg-white/95 text-base font-bold leading-none text-navy-800 hover:bg-white disabled:opacity-30"
                    >
                      ›
                    </button>
                  </div>
                </li>
              );
            })}

            {pending.map((p) => (
              <li key={p.id} className="relative aspect-square overflow-hidden bg-sand-100">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.preview} alt="" className={`h-full w-full object-cover ${p.status === 'working' ? 'opacity-50 blur-[1px]' : 'opacity-30'}`} />
                {p.status === 'working' ? (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2">
                    <span className="h-6 w-6 animate-spin rounded-full border-[3px] border-white/40 border-t-brand-500" />
                    <span className="bg-white/90 px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.1em] text-navy-800">Uploading</span>
                  </div>
                ) : (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-red-50/80 p-2 text-center">
                    <p className="line-clamp-3 text-[10px] font-bold leading-snug text-red-800">{p.error}</p>
                    <div className="flex gap-1">
                      <button type="button" onClick={() => retry(p)} className="bg-navy-800 px-2 py-1 text-[10px] font-extrabold uppercase text-white">
                        Retry
                      </button>
                      <button type="button" onClick={() => dismiss(p)} className="bg-white px-2 py-1 text-[10px] font-extrabold uppercase text-navy-800">
                        Dismiss
                      </button>
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Add by address */}
      <div>
        <div className="flex gap-2">
          <input
            type="url"
            value={urlInput}
            onChange={(e) => {
              setUrlInput(e.target.value);
              setUrlErr('');
            }}
            onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addUrl())}
            placeholder="…or paste an image address (https://…)"
            className="field py-2.5 text-xs"
          />
          <button type="button" onClick={addUrl} className="btn btn-light btn-sm shrink-0">
            Add
          </button>
        </div>
        {urlErr && <p className="mt-1.5 text-xs font-semibold text-red-700">{urlErr}</p>}
      </div>
    </div>
  );
}
