import {
  SchibstedGrotesk_400Regular,
  SchibstedGrotesk_500Medium,
  SchibstedGrotesk_700Bold,
  useFonts,
} from "@expo-google-fonts/schibsted-grotesk";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { DefaultTheme, Stack, ThemeProvider } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { languagePreference } from "@/i18n/language";
import { Toasts } from "@/components/Toasts";
import { ApiError } from "@/lib/api";
import { SessionProvider } from "@/lib/session";
import { paintBrowser, themePreference, useMode, useTheme } from "@/lib/theme";

/** Trying again only helps when the problem can go away by itself. */
const shouldRetry = (attempts: number, error: Error) =>
  attempts < 2 &&
  !(
    error instanceof ApiError &&
    ["UNAUTHENTICATED", "NOT_FOUND"].includes(error.code)
  );

export default function RootLayout() {
  const [fontsLoaded, fontsError] = useFonts({
    SchibstedGrotesk_400Regular,
    SchibstedGrotesk_500Medium,
    SchibstedGrotesk_700Bold,
  });
  const [queryClient] = useState(
    () =>
      new QueryClient({ defaultOptions: { queries: { retry: shouldRetry } } })
  );
  // Without them, everything would appear in English and then change
  const language = languagePreference.use();
  const theme = themePreference.use();
  const mode = useMode();
  const { ground } = useTheme();
  useEffect(() => paintBrowser(mode), [mode]);
  if ((!fontsLoaded && !fontsError) || !language || !theme) return null;
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <SessionProvider>
          <StatusBar style={mode === "dark" ? "light" : "dark"} />
          {/* What is seen of a page while it loads */}
          <ThemeProvider
            value={{
              ...DefaultTheme,
              dark: mode === "dark",
              colors: { ...DefaultTheme.colors, background: ground },
            }}
          >
            <Stack
              screenOptions={{
                headerShown: false,
                contentStyle: { backgroundColor: ground },
              }}
            />
            <Toasts />
          </ThemeProvider>
        </SessionProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
