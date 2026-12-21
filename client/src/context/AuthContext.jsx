import {
  useEffect,
  useMemo,
  useCallback,
  useState,
} from "react";

import { loginUser, signupUser } from "../services/authService";
import { clearUserSession, getAuthState, saveUserSession } from "../utils/storage";
import AuthContext from "./authContextStore";

export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => getAuthState());
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const handleExpiredSession = () => {
      clearUserSession();
      setSession({ token: "", user: null, isAuthenticated: false });
    };
    window.addEventListener("vivamate:session-expired", handleExpiredSession);
    return () => window.removeEventListener("vivamate:session-expired", handleExpiredSession);
  }, []);

  const refreshSession = useCallback((nextSession) => {
    setSession({
      token: nextSession?.token ?? "",
      user: nextSession?.user ?? null,
      isAuthenticated: Boolean(nextSession?.token && nextSession?.user),
    });
  }, []);

  const login = useCallback(async (credentials) => {
    setIsLoading(true);
    try {
      const response = await loginUser(credentials);
      refreshSession(response);
      return response;
    } finally {
      setIsLoading(false);
    }
  }, [refreshSession]);

  const signup = useCallback(async (payload) => {
    setIsLoading(true);
    try {
      const response = await signupUser(payload);
      refreshSession(response);
      return response;
    } finally {
      setIsLoading(false);
    }
  }, [refreshSession]);

  const logout = useCallback(() => {
    clearUserSession();
    setSession({ token: "", user: null, isAuthenticated: false });
  }, []);

  const updateUser = useCallback((nextUser) => {
    setSession((previous) => {
      const updated = saveUserSession({ token: previous.token, user: nextUser });
      return { ...previous, ...updated };
    });
  }, []);

  const value = useMemo(
    () => ({ ...session, isLoading, login, signup, logout, updateUser }),
    [session, isLoading, login, signup, logout, updateUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}