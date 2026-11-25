import { InstrumentSans_400Regular, InstrumentSans_500Medium, InstrumentSans_600SemiBold } from "@expo-google-fonts/instrument-sans";
import { Literata_400Regular, Literata_400Regular_Italic, Literata_600SemiBold, useFonts } from "@expo-google-fonts/literata";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { LockScreen } from "@/components/lock-screen";
import { ApiError } from "@/lib/api";
import { AuthProvider, useAuth } from "@/lib/auth";
import { useAppLock } from "@/lib/lock";
import { SettingsProvider, useSettings } from "@/lib/settings";
import { fonts } from "@/lib/theme";
import { useColors } from "@/lib/ui-context";

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Literata_400Regular,
    Literata_400Regular_Italic,
    Literata_600SemiBold,
    InstrumentSans_400Regular,
    InstrumentSans_500Medium,
    InstrumentSans_600SemiBold,
  });
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            // Auth errors won't fix themselves; network errors are worth a couple of retries.
            retry: (n, e) => !(e instanceof ApiError && e.status >= 400 && e.status < 500) && n < 2,
          },
        },
      }),
  );

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <SettingsProvider>
            <AuthProvider>
              <Root fontsLoaded={fontsLoaded} />
            </AuthProvider>
          </SettingsProvider>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

function Root({ fontsLoaded }: { fontsLoaded: boolean }) {
  const { user, ready } = useAuth();
  const { ready: settingsReady } = useSettings();
  const { c, dark } = useColors();
  const lock = useAppLock();
  const loaded = fontsLoaded && ready && settingsReady;

  useEffect(() => {
    if (loaded) SplashScreen.hideAsync();
  }, [loaded]);
  if (!loaded) return null;

  const signedIn = Boolean(user);
  const needsPassword = Boolean(user?.mustChangePassword);

  return (
    <>
      <StatusBar style={dark ? "light" : "dark"} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: c.paper },
          headerTintColor: c.ink,
          headerTitleStyle: { fontFamily: fonts.bookSemi, color: c.ink },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: c.paper },
        }}
      >
        <Stack.Protected guard={!signedIn}>
          <Stack.Screen name="login" options={{ headerShown: false }} />
        </Stack.Protected>
        <Stack.Protected guard={signedIn && needsPassword}>
          <Stack.Screen name="change-password" options={{ headerShown: false }} />
        </Stack.Protected>
        <Stack.Protected guard={signedIn && !needsPassword}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="entry/[id]" options={{ title: "" }} />
          <Stack.Screen name="trash" />
          <Stack.Screen name="users" />
        </Stack.Protected>
      </Stack>
      {signedIn && lock.locked && <LockScreen onUnlock={lock.unlock} />}
    </>
  );
}
