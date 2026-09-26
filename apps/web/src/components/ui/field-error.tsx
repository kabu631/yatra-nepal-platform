/** The message shown under a field that failed validation. `id` pairs with the input's aria-describedby. */
export default function FieldError({ id, message, tone = 'light' }: { id: string; message?: string; tone?: 'light' | 'dark' }) {
  if (!message) return null;
  return (
    <p id={`${id}-error`} className={`mt-1.5 flex items-start gap-1.5 text-xs font-semibold ${tone === 'dark' ? 'text-red-300' : 'text-red-600'}`}>
      <svg className="mt-px h-3.5 w-3.5 shrink-0" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.25 6a.75.75 0 011.5 0v4.5a.75.75 0 01-1.5 0V6zM10 14.5a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
      </svg>
      <span>{message}</span>
    </p>
  );
}
