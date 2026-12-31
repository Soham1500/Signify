import { useCallback, useState } from 'react';
import { Layout, type NavRoute } from './components/Layout';
import { About } from './pages/About';
import { Dashboard } from './pages/Dashboard';
import { FreeRecognize } from './pages/FreeRecognize';
import { Learn } from './pages/Learn';
import { Practice } from './pages/Practice';
import { Progress } from './pages/Progress';
import { Quiz } from './pages/Quiz';
import { useProgress } from './store/progress';

export function App() {
  const { state, recordPractice, recordQuizCompletion, updateSettings, resetProgress } =
    useProgress();
  const [route, setRoute] = useState<NavRoute>('dashboard');
  const [activeSignId, setActiveSignId] = useState('A');
  const [moduleFilter, setModuleFilter] = useState('all');

  const openPractice = useCallback((signId: string) => {
    setActiveSignId(signId);
    setRoute('practice');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const navigate = useCallback((next: NavRoute) => {
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return (
    <Layout route={route} onNavigate={navigate} progress={state}>
      {route === 'dashboard' && (
        <Dashboard
          progress={state}
          onNavigate={navigate}
          onPracticeSign={openPractice}
          onSelectModuleFilter={setModuleFilter}
        />
      )}
      {route === 'learn' && (
        <Learn
          progress={state}
          initialModuleFilter={moduleFilter}
          onChangeModuleFilter={setModuleFilter}
          onPracticeSign={openPractice}
        />
      )}
      {route === 'practice' && (
        <Practice
          signId={activeSignId}
          progress={state}
          onSelectSign={openPractice}
          onBack={() => navigate('learn')}
          onRecordPractice={recordPractice}
          onUpdateSettings={updateSettings}
        />
      )}
      {route === 'recognize' && (
        <FreeRecognize
          settings={state.settings}
          onUpdateSettings={updateSettings}
          onPracticeSign={openPractice}
        />
      )}
      {route === 'quiz' && (
        <Quiz
          progress={state}
          onPracticeSign={openPractice}
          onRecordPractice={recordPractice}
          onRecordQuizCompletion={recordQuizCompletion}
          onUpdateSettings={updateSettings}
        />
      )}
      {route === 'progress' && (
        <Progress
          progress={state}
          onPracticeSign={openPractice}
          onUpdateSettings={updateSettings}
          onResetProgress={resetProgress}
        />
      )}
      {route === 'about' && <About />}
    </Layout>
  );
}
