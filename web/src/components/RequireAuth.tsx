import type { ReactNode } from "react";
import { Navigate } from "react-router";

import { useAuth } from "../auth/AuthContext.js";

export function RequireAuth({
  children,
  role,
}: {
  children: ReactNode;
  role?: "admin";
}) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-stone-400">
        载入中…
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (role === "admin" && user.role !== "admin") {
    return <Navigate to="/app" replace />;
  }

  return <>{children}</>;
}
