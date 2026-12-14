import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import PublicLayout from './layouts/PublicLayout';
import AppLayout from './layouts/AppLayout';
import ProtectedRoute from './components/common/ProtectedRoute';
import { Spinner } from './components/common/ui';

import Landing from './pages/Landing';
import { About, Features, Privacy } from './pages/StaticPages';
import { Login, Register } from './pages/AuthPages';
import PublicResources from './pages/PublicResources';

const Dashboard = lazy(() => import('./pages/Dashboard'));
const CycleTracker = lazy(() => import('./pages/CycleTracker'));
const SymptomTracker = lazy(() => import('./pages/SymptomTracker'));
const Insights = lazy(() => import('./pages/Insights'));
const Lifestyle = lazy(() => import('./pages/Lifestyle'));
const Recommendations = lazy(() => import('./pages/Recommendations'));
const Learn = lazy(() => import('./pages/Learn'));
const ResourceDetail = lazy(() => import('./pages/ResourceDetail'));
const Community = lazy(() => import('./pages/Community'));
const PostDetail = lazy(() => import('./pages/PostDetail'));
const Moderation = lazy(() => import('./pages/Moderation'));
const Telehealth = lazy(() => import('./pages/Telehealth'));
const Profile = lazy(() => import('./pages/Profile'));

export default function App() {
  return (
    <Suspense fallback={<Spinner />}>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<Landing />} />
          <Route path="/about" element={<About />} />
          <Route path="/features" element={<Features />} />
          <Route path="/resources" element={<PublicResources />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
        </Route>

        <Route path="/app" element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route index element={<Dashboard />} />
            <Route path="cycles" element={<CycleTracker />} />
            <Route path="symptoms" element={<SymptomTracker />} />
            <Route path="insights" element={<Insights />} />
            <Route path="lifestyle" element={<Lifestyle />} />
            <Route path="recommendations" element={<Recommendations />} />
            <Route path="learn" element={<Learn />} />
            <Route path="learn/:id" element={<ResourceDetail />} />
            <Route path="community" element={<Community />} />
            <Route path="community/:id" element={<PostDetail />} />
            <Route path="telehealth" element={<Telehealth />} />
            <Route path="profile" element={<Profile />} />
            <Route element={<ProtectedRoute roles={['moderator', 'admin']} />}>
              <Route path="moderation" element={<Moderation />} />
            </Route>
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
