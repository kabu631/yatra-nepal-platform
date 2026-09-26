'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { settingsApi, ApiError } from '@/lib/api';
import { mapEmbedSrc } from '@/lib/maps';
import { Alert, Field, Panel } from './ui';
import { useValidation } from '@/lib/use-validation';

/** The embed link inside pasted <iframe> HTML, or the pasted link itself. */
const embedLink = (raw: string) => raw.match(/src\s*=\s*["']([^"']+)["']/i)?.[1] ?? raw.trim();
const isGoogleEmbed = (link: string) => /^https:\/\/(www\.)?google\.[a-z.]+\/maps\/embed/.test(link);

/**
 * Admin → Pages → Contact: where the "Visit our office" map points.
 * A location (address, place name or "lat,lng") is enough; for a pin on an exact
 * business listing, paste the embed code from Google Maps → Share → Embed a map.
 */
export default function ContactMapSettings() {
  const { token } = useAuth();
  const [loaded, setLoaded] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [location, setLocation] = useState('');
  const [embed, setEmbed] = useState('');
  const [zoom, setZoom] = useState(15);
  const [preview, setPreview] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ tone: 'success' | 'danger'; text: string } | null>(null);
  const v = useValidation<'location' | 'embed', HTMLDivElement>();

  useEffect(() => {
    settingsApi
      .contactMapUncached()
      .then((m) => {
        setEnabled(m.enabled);
        setLocation(m.location);
        setEmbed(m.embedUrl ?? '');
        setZoom(m.zoom || 15);
      })
      .catch(() => setMessage({ tone: 'danger', text: 'Could not load the current map settings.' }))
      .finally(() => setLoaded(true));
  }, []);

  // Live preview while typing (debounced so Google isn't asked on every keystroke).
  useEffect(() => {
    const id = window.setTimeout(() => {
      const pasted = embedLink(embed);
      const embedUrl = isGoogleEmbed(pasted) ? pasted.replace(/&amp;/g, '&') : null;
      setPreview(mapEmbedSrc({ embedUrl, location, zoom }));
    }, 600);
    return () => window.clearTimeout(id);
  }, [location, embed, zoom]);

  async function save() {
    if (!token) return;
    const hasEmbed = Boolean(embed.trim());
    const validEmbed = hasEmbed && isGoogleEmbed(embedLink(embed));
    const valid = v.check({
      embed:
        hasEmbed && !validEmbed
          ? 'That isn’t a Google Maps embed. Use Share → Embed a map → Copy HTML (it starts with https://www.google.com/maps/embed).'
          : embed.length > 4000
            ? 'That embed code is too long.'
            : undefined,
      location:
        enabled && !location.trim() && !validEmbed
          ? 'Enter a location (or paste an embed) to show the map.'
          : location.trim().length > 200
            ? 'Keep the location to 200 characters or fewer.'
            : undefined,
    });
    if (!valid) return;
    setSaving(true);
    setMessage(null);
    try {
      const saved = await settingsApi.saveContactMap({ enabled, location, embed: embed || undefined, zoom }, token);
      setEmbed(saved.embedUrl ?? '');
      setMessage({ tone: 'success', text: saved.enabled ? 'Map saved — it’s live on the contact page.' : 'Saved. The map is hidden on the contact page.' });
    } catch (e) {
      setMessage({ tone: 'danger', text: e instanceof ApiError ? e.message : 'Saving failed.' });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Panel title="Map on the contact page" description="Shown under the contact form, with a “Get directions” button.">
      {!loaded ? (
        <div className="skeleton h-40" />
      ) : (
        <div ref={v.formRef} className="space-y-4">
          <label className="flex cursor-pointer items-center justify-between gap-3">
            <span className="text-sm font-bold text-navy-800">{enabled ? 'Showing the map' : 'Map hidden'}</span>
            <input type="checkbox" checked={enabled} onChange={(e) => { setEnabled(e.target.checked); v.clear('location'); }} className="h-5 w-5 accent-brand-500" />
          </label>

          <Field label="Location" htmlFor="map-location" error={v.errors.location} hint="Address, place name or coordinates, e.g. “Thamel, Kathmandu” or “27.7154, 85.3123”.">
            <input id="map-location" value={location} maxLength={200} onChange={(e) => { setLocation(e.target.value); v.clear('location'); }} placeholder="Yatra Nepal, Thamel, Kathmandu" className="field" {...v.invalid('location', 'map-location')} />
          </Field>

          <Field
            label="Google Maps embed (optional)"
            htmlFor="map-embed"
            error={v.errors.embed}
            hint="For an exact pin: Google Maps → your place → Share → Embed a map → Copy HTML, then paste it here."
          >
            <textarea
              id="map-embed"
              rows={3}
              value={embed}
              maxLength={4000}
              onChange={(e) => {
                setEmbed(e.target.value);
                v.clear('embed', 'location');
              }}
              {...v.invalid('embed', 'map-embed')}
              placeholder='<iframe src="https://www.google.com/maps/embed?pb=…"></iframe>'
              className="field resize-y font-mono text-xs"
            />
          </Field>

          {!embed.trim() && (
            <Field label={`Zoom · ${zoom}`} htmlFor="map-zoom">
              <input id="map-zoom" type="range" min={10} max={19} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} className="w-full accent-brand-500" />
            </Field>
          )}

          <div className="relative aspect-[4/3] overflow-hidden border border-sand-200 bg-sand-100">
            {preview ? (
              <iframe src={preview} title="Map preview" loading="lazy" referrerPolicy="no-referrer-when-downgrade" className="absolute inset-0 h-full w-full border-0" />
            ) : (
              <p className="flex h-full items-center justify-center px-6 text-center text-xs font-semibold text-navy-800/45">
                Enter a location to see the preview
              </p>
            )}
          </div>

          {message && <Alert tone={message.tone}>{message.text}</Alert>}

          <button type="button" onClick={save} disabled={saving} className="btn btn-primary btn-sm w-full">
            {saving ? 'Saving…' : 'Save map'}
          </button>
        </div>
      )}
    </Panel>
  );
}
