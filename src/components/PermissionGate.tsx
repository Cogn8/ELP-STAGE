import React from "react";
import { useAuth } from "@/lib/auth";

interface PermissionGateProps {
  children: React.ReactNode;
  allowedRoles: string[];
  fallback?: React.ReactNode;
}

/**
 * A component that conditionally renders its children based on the user's role.
 */
export const PermissionGate: React.FC<PermissionGateProps> = ({ 
  children, 
  allowedRoles, 
  fallback = null 
}) => {
  const { hasRole, loading } = useAuth();

  if (loading) return null;

  if (hasRole(allowedRoles)) {
    return <>{children}</>;
  }

  return <>{fallback}</>;
};
