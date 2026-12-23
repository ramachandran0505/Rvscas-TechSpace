import { lazy, Suspense, useEffect } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import { useTheme } from './theme';
import { PublicLayout } from './components/Layout';
import { CardSkeleton } from './components/Common';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ToastProvider } from './components/Toast';
import Home from './pages/Home';
const Projects = lazy(() => import('./pages/Projects'));
const ProjectDetail = lazy(() => import('./pages/ProjectDetail'));
const Apps = lazy(() => import('./pages/Apps'));
const Events = lazy(() => import('./pages/Events'));
const Achievements = lazy(() => import('./pages/Achievements'));
const LearningHub = lazy(() => import('./pages/LearningHub'));
const Journey = lazy(() => import('./pages/Journey'));
const Students = lazy(() => import('./pages/Students'));
const Faculty = lazy(() => import('./pages/Faculty'));
const Alumni = lazy(() => import('./pages/Alumni'));
const WebsiteFeedback = lazy(() => import('./pages/WebsiteFeedback'));
const Feedback = lazy(() => import('./pages/Feedback'));
const SubmitIdea = lazy(() => import('./pages/SubmitIdea'));
const Contact = lazy(() => import('./pages/Contact'));
const Privacy = lazy(() => import('./pages/Privacy'));
const NotFound = lazy(() => import('./pages/NotFound'));
const AdminRoutes = lazy(() => import('./admin/AdminRoutes'));

function RouteFocusManager() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
    const main = document.getElementById('main');
    if (main) main.focus({ preventScroll: true });
  }, [pathname]);
  return null;
}

function PageFallback() {
  return (
    <div className="container section">
      <CardSkeleton count={3} />
    </div>
  );
}

export default function App() {
  const [theme, toggleTheme] = useTheme();
  return (
    <ToastProvider>
      <ErrorBoundary>
        <RouteFocusManager />
        <Suspense fallback={<PageFallback />}>
          <Routes>
            <Route element={<PublicLayout theme={theme} toggleTheme={toggleTheme} />}>
              <Route path="/" element={<Home />} />
              <Route path="/projects" element={<Projects />} />
              <Route path="/projects/:id" element={<ProjectDetail />} />
              <Route path="/apps" element={<Apps />} />
              <Route path="/events" element={<Events />} />
              <Route path="/achievements" element={<Achievements />} />
              <Route path="/learning" element={<LearningHub />} />
              <Route path="/journey" element={<Journey />} />
              <Route path="/students" element={<Students />} />
              <Route path="/students/:slug" element={<Students />} />
              <Route path="/faculty" element={<Faculty />} />
              <Route path="/alumni" element={<Alumni />} />
              <Route path="/website-feedback" element={<WebsiteFeedback />} />
              <Route path="/feedback" element={<Feedback />} />
              <Route path="/submit-idea" element={<SubmitIdea />} />
              <Route path="/contact" element={<Contact />} />
              <Route path="/privacy" element={<Privacy />} />
              <Route path="/admin/*" element={<AdminRoutes />} />
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </Suspense>
      </ErrorBoundary>
    </ToastProvider>
  );
}
