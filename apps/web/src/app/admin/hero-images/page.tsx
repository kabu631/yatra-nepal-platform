'use client';

import { useState, useRef, type ChangeEvent } from 'react';
import { useAuth } from '@/lib/auth-context';

type Slot = 'tours' | 'flights' | 'hotels' | 'buses';

const SLOTS: { slot: Slot; label: string; icon: string; description: string; gradient: string }[] = [
  { slot: 'tours',   label: 'Tours & Treks', icon: '🏔',  description: 'Homepage hero — Tours & Treks tab',    gradient: 'from-emerald-700 to-teal-900' },
  { slot: 'flights', label: 'Flights',        icon: '✈️', description: 'Homepage Flights tab + /flights page', gradient: 'from-sky-700 to-blue-900' },
  { slot: 'hotels',  label: 'Hotels',         icon: '🏨', description: 'Homepage Hotels tab + /hotels page',  gradient: 'from-rose-700 to-pink-900' },
  { slot: 'buses',   label: 'Buses',          icon: '🚌', description: 'Homepage Buses tab + /buses page',    gradient: 'from-indigo-700 to-violet-900' },
];

interface UploadState {
  status: 'idle' | 'uploading' | 'success' | 'error';
  message?: string;
  preview?: string;
}

function HeroSlotCard({ slot, label, icon, description, gradient, token }: {
  slot: Slot; label: string; icon: string; description: string; gradient: string; token: string | null;
}) {
  const [state, setState]   = useState<UploadState>({ status: 'idle' });
  const [imgKey, setImgKey] = useState(0); // bump to force img reload
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    // Local preview
    const preview = URL.createObjectURL(file);
    setState({ status: 'uploading', preview });

    const form = new FormData();
    form.append('slot', slot);
    form.append('file', file);

    try {
      const res = await fetch('/api/admin/hero-upload', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token ?? ''}` },
        body: form,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Upload failed');
      setState({ status: 'success', message: 'Uploaded successfully!', preview });
      setImgKey((k) => k + 1);
    } catch (err: unknown) {
      setState({ status: 'error', message: err instanceof Error ? err.message : 'Upload failed', preview });
    }

    // Reset file input so the same file can be re-selected
    if (inputRef.current) inputRef.current.value = '';
  }

  const currentSrc = `/hero/${slot}.jpg?v=${imgKey}`;

  return (
    <div className="bg-white rounded-none border border-gray-100 overflow-hidden shadow-sm hover:shadow-md transition-shadow">
      {/* Image preview area */}
      <div className={`relative h-48 bg-gradient-to-br ${gradient} flex items-center justify-center overflow-hidden`}>
        {/* Current image (if it exists) */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          key={imgKey}
          src={state.preview ?? currentSrc}
          alt={label}
          className="absolute inset-0 w-full h-full object-cover"
          onError={(e) => { e.currentTarget.style.display = 'none'; }}
        />
        {/* Dark overlay */}
        <div className="absolute inset-0 bg-black/30" />
        {/* Label overlay */}
        <div className="relative z-10 text-center">
          <span className="text-4xl drop-shadow-lg">{icon}</span>
          <p className="text-white font-bold text-sm mt-1 drop-shadow">{label}</p>
        </div>
        {/* Upload loading spinner */}
        {state.status === 'uploading' && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/50 z-20">
            <div className="w-8 h-8 border-4 border-white/30 border-t-white rounded-none animate-spin" />
          </div>
        )}
        {/* Success tick */}
        {state.status === 'success' && (
          <div className="absolute top-3 right-3 z-20 bg-green-500 text-white rounded-none w-7 h-7 flex items-center justify-center text-sm font-bold shadow">
            ✓
          </div>
        )}
      </div>

      {/* Card body */}
      <div className="p-4">
        <p className="text-xs text-gray-500 mb-3">{description}</p>

        {/* Status message */}
        {state.status === 'success' && (
          <p className="text-xs text-green-700 bg-green-50 border border-green-200 rounded-lg px-3 py-2 mb-3">
            ✓ {state.message} — refresh the public pages to see it live.
          </p>
        )}
        {state.status === 'error' && (
          <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2 mb-3">
            ✗ {state.message}
          </p>
        )}

        {/* Upload button */}
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={handleFile}
        />
        <button
          onClick={() => inputRef.current?.click()}
          disabled={state.status === 'uploading'}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-none text-sm font-bold border-2 border-dashed border-gray-300 text-gray-600 hover:border-red-400 hover:text-red-600 hover:bg-red-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <span>📤</span>
          {state.status === 'uploading' ? 'Uploading…' : 'Upload Image'}
        </button>
        <p className="text-[10px] text-gray-400 text-center mt-1.5">JPG · PNG · WebP · max 5 MB</p>
      </div>
    </div>
  );
}

export default function HeroImagesPage() {
  const { token } = useAuth();

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-extrabold text-gray-900">Hero Images</h1>
        <p className="text-sm text-gray-500 mt-1">
          Upload background images for the homepage tabs and dedicated search pages.
          Images appear behind a dark overlay so any landscape photo works well.
        </p>
      </div>

      {/* Tips */}
      <div className="bg-blue-50 border border-blue-200 rounded-none px-4 py-3 mb-6 text-sm text-blue-800 flex gap-2">
        <span className="text-base shrink-0">💡</span>
        <div>
          <strong>Tips:</strong> Use wide landscape photos (1920×1080 or wider). Keep files under 5 MB.
          JPG is recommended for photos. The image shows immediately after upload — no server restart needed.
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {SLOTS.map((s) => (
          <HeroSlotCard key={s.slot} {...s} token={token} />
        ))}
      </div>
    </div>
  );
}
