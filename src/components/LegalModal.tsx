import { useEffect, useState } from 'react';
import { FileText, ShieldCheck, X } from 'lucide-react';

export const TERMS_VERSION = '2027-01-01-v2';
export const TERMS_EFFECTIVE_LABEL = 'January 1, 2027';

export type LegalTab = 'terms' | 'privacy';

interface LegalModalProps {
  open: boolean;
  initialTab?: LegalTab;
  onClose: () => void;
}

export function LegalModal({ open, initialTab = 'terms', onClose }: LegalModalProps) {
  const [tab, setTab] = useState<LegalTab>(initialTab);

  useEffect(() => {
    if (open) setTab(initialTab);
  }, [open, initialTab]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-3 backdrop-blur-sm sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Terms and Privacy Policy"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl animate-pop-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/80 px-5 py-3.5 sm:px-6">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Signify Terms &amp; Privacy
            </h2>
            <p className="text-[11px] text-slate-500">
              Effective {TERMS_EFFECTIVE_LABEL} · Version {TERMS_VERSION}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close legal dialog"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="border-b border-slate-100 px-5 py-2.5 sm:px-6">
          <div className="inline-flex rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setTab('terms')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition-all ${
                tab === 'terms' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FileText className="h-3.5 w-3.5 text-teal-700" />
              Terms &amp; Conditions
            </button>
            <button
              type="button"
              onClick={() => setTab('privacy')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition-all ${
                tab === 'privacy' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />
              Privacy Policy
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5 text-xs leading-relaxed text-slate-600 sm:px-6 sm:text-sm">
          {tab === 'terms' ? (
            <>
              <section>
                <h3 className="font-display text-sm font-bold text-slate-900">1. Acceptance &amp; Eligibility</h3>
                <p className="mt-1">
                  By creating an account, downloading the Android APK, or using Signify, you agree to these Terms &amp; Conditions and our Privacy Policy. If you are under 13 years old (or the minimum age in your country), you may only use Signify with a parent or guardian&apos;s permission.
                </p>
              </section>

              <section>
                <h3 className="font-display text-sm font-bold text-slate-900">2. Sign Accuracy &amp; No-Responsibility Disclaimer</h3>
                <p className="mt-1">
                  Signify is an <strong>independent educational practice tool</strong> for learning American Sign Language (ASL). While we strive for accuracy, <strong>we do not guarantee that every sign illustration, instruction, translation, gloss sequence, or AI evaluation score is error-free or complete</strong>. Real-world sign languages involve two hands, facial expressions, posture, context, and regional variations that automated 2D single-hand tracking cannot fully capture.
                </p>
                <p className="mt-1.5 rounded-xl border border-amber-200 bg-amber-50/80 px-3 py-2 text-amber-950">
                  <strong>By using Signify, you explicitly agree that Signify and its creator(s) are NOT responsible or liable for any incorrect, incomplete, or misunderstood sign, translation, evaluation, or feedback</strong>, nor for any resulting misunderstanding, academic grade, exam result, or consequence. Signify is <strong>not</strong> a certified interpreter, accredited school, medical aid, or emergency communication service — always verify important signs with a qualified Deaf instructor or official dictionary.
                </p>
              </section>

              <section>
                <h3 className="font-display text-sm font-bold text-slate-900">3. Accounts &amp; Security</h3>
                <p className="mt-1">
                  You are responsible for keeping your login credentials secure and for activity performed under your account. Do not attempt to bypass authentication, Row Level Security, rate limits, or access another user&apos;s data or admin endpoints.
                </p>
              </section>

              <section>
                <h3 className="font-display text-sm font-bold text-slate-900">4. Acceptable Use &amp; User-Submitted Content</h3>
                <p className="mt-1">
                  You agree not to misuse Signify, upload malicious files, spam forms, or submit unlawful, harassing, hateful, or sexually explicit content. Entries saved to <strong>Top Searched</strong> are shared anonymously with other learners — do not enter personal, confidential, or sensitive details (such as passwords, phone numbers, emails, or addresses). Admins may moderate or remove any entry without notice.
                </p>
              </section>

              <section>
                <h3 className="font-display text-sm font-bold text-slate-900">5. Android App &amp; Third-Party Services</h3>
                <p className="mt-1">
                  Installing the optional Android APK (<code>signify.apk</code>) is at your own discretion. Signify runs on third-party infrastructure including Cloudflare Workers, Supabase Auth/Postgres, Google OAuth, and Google MediaPipe. Outages, updates, or policy changes by those providers may temporarily affect availability.
                </p>
              </section>

              <section>
                <h3 className="font-display text-sm font-bold text-slate-900">6. Intellectual Property</h3>
                <p className="mt-1">
                  Signify&apos;s original design, code, text, and illustrations belong to the Signify project creator. Third-party open-source packages (React, MediaPipe, Supabase JS, PDF.js, Lucide, Tailwind CSS, Capacitor) remain under their respective licenses. Any PDF or text files you upload stay yours and are parsed only in your browser.
                </p>
              </section>

              <section>
                <h3 className="font-display text-sm font-bold text-slate-900">7. Disclaimer of Warranties &amp; Limitation of Liability</h3>
                <p className="mt-1">
                  Signify is provided <strong>&ldquo;AS IS&rdquo; and &ldquo;AS AVAILABLE&rdquo;</strong> without warranties of any kind, express or implied, including uninterrupted availability, accuracy, or fitness for a particular purpose. To the fullest extent permitted by applicable law, Signify and its creator(s) are not responsible or liable for any direct, indirect, incidental, special, or consequential damages arising from use of the website, Android APK, any incorrect or inaccurate sign/translation/feedback, or loss of progress/local files.
                </p>
              </section>

              <section>
                <h3 className="font-display text-sm font-bold text-slate-900">8. Changes, Suspension &amp; Contact</h3>
                <p className="mt-1">
                  We may update features, suspend abusive accounts, or revise these Terms at any time by updating the effective date above. Continued use after changes means you accept the revised Terms. Questions or removal requests can be sent anytime through the in-app <strong>Contact Us</strong> form.
                </p>
              </section>
            </>
          ) : (
            <>
              <section className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3.5 text-emerald-950">
                <strong className="text-emerald-900">Camera Privacy Promise:</strong> Your webcam feed and hand-tracking frames are processed <strong>100% locally on your device</strong>. Signify never records, streams, uploads, or stores your video or hand photos on any server.
              </section>

              <section>
                <h3 className="font-display text-sm font-bold text-slate-900">1. Data We Store</h3>
                <ul className="mt-1 list-inside list-disc space-y-1">
                  <li><strong>Account info (Supabase Auth &amp; Postgres):</strong> Name, email, avatar URL (if provided by Google), sign-in provider, signup timestamp, last active timestamp, and terms acceptance version/time.</li>
                  <li><strong>Learning progress:</strong> XP, streaks, quiz scores, mastered signs, studied sentences, and onboarding status synced to your account.</li>
                  <li><strong>Contact Us messages:</strong> Your name, email, topic, subject, message, and platform (<code>web</code> / <code>android-app</code>) — readable only by Signify admins.</li>
                  <li><strong>Top Searched words/sentences:</strong> Stored <em>anonymously</em> without your name, email, or user ID, with daily/all-time counts only.</li>
                </ul>
              </section>

              <section>
                <h3 className="font-display text-sm font-bold text-slate-900">2. Data Kept Only on Your Device</h3>
                <p className="mt-1">
                  Uploaded PDF/TXT/MD/CSV study packs, cached AI runtime files (MediaPipe WASM &amp; model), and local offline caches stay inside your browser&apos;s <code>localStorage</code> / service worker cache and are not uploaded to Signify&apos;s database.
                </p>
              </section>

              <section>
                <h3 className="font-display text-sm font-bold text-slate-900">3. Third-Party Processors</h3>
                <p className="mt-1">
                  Signify relies on <strong>Cloudflare</strong> (website &amp; APK hosting), <strong>Supabase</strong> (authentication &amp; database with Row Level Security), <strong>Google OAuth</strong> (optional sign-in), and optionally <strong>Google MediaPipe CDN</strong> (fallback model download only — no video sent).
                </p>
              </section>

              <section>
                <h3 className="font-display text-sm font-bold text-slate-900">4. Your Rights &amp; Data Deletion</h3>
                <p className="mt-1">
                  We do not sell your personal information or run third-party advertising trackers. You may request access to or deletion of your account and stored data at any time via the in-app <strong>Contact Us</strong> form (choose <em>Account / Login Help</em>).
                </p>
              </section>
            </>
          )}

          <p className="rounded-xl bg-slate-50 px-3.5 py-2 text-[11px] text-slate-500">
            Note: These policies are written to cover typical educational web &amp; mobile app usage and are not formal legal advice. If you commercialize Signify or serve regulated regions/institutions, have a qualified lawyer review them.
          </p>
        </div>

        {/* Footer */}
        <div className="flex justify-end border-t border-slate-100 bg-slate-50/60 px-5 py-3 sm:px-6">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-teal-700 px-5 py-2 text-xs font-bold text-white hover:bg-teal-800"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}
