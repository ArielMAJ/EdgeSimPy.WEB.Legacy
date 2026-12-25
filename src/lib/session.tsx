import { useQueryClient } from "@tanstack/react-query";
import {
  ReactNode,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { accountOf } from "./account-of";
import { ApiError, graphql, mutations } from "./api";
import { tokenStorage } from "./token-storage";

type Ending = "expired" | "elsewhere";
const isEnding = (why: string | null): why is Ending =>
  why === "expired" || why === "elsewhere";

interface Session {
  /** undefined while the saved session is being read */
  token: string | null | undefined;
  /** Which account it is, only to keep apart what stays in this browser */
  account: string | null;
  /** Why the last login ended, when the person didn't ask for it */
  ended: Ending | null;
  /** After the person was told, so that it is only said once */
  forgetEnding: () => void;
  /** Who was here before nobody was. Null when nobody was */
  left: string | null;
  login: (email: string, password: string) => Promise<void>;
  /** With a login that the server already gave */
  enter: (token: string) => Promise<void>;
  /** Only creates the account. Logging in comes after */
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
  const [ended, setEnded] = useState<Ending | null>(null);
  const [left, setLeft] = useState<string | null>(null);
  const queryClient = useQueryClient();
  /** The one in use now, for requests that started before it changed */
  const current = useRef<string | null>(null);

  const change = useCallback(
    (next: string | null) => {
      const before = accountOf(current.current);
      // With nobody before there is nothing to hide, and the page that is opening would
      // lose the answers it waits for
      if (current.current && accountOf(next) !== before) queryClient.clear();
      setLeft(before);
      current.current = next;
      setToken(next);
    },
    [queryClient]
  );

  useEffect(() => {
    const open = async () => {
      const saved = await tokenStorage.read().catch(() => null);
      const why = await tokenStorage.takeEnding().catch(() => null);
      if (!saved && isEnding(why)) setEnded(why);
      change(saved);
    };
    void open();
  }, [change]);

  const forgetEnding = useCallback(() => setEnded(null), []);

  const logout = useCallback(async () => {
    const leaving = current.current;
    setEnded(null);
    change(null);
    // Leaving doesn't wait for the server, or fail without it
    if (leaving) graphql(mutations.logOut, {}, leaving).catch(() => null);
    await tokenStorage.clear();
  }, [change]);

  const enter = useCallback(
    async (next: string) => {
      await tokenStorage.save(next);
      setEnded(null);
      change(next);
    },
    [change]
  );

  const login = useCallback(
    async (email: string, password: string) => {
      const { loginRequest } = await graphql<{
        loginRequest: { accessToken: string };
      }>(mutations.login, { input: { email: email.trim(), password } });
      await enter(loginRequest.accessToken);
    },
    [enter]
  );

  const register = useCallback(
    async (fullName: string, email: string, password: string) => {
      await graphql(mutations.register, {
        input: { fullName: fullName.trim(), email: email.trim(), password },
      });
    },
    []
  );

  const request = useCallback(
    async <T,>(query: string, variables?: Record<string, unknown>) => {
      try {
        return await graphql<T>(query, variables, token);
      } catch (error) {
        if (!(error instanceof ApiError) || error.code !== "UNAUTHENTICATED") {
          throw error;
        }
        const saved = await tokenStorage.read().catch(() => null);
        if (saved && saved !== token) {
          // Someone logged in again in another tab of this browser
          change(saved);
          if (accountOf(saved) === accountOf(token)) {
            return graphql<T>(query, variables, saved);
          }
        } else if (token && current.current === token) {
          const why = error.reason === "REPLACED" ? "elsewhere" : "expired";
          setEnded(why);
          change(null);
          await tokenStorage.clear(why);
        }
        throw error;
      }
    },
    [token, change]
  );

  const session = useMemo(
    () => ({
      token,
      account: accountOf(token),
      ended,
      forgetEnding,
      left,
      login,
      enter,
      register,
      logout,
      request,
    }),
    [token, ended, forgetEnding, left, login, enter, register, logout, request]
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
