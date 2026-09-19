import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import { loginUser, signupUser } from "../services/authService";
import { clearUserSession, getAuthState } from "../utils/storage";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => getAuthState());
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setSession(getAuthState());
    setIsLoading(false);
  }, []);

  const refreshSession = (nextSession) => {
    setSession({
      token: nextSession?.token ?? "",
      user: nextSession?.user ?? null,
      isAuthenticated: Boolean(nextSession?.token && nextSession?.user),
    });
  };

  const login = async (credentials) => {
    setIsLoading(true);
    try {
      const response = await loginUser(credentials);
      refreshSession(response);
      return response;
    } finally {
      setIsLoading(false);
    }
  };

  const signup = async (payload) => {
    setIsLoading(true);
    try {
      const response = await signupUser(payload);
      refreshSession(response);
      return response;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    clearUserSession();
    setSession({ token: "", user: null, isAuthenticated: false });
  };

  const updateUser = (nextUser) => {
    setSession((previous) => ({
      ...previous,
      user: nextUser,
      isAuthenticated: Boolean(previous.token && nextUser),
    }));
  };

  const value = useMemo(
    () => ({ ...session, isLoading, login, signup, logout, updateUser }),
    [session, isLoading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within an AuthProvider");
  return context;
}
