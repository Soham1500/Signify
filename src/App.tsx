import { useCallback, useState } from 'react';
import { Hand, Loader2, Smartphone, X } from 'lucide-react';
import { FirstLoginCameraPrompt, markCameraPrompted } from './components/CameraPermissionModal';
import { Layout, type NavRoute } from './components/Layout';
import { OnboardingModal } from './components/OnboardingModal';
import { About } from './pages/About';
import { AdminUsers } from './pages/AdminUsers';
import { AuthPage } from './pages/AuthPage';
import { Contact } from './pages/Contact';
import { Dashboard } from './pages/Dashboard';
import { FreeRecognize } from './pages/FreeRecognize';
import { GetApp } from './pages/GetApp';
import { Learn } from './pages/Learn';
import { Practice } from './pages/Practice';
import { Progress } from './pages/Progress';
import { Quiz } from './pages/Quiz';
import { Sentences } from './pages/Sentences';
import { TextToSign } from './pages/TextToSign';
import { buildAndroidAppHandoffUrl, isAndroidBrowser } from './lib/platform';
import { loadedWithAuthCallback } from './lib/supabase';
import { useAuth } from './store/auth';
import { CameraProvider } from './store/camera';
import { useProgress } from './store/progress';

const ONBOARDING_STORAGE_PREFIX = 'signify_onboarding_done_';

function isLocalOnboardingDone(userId: string | null): boolean {
  if (!userId || typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(`${ONBOARDING_STORAGE_PREFIX}${userId}`) === '1';
  } catch {
    return false;
  }
}

function markLocalOnboardingDone(userId: string | null): void {
  if (!userId || typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(`${ONBOARDING_STORAGE_PREFIX}${userId}`, '1');
  } catch {
    // ignore storage errors
  }
}

export function App() {
  const auth = useAuth();
  const {
    state,
    syncStatus,
    hydrated,
    recordPractice,
    recordQuizCompletion,
    updateSettings,
    resetProgress,
    toggleSentenceStudied,
    completeOnboarding,
  } = useProgress(auth.user?.id ?? null);

  const [route, setRoute] = useState<NavRoute>('dashboard');
  const [activeSignId, setActiveSignId] = useState('A');
  const [moduleFilter, setModuleFilter] = useState('all');
  const [translatorSeed, setTranslatorSeed] = useState<string | undefined>(undefined);
  const [handoffDismissed, setHandoffDismissed] = useState(false);
  const [guideOpenManually, setGuideOpenManually] = useState(false);
  const [onboardingDismissedFor, setOnboardingDismissedFor] = useState<string | null>(null);
  const [camPromptDismissedFor, setCamPromptDismissedFor] = useState<string | null>(null);

  const openPractice = useCallback((signId: string) => {
    setActiveSignId(signId);
    setRoute('practice');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const openInTranslator = useCallback((text: string) => {
    setTranslatorSeed(text);
    setRoute('translate');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const navigate = useCallback((next: NavRoute) => {
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleSignOut = useCallback(async () => {
    setGuideOpenManually(false);
    await auth.signOut();
    setRoute('dashboard');
  }, [auth]);

  const userId = auth.user?.id ?? null;
  const shouldAutoShowOnboarding =
    Boolean(userId) &&
    hydrated &&
    !state.onboardingCompleted &&
    onboardingDismissedFor !== userId &&
    !isLocalOnboardingDone(userId);
  const showOnboarding = guideOpenManually || shouldAutoShowOnboarding;

  const handleOnboardingComplete = useCallback(
    (nextAction?: 'learn' | 'contact') => {
      if (userId) {
        markLocalOnboardingDone(userId);
        markCameraPrompted(userId);
        setOnboardingDismissedFor(userId);
        setCamPromptDismissedFor(userId);
      }
      setGuideOpenManually(false);
      completeOnboarding();
      if (nextAction === 'learn') {
        navigate('learn');
      } else if (nextAction === 'contact') {
        navigate('contact');
      }
    },
    [completeOnboarding, navigate, userId],
  );

  if (auth.loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#F6F8F7] px-4 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-700 text-white shadow-sm">
          <Hand className="h-7 w-7" />
        </div>
        <div className="mt-4 flex items-center gap-2 text-sm font-semibold text-slate-600">
          <Loader2 className="h-4 w-4 animate-spin text-teal-600" />
          Loading your Signify account…
        </div>
      </div>
    );
  }

  // Require login / sign up before entering Signify
  if (!auth.session) {
    return (
      <AuthPage
        configured={auth.configured}
        totalUsers={auth.totalUsers}
        googleEnabled={auth.googleEnabled}
        onSignIn={auth.signIn}
        onSignUp={auth.signUp}
        onSignInWithGoogle={auth.signInWithGoogle}
        onResetPassword={auth.resetPassword}
      />
    );
  }

  const effectiveRoute: NavRoute = route === 'admin' && !auth.isAdmin ? 'dashboard' : route;
  const showOpenInAppBanner =
    isAndroidBrowser() && loadedWithAuthCallback && !handoffDismissed && Boolean(auth.session);

  return (
    <CameraProvider>
      {showOpenInAppBanner && auth.session && (
        <div className="sticky top-0 z-50 flex items-center justify-between gap-2 bg-emerald-950 px-3 py-2 text-xs text-white shadow-md">
          <div className="flex min-w-0 items-center gap-2">
            <Smartphone className="h-4 w-4 shrink-0 text-emerald-400" />
            <span className="truncate font-medium">
              Signed in! Continue in the Signify app?
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <a
              href={buildAndroidAppHandoffUrl(auth.session)}
              className="rounded-lg bg-emerald-500 px-3 py-1 font-bold text-slate-950 hover:bg-emerald-400"
            >
              Open App
            </a>
            <button
              type="button"
              onClick={() => setHandoffDismissed(true)}
              aria-label="Dismiss banner"
              className="rounded-md p-1 text-emerald-200 hover:bg-white/10"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
      <Layout
        route={effectiveRoute}
        onNavigate={navigate}
        progress={state}
        profile={auth.profile}
        isAdmin={auth.isAdmin}
        syncStatus={syncStatus}
        onOpenGuide={() => setGuideOpenManually(true)}
        onSignOut={handleSignOut}
      >
        {effectiveRoute === 'dashboard' && (
          <Dashboard
            progress={state}
            onNavigate={navigate}
            onPracticeSign={openPractice}
            onSelectModuleFilter={setModuleFilter}
          />
        )}
        {effectiveRoute === 'learn' && (
          <Learn
            progress={state}
            initialModuleFilter={moduleFilter}
            onChangeModuleFilter={setModuleFilter}
            onPracticeSign={openPractice}
          />
        )}
        {effectiveRoute === 'practice' && (
          <Practice
            signId={activeSignId}
            progress={state}
            onSelectSign={openPractice}
            onBack={() => navigate('learn')}
            onRecordPractice={recordPractice}
            onUpdateSettings={updateSettings}
          />
        )}
        {effectiveRoute === 'sentences' && (
          <Sentences
            userId={auth.user?.id ?? null}
            isAdmin={auth.isAdmin}
            progress={state}
            onToggleStudied={toggleSentenceStudied}
            onTeachInSigns={openInTranslator}
          />
        )}
        {effectiveRoute === 'translate' && (
          <TextToSign
            progress={state}
            initialText={translatorSeed}
            onPracticeSign={openPractice}
            onRecordPractice={recordPractice}
            onUpdateSettings={updateSettings}
            onMarkSentenceStudied={toggleSentenceStudied}
          />
        )}
        {effectiveRoute === 'recognize' && (
          <FreeRecognize
            settings={state.settings}
            onUpdateSettings={updateSettings}
            onPracticeSign={openPractice}
          />
        )}
        {effectiveRoute === 'quiz' && (
          <Quiz
            progress={state}
            onPracticeSign={openPractice}
            onRecordPractice={recordPractice}
            onRecordQuizCompletion={recordQuizCompletion}
            onUpdateSettings={updateSettings}
          />
        )}
        {effectiveRoute === 'progress' && (
          <Progress
            progress={state}
            onPracticeSign={openPractice}
            onUpdateSettings={updateSettings}
            onResetProgress={resetProgress}
          />
        )}
        {effectiveRoute === 'download' && <GetApp />}
        {effectiveRoute === 'contact' && (
          <Contact
            userId={userId}
            profile={auth.profile}
            onReplayGuide={() => setGuideOpenManually(true)}
          />
        )}
        {effectiveRoute === 'admin' && auth.isAdmin && <AdminUsers />}
        {effectiveRoute === 'about' && (
          <About
            onReplayGuide={() => setGuideOpenManually(true)}
            onOpenContact={() => navigate('contact')}
          />
        )}
      </Layout>
      <OnboardingModal
        open={showOnboarding}
        userName={auth.profile?.full_name}
        onComplete={handleOnboardingComplete}
      />
      <FirstLoginCameraPrompt
        userId={userId}
        onboardingOpen={showOnboarding}
        dismissedFor={camPromptDismissedFor}
        onDone={() => setCamPromptDismissedFor(userId)}
      />
    </CameraProvider>
  );
}
