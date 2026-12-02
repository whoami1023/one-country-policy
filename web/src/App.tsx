import { Navigate, Route, Routes } from "react-router";

import { useAuth } from "./auth/AuthContext.js";
import { RequireAuth } from "./components/RequireAuth.js";
import { AdminCountriesPage } from "./pages/AdminCountriesPage.js";
import { AdminReportsPage } from "./pages/AdminReportsPage.js";
import { AdminUsersPage } from "./pages/AdminUsersPage.js";
import { CountriesPage } from "./pages/CountriesPage.js";
import { CountryBriefPage } from "./pages/CountryBriefPage.js";
import { CountryIssuesPage } from "./pages/CountryIssuesPage.js";
import { LoginPage } from "./pages/LoginPage.js";

function RootRedirect() {
  const { user, loading } = useAuth();

  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={user.role === "admin" ? "/admin/users" : "/app"} replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />
      <Route path="/login" element={<LoginPage />} />
      <Route
        path="/app"
        element={
          <RequireAuth>
            <CountriesPage />
          </RequireAuth>
        }
      />
      <Route
        path="/countries/:code"
        element={
          <RequireAuth>
            <CountryIssuesPage />
          </RequireAuth>
        }
      />
      <Route
        path="/countries/:code/:issue"
        element={
          <RequireAuth>
            <CountryBriefPage />
          </RequireAuth>
        }
      />
      <Route
        path="/admin/users"
        element={
          <RequireAuth role="admin">
            <AdminUsersPage />
          </RequireAuth>
        }
      />
      <Route
        path="/admin/countries"
        element={
          <RequireAuth role="admin">
            <AdminCountriesPage />
          </RequireAuth>
        }
      />
      <Route
        path="/admin/reports"
        element={
          <RequireAuth role="admin">
            <AdminReportsPage />
          </RequireAuth>
        }
      />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}
