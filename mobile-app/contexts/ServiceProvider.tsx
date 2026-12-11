import {
  ApiClient,
  createServiceRegistry,
  type LoginDto,
  type ServiceRegistry,
  type UserFull,
} from "@carpark/shared";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { StyleSheet } from "react-native";
import { Portal, Snackbar, useTheme } from "react-native-paper";
import { SnackbarVariant } from "@/enums/snackbar-variant.enum";
import {
  clearStoredApiUrl,
  getDefaultApiUrl,
  getStoredApiUrl,
  saveStoredApiUrl,
} from "@/services/api-url-storage";
import { AsyncTokenStorage } from "@/services/async-token-storage";
import { ServiceContext } from "./ServiceContext";

export interface ServiceProviderProps {
  children: ReactNode;
}

interface SnackbarState {
  visible: boolean;
  message: string;
  variant: SnackbarVariant;
}

const SNACKBAR_DURATION_MS = 3500;

/**
 * Provides @carpark/shared services, AsyncStorage auth persistence, configurable API URL, and global Snackbar feedback.
 * @param props Provider children.
 */
export function ServiceProvider({ children }: ServiceProviderProps) {
  const theme = useTheme();
  const [apiUrl, setApiUrlState] = useState<string>(() => getDefaultApiUrl());
  const [user, setUser] = useState<UserFull | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [snackbar, setSnackbar] = useState<SnackbarState>({
    visible: false,
    message: "",
    variant: SnackbarVariant.INFO,
  });

  const handleUnauthorizedRef = useRef<() => void>(() => {
    setUser(null);
  });

  const services: ServiceRegistry = useMemo(() => {
    const tokenStorage = new AsyncTokenStorage();
    const apiClient = new ApiClient({
      baseUrl: getDefaultApiUrl(),
      tokenStorage,
      onUnauthorized: () => {
        handleUnauthorizedRef.current();
      },
    });
    return createServiceRegistry(apiClient);
  }, []);

  useEffect(() => {
    let active = true;

    async function bootstrapSession() {
      try {
        const storedUrl = await getStoredApiUrl();
        services.apiClient.baseUrl = storedUrl;
        if (active) {
          setApiUrlState(storedUrl);
        }

        const accessToken = await services.apiClient.getAccessToken();
        if (!accessToken) {
          if (active) {
            setUser(null);
          }
          return;
        }

        const profile = await services.users.getMe();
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

  const setApiUrl = useCallback(
    async (nextUrl: string) => {
      const persisted = await saveStoredApiUrl(nextUrl);
      services.apiClient.baseUrl = persisted;
      setApiUrlState(persisted);
    },
    [services],
  );

  const resetApiUrl = useCallback(async () => {
    const defaultUrl = await clearStoredApiUrl();
    services.apiClient.baseUrl = defaultUrl;
    setApiUrlState(defaultUrl);
  }, [services]);

  const signIn = useCallback(
    async (dto: LoginDto): Promise<UserFull> => {
      const response = await services.auth.login(dto);
      setUser(response.user);
      return response.user;
    },
    [services],
  );

  const signOut = useCallback(async () => {
    await services.auth.logout();
    setUser(null);
  }, [services]);

  const refreshUser = useCallback(async (): Promise<UserFull | null> => {
    const accessToken = await services.apiClient.getAccessToken();
    if (!accessToken) {
      setUser(null);
      return null;
    }

    try {
      const profile = await services.users.getMe();
      setUser(profile);
      return profile;
    } catch {
      return null;
    }
  }, [services]);

  const showSnackbar = useCallback(
    (message: string, variant: SnackbarVariant = SnackbarVariant.INFO) => {
      setSnackbar({
        visible: true,
        message,
        variant,
      });
    },
    [],
  );

  const dismissSnackbar = useCallback(() => {
    setSnackbar((prev) => ({ ...prev, visible: false }));
  }, []);

  const snackbarStyle = useMemo(() => {
    if (snackbar.variant === SnackbarVariant.ERROR) {
      return { backgroundColor: theme.colors.error };
    }
    if (snackbar.variant === SnackbarVariant.SUCCESS) {
      return { backgroundColor: theme.colors.secondary };
    }
    return undefined;
  }, [snackbar.variant, theme.colors.error, theme.colors.secondary]);

  const value = useMemo(
    () => ({
      services,
      user,
      isAuthenticated: user !== null,
      isLoading,
      apiUrl,
      setApiUrl,
      resetApiUrl,
      signIn,
      signOut,
      refreshUser,
      showSnackbar,
    }),
    [
      services,
      user,
      isLoading,
      apiUrl,
      setApiUrl,
      resetApiUrl,
      signIn,
      signOut,
      refreshUser,
      showSnackbar,
    ],
  );

  return (
    <ServiceContext.Provider value={value}>
      {children}
      <Portal>
        <Snackbar
          visible={snackbar.visible}
          onDismiss={dismissSnackbar}
          duration={SNACKBAR_DURATION_MS}
          style={[styles.snackbar, snackbarStyle]}
          action={{ label: "Dismiss", onPress: dismissSnackbar }}
        >
          {snackbar.message}
        </Snackbar>
      </Portal>
    </ServiceContext.Provider>
  );
}

const styles = StyleSheet.create({
  snackbar: {
    marginBottom: 16,
  },
});
