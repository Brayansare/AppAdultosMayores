import { DarkTheme, DefaultTheme, ThemeProvider } from "expo-router";
import { useColorScheme } from "react-native";

import { AnimatedSplashOverlay } from "@/components/animated-icon";
import AppTabs from "@/components/app-tabs";

// ─── NOTIFICACIONES ────────────────────────────────────────────────────────
// EXPO GO: comentado — Expo Go SDK 53+ ya no soporta notificaciones.
// APK REAL: descomenta todo lo marcado con "EXPO GO" para activarlas.
//
// import * as Notifications from "expo-notifications";
// import { useEffect, useRef } from "react";
//
// Notifications.setNotificationHandler({
//   handleNotification: async () => ({
//     shouldShowAlert: true,
//     shouldPlaySound: true,
//     shouldSetBadge: true,
//     shouldShowBanner: true,
//     shouldShowList: true,
//   }),
// });
// ───────────────────────────────────────────────────────────────────────────

export default function TabLayout() {
  const colorScheme = useColorScheme();

  // EXPO GO: comentado
  // const notificationListener = useRef<ReturnType<
  //   typeof Notifications.addNotificationReceivedListener
  // > | null>(null);
  // const responseListener = useRef<ReturnType<
  //   typeof Notifications.addNotificationResponseReceivedListener
  // > | null>(null);

  // EXPO GO: comentado
  // useEffect(() => {
  //   Notifications.setNotificationHandler({
  //     handleNotification: async () => ({
  //       shouldShowAlert: true,
  //       shouldPlaySound: true,
  //       shouldSetBadge: true,
  //       shouldShowBanner: true,
  //       shouldShowList: true,
  //     }),
  //   });
  //   notificationListener.current =
  //     Notifications.addNotificationReceivedListener((notification) => {
  //       console.log("Notificacion recibida:", notification.request.content.title);
  //     });
  //   responseListener.current =
  //     Notifications.addNotificationResponseReceivedListener((response) => {
  //       console.log("Notificacion tocada:", response.notification.request.content.data);
  //     });
  //   return () => {
  //     notificationListener.current?.remove();
  //     responseListener.current?.remove();
  //   };
  // }, []);

  return (
    <ThemeProvider value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
      <AnimatedSplashOverlay />
      <AppTabs />
    </ThemeProvider>
  );
}
