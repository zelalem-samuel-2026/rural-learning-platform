import React, { useEffect, useRef, useState } from 'react';
import { Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { Login } from './Login';
import { PrivilegedMfa } from '@/components/PrivilegedMfa';

import { AppStoreProvider, useStore } from '@/lib/store';
import { useRouter, isAdminRoute } from '@/lib/router';
import { Navbar } from '@/components/Navbar';
import { BottomNav } from '@/components/BottomNav';
import { Footer } from '@/components/Footer';
import { OfflineBanner } from '@/components/OfflineBanner';

import { HomePage } from '@/pages/HomePage';
import { AboutModule } from '@/pages/about';
import { GradePage } from '@/pages/GradePage';
import { SubjectPage } from '@/pages/SubjectPage';
import { LessonPage } from '@/pages/LessonPage';
import { QuizPage } from '@/pages/QuizPage';
import { StudentProgressPage } from '@/pages/StudentProgressPage';
import { AdminDashboardPage } from '@/pages/admin/AdminDashboardPage';
import { AdminLessonsPage } from '@/pages/admin/AdminLessonsPage';
import { AdminLessonEditorPage } from '@/pages/admin/AdminLessonEditorPage';
import { AdminChaptersPage } from '@/pages/admin/AdminChaptersPage';
import { AdminSubjectsPage } from '@/pages/admin/AdminSubjectsPage';
import { AdminMockExamsPage } from '@/pages/admin/AdminMockExamsPage';
import { AdminMockExamEditorPage } from '@/pages/admin/AdminMockExamEditorPage';
import { StudentMockExamPage } from '@/pages/StudentMockExamPage';
import { MockExamsHomePage } from '@/features/mock-exams/MockExamsHomePage';

type AuthGateState =
  | { status: 'checking'; session: Session | null }
  | { status: 'signed-out' }
  | { status: 'not-privileged'; session: Session; role: string | null }
  | { status: 'enroll'; session: Session; role: 'admin' | 'teacher'; unverifiedFactorIds: string[] }
  | { status: 'challenge'; session: Session; role: 'admin' | 'teacher'; factorId: string }
  | { status: 'ready'; session: Session; role: 'admin' | 'teacher' }
  | { status: 'error'; session: Session; role: string | null; message: string };

function AppContent() {
  const { route, navigate } = useRouter();
  const { lang } = useStore();

  const [session, setSession] = useState<Session | null>(null);
  const [sessionReady, setSessionReady] = useState(false);
  const [authGate, setAuthGate] = useState<AuthGateState>({ status: 'checking', session: null });
  const [authCheckVersion, setAuthCheckVersion] = useState(0);
  const [signOutError, setSignOutError] = useState<string | null>(null);
  const authCheckSequence = useRef(0);
  const authEventSeen = useRef(false);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      authEventSeen.current = true;
      setSession(session);
      setSessionReady(true);
    });

    void supabase.auth.getSession().then(({ data: { session }, error }) => {
      if (error) {
        console.error('Session error:', error);
      } else if (!authEventSeen.current) {
        setSession(session);
      }
      setSessionReady(true);
    }).catch((error: unknown) => {
      console.error('Session lookup error:', error);
      setSessionReady(true);
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    let active = true;
    const sequence = ++authCheckSequence.current;
    const isCurrent = () => active && sequence === authCheckSequence.current;

    if (!session) {
      setAuthGate({ status: 'signed-out' });
      return () => {
        active = false;
      };
    }

    setAuthGate({ status: 'checking', session });

    const checkAuthorization = async () => {
      const { data: roleData, error: roleError } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', session.user.id)
        .in('role', ['admin', 'teacher']);

      if (roleError) throw roleError;
      const role = roleData.some((row) => row.role === 'admin')
        ? 'admin'
        : roleData.some((row) => row.role === 'teacher')
          ? 'teacher'
          : null;

      if (role !== 'admin' && role !== 'teacher') {
        if (isCurrent()) setAuthGate({ status: 'not-privileged', session, role });
        return;
      }

      const { data: factorsData, error: factorsError } = await supabase.auth.mfa.listFactors();
      if (factorsError) throw factorsError;

      const verifiedFactor = factorsData.totp.find((factor) => factor.status === 'verified');
      const unverifiedFactorIds = factorsData.all
        .filter((factor) => factor.factor_type === 'totp' && factor.status === 'unverified')
        .map((factor) => factor.id);
      const { data: assuranceData, error: assuranceError } =
        await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      if (assuranceError) throw assuranceError;

      if (isCurrent()) {
        if (verifiedFactor && assuranceData.currentLevel === 'aal2') {
          setAuthGate({ status: 'ready', session, role });
        } else if (verifiedFactor) {
          setAuthGate({ status: 'challenge', session, role, factorId: verifiedFactor.id });
        } else {
          setAuthGate({ status: 'enroll', session, role, unverifiedFactorIds });
        }
      }
    };

    void checkAuthorization().catch((error: unknown) => {
      if (isCurrent()) {
        setAuthGate({
          status: 'error',
          session,
          role: null,
          message: error instanceof Error ? error.message : 'Unable to verify privileged access.',
        });
      }
    });

    return () => {
      active = false;
    };
  }, [session, authCheckVersion]);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang || 'am';
    }
  }, [lang]);

  const handleSignOut = async () => {
    setSignOutError(null);
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
    } catch (error: unknown) {
      setSignOutError(error instanceof Error ? error.message : 'Unable to log out.');
    }
  };

  const isAdminPage = (route && typeof route === 'object' && 'name' in route) ? isAdminRoute(route) : false;
  const userRole = authGate.status === 'checking' || authGate.status === 'signed-out'
    ? null
    : authGate.role;

  if (isAdminPage) {
    const gateMatchesSession = session && 'session' in authGate && authGate.session === session;

    if (!sessionReady) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
          <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
        </div>
      );
    }

    if (!session) {
      return <Login onLoginSuccess={() => navigate({ name: 'admin' })} />;
    }

    if (authGate.status === 'checking' || !gateMatchesSession) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
          <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
        </div>
      );
    }

    if (authGate.status === 'error') {
      return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
          <div className="text-center p-8 bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-100 dark:border-gray-700">
            <h2 className="text-xl font-bold text-red-500 mb-3">Unable to verify access</h2>
            <p className="text-gray-600 dark:text-gray-400 mb-5 text-sm">{authGate.message}</p>
            {signOutError && <p role="alert" className="text-sm text-red-600 mb-4">{signOutError}</p>}
            <div className="flex justify-center gap-3">
              <button
                onClick={() => setAuthCheckVersion((version) => version + 1)}
                className="px-5 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-bold shadow-sm"
              >
                Retry
              </button>
              <button
                onClick={() => { void handleSignOut(); }}
                className="px-5 py-2.5 bg-gray-200 text-gray-800 rounded-lg text-sm font-bold"
              >
                Log out
              </button>
            </div>
          </div>
        </div>
      );
    }

    if (authGate.status === 'not-privileged') {
      return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
          <div className="text-center p-8 bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-100 dark:border-gray-700">
            <h2 className="text-xl font-bold text-red-500 mb-3">ክልክል ነው!</h2>
            <p className="text-gray-600 dark:text-gray-400 mb-5 text-sm">ወደዚህ ገፅ ለመግባት የአድሚን ፈቃድ ያስፈልጎታል።</p>
            <button
              onClick={() => navigate({ name: 'home' })}
              className="px-5 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-bold shadow-sm"
            >
              ወደ ዋናው ገፅ ተመለስ
            </button>
          </div>
        </div>
      );
    }

    if (authGate.status === 'enroll' || authGate.status === 'challenge') {
      return (
        <PrivilegedMfa
          mode={authGate.status}
          factorId={authGate.status === 'challenge' ? authGate.factorId : undefined}
          unverifiedFactorIds={authGate.status === 'enroll' ? authGate.unverifiedFactorIds : []}
          onVerified={() => setAuthCheckVersion((version) => version + 1)}
          onLogout={async () => {
            const { error } = await supabase.auth.signOut();
            if (error) throw error;
            navigate({ name: 'home' });
          }}
        />
      );
    }

    if (authGate.status !== 'ready') {
      return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
          <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
        </div>
      );
    }
  }

  const renderPage = () => {
    const routeName = route?.name || 'home';

    switch (routeName) {
      case 'home':
        return <HomePage navigate={navigate} />;
      case 'about':
        return <AboutModule initialView={route.view} />;
      case 'grade':
        return <GradePage gradeId={route.id} navigate={navigate} />;
      case 'subject':
        return <SubjectPage gradeId={route.gradeId} subjectId={route.subjectId} navigate={navigate as never} />;
      case 'lesson':
        return <LessonPage navigate={navigate} />;
      case 'quiz':
        return <QuizPage navigate={navigate} />;
        
      case 'dashboard':
      case 'progress':
        return <StudentProgressPage navigate={navigate} />;
      
      case 'practice-exams':
        return <MockExamsHomePage navigate={navigate} />;
      case 'mock-exam':
        return <StudentMockExamPage navigate={navigate} />;

      case 'admin':
        return <AdminDashboardPage route={route as never} navigate={navigate as never} userRole={userRole} />;
      case 'admin-lessons':
        return <AdminLessonsPage route={route as never} navigate={navigate as never} userRole={userRole} />;
      case 'admin-lesson-edit':
        return <AdminLessonEditorPage route={route as never} navigate={navigate as never} lessonId={route.id} userRole={userRole} />;
      case 'admin-chapters':
        return <AdminChaptersPage route={route as never} navigate={navigate as never} userRole={userRole} />;
      case 'admin-subjects':
        return <AdminSubjectsPage route={route as never} navigate={navigate as never} userRole={userRole} />;
      case 'admin-mock-exams':
        return <AdminMockExamsPage route={route as never} navigate={navigate as never} userRole={userRole} />;
      case 'admin-mock-exam-edit':
        return <AdminMockExamEditorPage route={route as never} navigate={navigate as never} userRole={userRole} />;
        
      default:
        return <HomePage navigate={navigate} />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-gray-100 flex flex-col font-sans transition-colors duration-200">
      <OfflineBanner />
      
      {!isAdminPage && <Navbar navigate={navigate} currentRoute={route} />}
      
      <main className={`flex-1 flex flex-col relative ${!isAdminPage ? 'pb-20 md:pb-0' : ''}`}>
        <div className="flex-1 w-full mx-auto">
          {renderPage()}
        </div>
      </main>

      {!isAdminPage && <Footer navigate={navigate} />}
      {!isAdminPage && <BottomNav navigate={navigate} currentRoute={route} />}
    </div>
  );
}

export default function App() {
  return (
    <AppStoreProvider>
      <AppContent />
    </AppStoreProvider>
  );
}