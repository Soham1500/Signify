import { HelpCircle, Mail, MessageSquare, ShieldCheck, Smartphone } from 'lucide-react';
import { CONTACT_EMAIL, ContactForm } from '../components/ContactForm';
import type { UserProfile } from '../types/auth';

interface ContactProps {
  userId?: string | null;
  profile?: UserProfile | null;
  onReplayGuide: () => void;
}

export function Contact({ userId, profile, onReplayGuide }: ContactProps) {
  return (
    <div className="space-y-6 animate-pop-in">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800 ring-1 ring-teal-200">
            <Mail className="h-3.5 w-3.5" />
            Support &amp; Feedback
          </div>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900">
            Contact Us
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-500">
            Have a question, spotted a bug, or want to suggest a new sign or feature? Send us a message directly — works from both the website and Android app.
          </p>
        </div>
        <button
          type="button"
          onClick={onReplayGuide}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs transition-colors hover:bg-slate-50"
        >
          <HelpCircle className="h-4 w-4 text-teal-700" />
          Replay Quick Guide
        </button>
      </header>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <section className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-5 flex items-center gap-2">
            <MessageSquare className="h-5 w-5 text-teal-700" />
            <h2 className="font-display text-lg font-bold text-slate-900">Send a Message</h2>
          </div>
          <ContactForm
            userId={userId}
            defaultName={profile?.full_name || ''}
            defaultEmail={profile?.email || ''}
          />
        </section>

        <aside className="space-y-4">
          <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm">
            <h2 className="font-display text-base font-bold text-slate-900">Quick Help</h2>
            <ul className="mt-3 space-y-3 text-xs leading-relaxed text-slate-600">
              <li>
                <strong className="text-slate-900">Camera not opening?</strong> Check browser or Android App Settings → Permissions → Camera → Allow, then refresh Signify.
              </li>
              <li>
                <strong className="text-slate-900">Sign score feels low?</strong> Try facing a light source, holding your hand inside the center frame, and following the yellow motion arrow for moving signs.
              </li>
              <li>
                <strong className="text-slate-900">Google Sign-In opened Chrome?</strong> Update to the latest Android APK from <strong>Get App</strong> — after sign-in you can tap <strong>Open App</strong> to jump straight back in.
              </li>
            </ul>
          </div>

          <div className="rounded-3xl border border-emerald-200 bg-emerald-50/70 p-5 text-xs leading-relaxed text-emerald-950">
            <div className="flex items-center gap-2 font-display text-sm font-bold text-emerald-900">
              <Mail className="h-4 w-4 text-emerald-700" />
              Direct Email
            </div>
            <p className="mt-1.5 text-emerald-900/90">
              All messages are sent straight to{' '}
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="font-bold text-teal-800 underline decoration-teal-400 underline-offset-2 hover:text-teal-950"
              >
                {CONTACT_EMAIL}
              </a>{' '}
              and archived privately in the Signify admin inbox.
            </p>
          </div>

          <div className="rounded-3xl border border-slate-200/80 bg-white p-5 text-xs leading-relaxed text-slate-600 shadow-sm">
            <div className="flex items-center gap-2 font-display text-sm font-bold text-slate-900">
              <ShieldCheck className="h-4 w-4 text-teal-700" />
              Private Inbox
            </div>
            <p className="mt-1.5">
              Other learners can never see your message or email address.
            </p>
          </div>

          <div className="rounded-3xl border border-slate-200/80 bg-white p-5 text-xs leading-relaxed text-slate-600 shadow-sm">
            <div className="flex items-center gap-2 font-display text-sm font-bold text-slate-900">
              <Smartphone className="h-4 w-4 text-teal-700" />
              Reporting a bug?
            </div>
            <p className="mt-1.5">
              Please mention your device (Android APK / Chrome / Safari / Desktop) and which sign or screen you were using so we can reproduce it fast.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
