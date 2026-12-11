import { UserRole, type LoginDto, type UserFull } from "@carpark/shared";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { AdminAuthContext } from "./AdminAuthContext";
import { useServices } from "./ServiceContext";

export interface AdminAuthProviderProps {
  children: ReactNode;
}

/**
 * Manages administrator authentication state and enforces UserRole.ADMIN access.
 * @param props Provider children.
 */
export function AdminAuthProvider({ children }: AdminAuthProviderProps) {
  const { services, registerUnauthorizedHandler } = useServices();
  const [user, setUser] = useState<UserFull | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const clearSession = useCallback(async () => {
    await services.auth.logout();
    setUser(null);
  }, [services]);

  const refreshMe = useCallback(async (): Promise<UserFull | null> => {
    const token = await services.apiClient.getAccessToken();
    if (!token) {
      setUser(null);
      return null;
    }

    try {
      const profile = await services.users.getMe();
      if (profile.role !== UserRole.ADMIN) {
        await clearSession();
        return null;
      }
      setUser(profile);
      return profile;
    } catch {
      await clearSession();
      return null;
    }
  }, [services, clearSession]);

  useEffect(() => {
    let active = true;

    async function bootstrapSession() {
      const token = await services.apiClient.getAccessToken();
      if (!token) {
        if (active) {
          setUser(null);
          setIsLoading(false);
        }
        return;
      }

      try {
        const profile = await services.users.getMe();
        if (profile.role !== UserRole.ADMIN) {
          await services.auth.logout();
          if (active) {
            setUser(null);
          }
          return;
        }
        if (active) {
          setUser(profile);
        }
      } catch {
        await services.auth.logout();
        if (active) {
          setUser(null);
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void bootstrapSession();
    return () => {
      active = false;
    };
  }, [services]);

  useEffect(() => {
    return registerUnauthorizedHandler(() => {
      setUser(null);
    });
  }, [registerUnauthorizedHandler]);

  const login = useCallback(
    async (dto: LoginDto) => {
      const response = await services.auth.login(dto);
      if (response.user.role !== UserRole.ADMIN) {
        await services.auth.logout();
        setUser(null);
        throw new Error(
          "Access denied. Administrator privileges are required.",
        );
      }
      setUser(response.user);
    },
    [services],
  );

  const logout = useCallback(async () => {
    await clearSession();
  }, [clearSession]);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: user !== null,
      isLoading,
      login,
      logout,
      refreshMe,
    }),
    [user, isLoading, login, logout, refreshMe],
  );

  return (
    <AdminAuthContext.Provider value={value}>
      {children}
    </AdminAuthContext.Provider>
  );
}
