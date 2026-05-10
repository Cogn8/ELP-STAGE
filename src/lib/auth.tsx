import React, { createContext, useContext, useEffect, useState } from "react";
import { api } from "@/lib/api";

interface MockUser {
  uid: string;
  email: string;
  displayName: string;
  role: string;
  tenantId: string | null;
  avatarUrl?: string;
  preferences?: {
    theme: string;
    notifications: boolean;
    language: string;
  };
}

interface AuthContextType {
  user: MockUser | null;
  loading: boolean;
  userRole: string | null;
  tenantId: string | null;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, displayName: string) => Promise<void>;
  updateUser: (updates: Partial<MockUser>) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<MockUser | null>(null);
  const [loading, setLoading] = useState(true);

  // Theme management
  useEffect(() => {
    const root = window.document.documentElement;
    const theme = user?.preferences?.theme || "light";
    
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [user?.preferences?.theme]);

  // Load user from local storage on mount
  useEffect(() => {
    const savedUser = localStorage.getItem("promos_pro_user");
    const savedToken = localStorage.getItem("promos_pro_token");
    
    if (savedUser && savedToken) {
      try {
        setUser(JSON.parse(savedUser));
      } catch (e) {
        console.error("Failed to parse saved user", e);
        localStorage.removeItem("promos_pro_user");
        localStorage.removeItem("promos_pro_token");
      }
    }
    setLoading(false);
  }, []);

  const signIn = async (email: string, password: string) => {
    try {
      const data = await api.post("/auth/login", { email: email.trim(), password });
      
      const { user: foundUser, token } = data;
      
      setUser(foundUser);
      localStorage.setItem("promos_pro_user", JSON.stringify(foundUser));
      localStorage.setItem("promos_pro_token", token);
    } catch (e: any) {
      const errorMsg = e.response?.data?.error || e.message || "Invalid credentials";
      throw new Error(errorMsg);
    }
  };

  const signUp = async (email: string, password: string, displayName: string) => {
    try {
      // For promos, sign up usually creates a standard user
      const data = await api.post("/users", { 
        email: email.toLowerCase(), 
        password, 
        displayName, 
        role: "customer", 
        tenantId: "tenant_001" 
      });
      
      // Auto login after sign up if the API supports it, or just re-signin
      await signIn(email, password);
    } catch (e: any) {
      const errorMsg = e.response?.data?.error || e.message || "Sign up failed";
      throw new Error(errorMsg);
    }
  };

  const updateUser = async (updates: Partial<MockUser>) => {
    if (!user) return;
    
    try {
      const updatedUser = await api.put(`/users/${user.uid}`, { 
        ...updates, 
        updatedBy: user.displayName 
      });

      const newUser = { ...user, ...updatedUser };
      setUser(newUser);
      localStorage.setItem("promos_pro_user", JSON.stringify(newUser));
    } catch (e: any) {
      const errorMsg = e.response?.data?.error || e.message || "Failed to update profile";
      throw new Error(errorMsg);
    }
  };

  const logout = async () => {
    setUser(null);
    localStorage.removeItem("promos_pro_user");
    localStorage.removeItem("promos_pro_token");
  };

  return (
    <AuthContext.Provider value={{ 
      user, 
      loading, 
      userRole: user?.role || null, 
      tenantId: user?.tenantId || null, 
      signIn, 
      signUp, 
      updateUser,
      logout 
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  
  const { userRole } = context;

  return { 
    ...context, 
    isSuperAdmin: userRole === "super_admin",
    isTenantServiceAdmin: userRole === "tenant_service_admin",
    isTenantAdmin: userRole === "tenant_admin",
    isCompliance: userRole === "tenant_compliance_officer",
    isAccountAdmin: userRole === "tenant_account_admin",
    isCustomer: userRole === "customer",
    isAdmin: ["super_admin", "tenant_service_admin", "tenant_admin"].includes(userRole || ""),
    hasRole: (roles: string[]) => roles.includes(userRole || ""),
  };
};
