'use client';

import { useRef, useState } from 'react';
import { uploadsApi, ApiError } from '@/lib/api';

interface Props {
  images: string[];
  onChange: (images: string[]) => void;
  token: string;
}

export default function ImageManager({ images, onChange, token }: Props) {
  const fileRef        = useRef<HTMLInputElement>(null);
  const [urlInput,     setUrlInput]     = useState('');
  const [uploading,    setUploading]    = useState(false);
  const [uploadErr,    setUploadErr]    = useState('');
  const [urlErr,       setUrlErr]       = useState('');
  const [dragOver,     setDragOver]     = useState(false);
  const [brokenImages, setBrokenImages] = useState<Set<string>>(new Set());

  // â”€â”€ Upload from disk â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  async function uploadFiles(files: FileList | File[]) {
    const arr = Array.from(files).filter((f) => f.type.startsWith('image/'));
    if (!arr.length) return;
    setUploading(true);
    setUploadErr('');
    const results: string[] = [];
    for (const file of arr) {
      try {
        const { url } = await uploadsApi.uploadImage(file, token);
        results.push(url);
      } catch (e) {
        setUploadErr(e instanceof ApiError ? e.message : `Failed: ${file.name}`);
      }
    }
    if (results.length) onChange([...images, ...results]);
    setUploading(false);
  }

  function onFileInput(e: React.ChangeEvent<HTMLInputElement>) {
    if (e.target.files?.length) {
      uploadFiles(e.target.files);
      e.target.value = '';
    }
  }

  // â”€â”€ Drag & drop â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  function onDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(false);
    const files = e.dataTransfer.files;
    if (files?.length) uploadFiles(files);
  }

  // â”€â”€ Add by URL â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  function addUrl() {
    const url = urlInput.trim();
    if (!url) return;
    try { new URL(url); } catch {
      setUrlErr('Enter a valid URL (must start with http:// or https://)');
      return;
    }
    if (images.includes(url)) {
      setUrlErr('This URL is already in the list');
      return;
    }
    onChange([...images, url]);
    setUrlInput('');
    setUrlErr('');
  }

  // â”€â”€ Reorder (move left / right) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  function move(index: number, dir: -1 | 1) {
    const next = [...images];
    const swap = index + dir;
    if (swap < 0 || swap >= next.length) return;
    [next[index], next[swap]] = [next[swap], next[index]];
    onChange(next);
  }

  function remove(index: number) {
    onChange(images.filter((_, i) => i !== index));
  }

  function markBroken(url: string) {
    setBrokenImages((prev) => new Set(prev).add(url));
  }

  return (
    <div className="space-y-3">
      {/* Drop zone */}
      <div
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
        onClick={() => fileRef.current?.click()}
        className={`relative flex flex-col items-center justify-center gap-2 border-2 border-dashed rounded-none py-6 cursor-pointer transition-colors
          ${dragOver
            ? 'border-[#FF5B00] bg-[#FFF4EE]'
            : 'border-gray-200 hover:border-[#FF5B00] hover:bg-gray-50 bg-white'}`}
      >
        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          multiple
          className="hidden"
          onChange={onFileInput}
        />
        {uploading ? (
          <div className="flex items-center gap-2 text-sm text-gray-500">
            <div className="w-4 h-4 border-2 border-gray-300 border-t-[#FF5B00] rounded-none animate-spin" />
            Uploadingâ€¦
          </div>
        ) : (
          <>
            <span className="text-2xl">ðŸ–¼ï¸</span>
            <p className="text-sm font-medium text-gray-700">
              Click to upload or drag &amp; drop images here
            </p>
            <p className="text-xs text-gray-400">JPEG, PNG, WebP, GIF Â· Max 5 MB each Â· Multiple allowed</p>
          </>
        )}
      </div>

      {uploadErr && (
        <p className="text-xs text-[#FF5B00] bg-[#FFF4EE] border border-[#FF5B00]/30 rounded-lg px-3 py-2">{uploadErr}</p>
      )}

      {/* Add by URL */}
      <div className="flex gap-2">
        <input
          type="url"
          value={urlInput}
          onChange={(e) => { setUrlInput(e.target.value); setUrlErr(''); }}
          onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addUrl())}
          placeholder="Or paste an image URLâ€¦"
          className="flex-1 border border-gray-200 rounded-none px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#FF5B00]"
        />
        <button
          type="button"
          onClick={addUrl}
          className="px-3 py-2 text-xs font-semibold bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-none transition-colors"
        >
          Add URL
        </button>
      </div>
      {urlErr && <p className="text-xs text-[#FF5B00]">{urlErr}</p>}

      {/* Image grid */}
      {images.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">
            {images.length} image{images.length !== 1 ? 's' : ''} â€” first is the cover photo
          </p>
          <div className="grid grid-cols-3 gap-2">
            {images.map((url, i) => (
              <div key={url} className="relative group rounded-none overflow-hidden border border-gray-100 bg-gray-50 aspect-square">
                {brokenImages.has(url) ? (
                  <div className="w-full h-full flex flex-col items-center justify-center text-gray-300 text-xs gap-1">
                    <span className="text-xl">âš ï¸</span>
                    <span>Can't load</span>
                  </div>
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={url}
                    alt={`Image ${i + 1}`}
                    className="w-full h-full object-cover"
                    onError={() => markBroken(url)}
                  />
                )}

                {/* Cover badge */}
                {i === 0 && (
                  <span className="absolute top-1 left-1 bg-[#FF5B00] text-white text-[9px] font-bold px-1.5 py-0.5 rounded-none">
                    Cover
                  </span>
                )}

                {/* Controls â€” appear on hover */}
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-1.5">
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => move(i, -1)}
                      disabled={i === 0}
                      title="Move left"
                      className="w-7 h-7 rounded-none bg-white/90 text-gray-800 flex items-center justify-center text-xs font-bold disabled:opacity-30 hover:bg-white transition-colors"
                    >
                      â†
                    </button>
                    <button
                      type="button"
                      onClick={() => move(i, 1)}
                      disabled={i === images.length - 1}
                      title="Move right"
                      className="w-7 h-7 rounded-none bg-white/90 text-gray-800 flex items-center justify-center text-xs font-bold disabled:opacity-30 hover:bg-white transition-colors"
                    >
                      â†’
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => remove(i)}
                    title="Remove image"
                    className="w-7 h-7 rounded-none bg-[#FFF4EE]0 text-white flex items-center justify-center text-xs font-bold hover:bg-[#FF5B00] transition-colors"
                  >
                    âœ•
                  </button>
                </div>
              </div>
            ))}

            {/* Add more slot */}
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="aspect-square rounded-none border-2 border-dashed border-gray-200 hover:border-[#FF5B00] hover:bg-[#FFF4EE] flex flex-col items-center justify-center gap-1 text-gray-400 hover:text-red-500 transition-colors"
            >
              <span className="text-xl">+</span>
              <span className="text-[10px] font-medium">Add more</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}