'use client';
import { useState, type FormEvent } from 'react';
import { contactApi } from '@/lib/api';

export default function ContactForm() {
  const [name,       setName]       = useState('');
  const [email,      setEmail]      = useState('');
  const [subject,    setSubject]    = useState('Booking Query');
  const [message,    setMessage]    = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [success,    setSuccess]    = useState(false);
  const [error,      setError]      = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name || !email || !message) return;
    setSubmitting(true);
    setError('');
    try {
      await contactApi.submit({ name, email, subject, message });
      setSuccess(true);
      setName(''); setEmail(''); setSubject('Booking Query'); setMessage('');
    } catch {
      setError('Failed to send message. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-white border border-gray-100 rounded-none p-6 shadow-sm">
      <h2 className="text-lg font-bold text-gray-900 mb-5">Send a Message</h2>

      {success ? (
        <div className="bg-green-50 border border-green-200 text-green-800 rounded-none p-6 text-center">
          <p className="text-2xl mb-2">📬</p>
          <h3 className="font-bold mb-1">Message Sent!</h3>
          <p className="text-sm text-green-700">We&apos;ll reply within 24 hours.</p>
          <button
            onClick={() => setSuccess(false)}
            className="mt-4 text-xs font-semibold text-green-700 hover:underline"
          >
            Send another
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-none px-4 py-2.5">
              {error}
            </p>
          )}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
            <input
              type="text" required value={name} onChange={(e) => setName(e.target.value)}
              placeholder="Your Name"
              className="w-full border border-gray-200 rounded-none px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF5B00]"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <input
              type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full border border-gray-200 rounded-none px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF5B00]"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Subject</label>
            <select
              value={subject} onChange={(e) => setSubject(e.target.value)}
              className="w-full border border-gray-200 rounded-none px-4 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#FF5B00]"
            >
              <option value="Booking Query">Booking Inquiry</option>
              <option value="Custom Trek">Custom / Private Group Trek</option>
              <option value="General Info">General Info & Feedback</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Message</label>
            <textarea
              required rows={5} value={message} onChange={(e) => setMessage(e.target.value)}
              placeholder="How can we help you?"
              className="w-full border border-gray-200 rounded-none px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF5B00] resize-none"
            />
          </div>
          <button
            type="submit" disabled={submitting}
            className="w-full bg-[#FF5B00] hover:bg-[#e05000] disabled:opacity-60 text-white font-bold py-3 rounded-none transition-colors"
          >
            {submitting ? 'Sending…' : 'Send Message'}
          </button>
        </form>
      )}
    </div>
  );
}
