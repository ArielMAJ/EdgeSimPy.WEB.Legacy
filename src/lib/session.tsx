import { useQueryClient } from "@tanstack/react-query";
import {
  ReactNode,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { ApiError, graphql, mutations } from "./api";
import { tokenStorage } from "./token-storage";

interface Session {
  /** undefined while the saved session is being read */
  token: string | null | undefined;
  login: (email: string, password: string) => Promise<void>;
  register: (
    fullName: string,
    email: string,
    password: string
  ) => Promise<void>;
  logout: () => Promise<void>;
  /** Calls the API as the logged in user */
  request: <T>(
    query: string,
    variables?: Record<string, unknown>
  ) => Promise<T>;
}

const SessionContext = createContext<Session | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null | undefined>(undefined);
  const queryClient = useQueryClient();

  useEffect(() => {
    tokenStorage
      .read()
      .catch(() => null)
      .then(setToken);
  }, []);

  const logout = useCallback(async () => {
    setToken(null);
    queryClient.clear();
    await tokenStorage.clear();
  }, [queryClient]);

  const login = useCallback(async (email: string, password: string) => {
    const { loginRequest } = await graphql<{
      loginRequest: { accessToken: string };
    }>(mutations.login, { input: { email: email.trim(), password } });
    await tokenStorage.save(loginRequest.accessToken);
    setToken(loginRequest.accessToken);
  }, []);

  const register = useCallback(
    async (fullName: string, email: string, password: string) => {
      await graphql(mutations.register, {
        input: { fullName: fullName.trim(), email: email.trim(), password },
      });
      await login(email, password);
    },
    [login]
  );

  const request = useCallback(
    async <T,>(query: string, variables?: Record<string, unknown>) => {
      try {
        return await graphql<T>(query, variables, token);
      } catch (error) {
        if (error instanceof ApiError && error.code === "UNAUTHENTICATED") {
          await logout();
        }
        throw error;
      }
    },
    [token, logout]
  );

  const session = useMemo(
    () => ({ token, login, register, logout, request }),
    [token, login, register, logout, request]
  );
  return (
    <SessionContext.Provider value={session}>
      {children}
    </SessionContext.Provider>
  );
}

export function useSession(): Session {
  const session = useContext(SessionContext);
  if (!session) throw new Error("useSession needs a SessionProvider");
  return session;
}
