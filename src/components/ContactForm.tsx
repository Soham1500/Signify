import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Copy,
  Loader2,
  Mail,
  Send,
} from 'lucide-react';
import { isSignifyAndroidApp } from '../lib/platform';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { ContactTopic } from '../types/auth';

const TOPICS: ContactTopic[] = [
  'General Question',
  'Bug Report',
  'Feature Request',
  'Sign Accuracy Feedback',
  'Account / Login Help',
];

const CONTACT_EMAIL = (import.meta.env.VITE_CONTACT_EMAIL as string | undefined)?.trim() || '';
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

interface ContactFormProps {
  userId?: string | null;
  defaultName?: string;
  defaultEmail?: string;
  compact?: boolean;
}

export function ContactForm({
  userId = null,
  defaultName = '',
  defaultEmail = '',
  compact = false,
}: ContactFormProps) {
  const [name, setName] = useState(defaultName);
  const [email, setEmail] = useState(defaultEmail);
  const [topic, setTopic] = useState<ContactTopic>('General Question');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needsFallback, setNeedsFallback] = useState(false);
  const [copied, setCopied] = useState(false);
  const [sent, setSent] = useState(false);

  const formattedMessage = `From: ${name.trim()} <${email.trim()}>\nTopic: ${topic}\nSubject: ${subject.trim()}\n\n${message.trim()}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(formattedMessage);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      // ignore clipboard errors
    }
  };

  const resetForm = () => {
    setSubject('');
    setMessage('');
    setTopic('General Question');
    setError(null);
    setNeedsFallback(false);
    setSent(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNeedsFallback(false);

    // Silent honeypot check for automated spam bots
    if (honeypot.trim().length > 0) {
      setSent(true);
      return;
    }

    const cleanName = name.trim();
    const cleanEmail = email.trim();
    const cleanSubject = subject.trim();
    const cleanMessage = message.trim();

    if (cleanName.length < 2) {
      setError('Please enter your name (at least 2 characters).');
      return;
    }
    if (!EMAIL_RE.test(cleanEmail)) {
      setError('Please enter a valid email address so we can reply.');
      return;
    }
    if (cleanSubject.length < 3) {
      setError('Please enter a short subject (at least 3 characters).');
      return;
    }
    if (cleanMessage.length < 10) {
      setError('Please describe your question or issue (at least 10 characters).');
      return;
    }

    if (!isSupabaseConfigured || !supabase) {
      setNeedsFallback(true);
      setError('The message service is not connected right now. Use Copy Message below to save or send it.');
      return;
    }

    setSubmitting(true);
    const { error: dbErr } = await supabase.from('contact_messages').insert({
      user_id: userId ?? null,
      name: cleanName.slice(0, 120),
      email: cleanEmail.slice(0, 254),
      topic,
      subject: cleanSubject.slice(0, 150),
      message: cleanMessage.slice(0, 2000),
      status: 'new',
      source: isSignifyAndroidApp() ? 'android-app' : 'web',
    });
    setSubmitting(false);

    if (dbErr) {
      const missingTable =
        dbErr.code === '42P01' ||
        dbErr.code === 'PGRST205' ||
        dbErr.message.toLowerCase().includes('contact_messages');
      if (missingTable) {
        setNeedsFallback(true);
        setError(
          'Contact inbox is not initialized in Supabase yet (run the latest supabase/schema.sql in SQL Editor). You can copy your message below meanwhile.',
        );
      } else {
        setNeedsFallback(true);
        setError(dbErr.message || 'Could not send message. Please try again shortly.');
      }
      return;
    }

    setSent(true);
  };

  if (sent) {
    return (
      <div className="rounded-3xl border border-emerald-200 bg-emerald-50/80 p-6 text-center sm:p-8">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-sm">
          <CheckCircle2 className="h-6 w-6" />
        </div>
        <h3 className="mt-3 font-display text-xl font-bold text-slate-900">Message sent!</h3>
        <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600">
          Thanks for reaching out{name.trim() ? `, ${name.trim()}` : ''}. Your message has been saved to the Signify team inbox — we&apos;ll reply to <strong>{email.trim()}</strong>.
        </p>
        <button
          type="button"
          onClick={resetForm}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-teal-800"
        >
          Send another message
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className={compact ? 'space-y-3.5' : 'space-y-4'}
      noValidate
    >
      {/* Hidden honeypot against spam bots */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="contact-website">Leave blank</label>
        <input
          id="contact-website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
        />
      </div>

      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs leading-relaxed text-rose-800">
          <div className="flex items-start gap-2 font-medium">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
            <span>{error}</span>
          </div>
          {needsFallback && (
            <div className="mt-2.5 flex flex-wrap gap-2 pl-6">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-white px-2.5 py-1 text-[11px] font-bold text-rose-900 hover:bg-rose-100/60"
              >
                <Copy className="h-3 w-3" />
                {copied ? 'Copied!' : 'Copy Message'}
              </button>
              {CONTACT_EMAIL && (
                <a
                  href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(`[Signify - ${topic}] ${subject.trim()}`)}&body=${encodeURIComponent(formattedMessage)}`}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-rose-700 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-rose-800"
                >
                  <Mail className="h-3 w-3" />
                  Open in Email App
                </a>
              )}
            </div>
          )}
        </div>
      )}

      <div className="grid gap-3.5 sm:grid-cols-2">
        <div>
          <label
            htmlFor="contact-name"
            className="mb-1 block text-xs font-semibold text-slate-700"
          >
            Full name
          </label>
          <input
            id="contact-name"
            type="text"
            maxLength={120}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name"
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-colors placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-500/15"
          />
        </div>
        <div>
          <label
            htmlFor="contact-email"
            className="mb-1 block text-xs font-semibold text-slate-700"
          >
            Email address
          </label>
          <input
            id="contact-email"
            type="email"
            maxLength={254}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-colors placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-500/15"
          />
        </div>
      </div>

      <div className="grid gap-3.5 sm:grid-cols-2">
        <div>
          <label
            htmlFor="contact-topic"
            className="mb-1 block text-xs font-semibold text-slate-700"
          >
            Topic
          </label>
          <select
            id="contact-topic"
            value={topic}
            onChange={(e) => setTopic(e.target.value as ContactTopic)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-colors focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-500/15"
          >
            {TOPICS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label
            htmlFor="contact-subject"
            className="mb-1 block text-xs font-semibold text-slate-700"
          >
            Subject
          </label>
          <input
            id="contact-subject"
            type="text"
            maxLength={150}
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Brief summary"
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-colors placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-500/15"
          />
        </div>
      </div>

      <div>
        <div className="mb-1 flex items-center justify-between">
          <label
            htmlFor="contact-message"
            className="text-xs font-semibold text-slate-700"
          >
            Message
          </label>
          <span className="text-[11px] font-medium text-slate-400">
            {message.length} / 2000
          </span>
        </div>
        <textarea
          id="contact-message"
          rows={compact ? 4 : 5}
          maxLength={2000}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Tell us what happened, which sign or device you used, or share your idea…"
          className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-colors placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-500/15"
        />
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-5 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {submitting ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Send className="h-4 w-4" />
        )}
        {submitting ? 'Sending…' : 'Send Message'}
      </button>
    </form>
  );
}
