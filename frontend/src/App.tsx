import { Navigate, Route, Routes } from 'react-router-dom';
import { RequireAuth } from './components/auth/RequireAuth';
import { AppShell } from './components/layout/AppShell';
import ApplicationProgressPage from './pages/ApplicationProgressPage';
import ChooseAccountPage from './pages/ChooseAccountPage';
import ConfirmIdentityPage from './pages/ConfirmIdentityPage';
import LoginPage from './pages/LoginPage';
import NotFoundRedirect from './pages/NotFoundRedirect';
import YourDetailsPage from './pages/YourDetailsPage';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        element={
          <RequireAuth>
            <AppShell />
          </RequireAuth>
        }
      >
        <Route path="/apply" element={<ChooseAccountPage />} />
        <Route path="/apply/details/:applicationId" element={<YourDetailsPage />} />
        <Route path="/apply/identity/:applicationId" element={<ConfirmIdentityPage />} />
        <Route path="/apply/progress/:applicationId" element={<ApplicationProgressPage />} />
      </Route>
      <Route path="/" element={<Navigate to="/apply" replace />} />
      <Route path="*" element={<NotFoundRedirect />} />
    </Routes>
  );
}
