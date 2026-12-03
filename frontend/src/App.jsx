import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from '@/stores/authStore';
import ErrorBoundary from '@/components/common/ErrorBoundary';
import ProtectedRoute from '@/components/ProtectedRoute';
import Layout from '@/components/layout/Layout';
import Header from '@/components/Header';
import Loading from '@/components/common/Loading';

import LandingPage from '@/pages/LandingPage';
import LoginPage from '@/pages/auth/LoginPage';
import RegisterPage from '@/pages/auth/RegisterPage';
import NotFoundPage from '@/pages/NotFoundPage';


const AboutPage = lazy(() => import('@/pages/AboutPage'));
const DashboardPage = lazy(() => import('@/pages/DashboardPage'));
const MyListPage = lazy(() => import('@/pages/MyListPage'));
const MediaCreatePage = lazy(() => import('@/pages/MediaCreatePage'));
const MediaEditPage = lazy(() => import('@/pages/MediaEditPage'));
const MediaDetailsPage = lazy(() => import('@/pages/MediaDetailsPage'));
const ProfilePage = lazy(() => import('@/pages/ProfilePage'));
const FriendsListPage = lazy(() => import('@/pages/FriendsListPage'));
const FriendProfilePage = lazy(() => import('@/pages/FriendProfilePage'));

function App() {
  const isAuthenticated = useAuthStore((state) => Boolean(state.accessToken));

  return (
    <ErrorBoundary>
      <Suspense fallback={<Loading />}>
        <Routes>
          <Route
            path="/login"
            element={
              !isAuthenticated ? (
                <>
                  <Header isSimple />
                  <LoginPage />
                </>
              ) : (
                <Navigate to="/my-list" replace />
              )
            }
          />
          <Route
            path="/register"
            element={
              !isAuthenticated ? (
                <>
                  <Header isSimple />
                  <RegisterPage />
                </>
              ) : (
                <Navigate to="/my-list" replace />
              )
            }
          />
          <Route
            path="/"
            element={!isAuthenticated ? <LandingPage /> : <Navigate to="/my-list" replace />}
          />

          <Route element={<Layout />}>
            <Route path="/about" element={<AboutPage />} />
            <Route
              path="/my-list"
              element={
                <ProtectedRoute>
                  <MyListPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/my-list/create"
              element={
                <ProtectedRoute>
                  <MediaCreatePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/my-list/:id/edit"
              element={
                <ProtectedRoute>
                  <MediaEditPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <DashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/friends"
              element={
                <ProtectedRoute>
                  <FriendsListPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/title/:id"
              element={
                <ProtectedRoute>
                  <MediaDetailsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <ProfilePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/users/:id"
              element={
                <ProtectedRoute>
                  <FriendProfilePage />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </Suspense>
    </ErrorBoundary>
  );
}

export default App;