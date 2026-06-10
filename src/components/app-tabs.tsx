import { Stack } from "expo-router";

export default function AppTabs() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen name="explore" />
      <Stack.Screen name="registro-test" />
      <Stack.Screen name="paciente" />
      <Stack.Screen name="especialista" />
      <Stack.Screen name="mis-tratamientos" />
      <Stack.Screen name="enfermedades" />
      <Stack.Screen name="juegos" />
      <Stack.Screen name="juego-memoria" />
      <Stack.Screen name="juego-sopa" />
      <Stack.Screen name="juego-sudoku" />

      <Stack.Screen name="perfil-medico" options={{ presentation: "modal" }} />
      <Stack.Screen
        name="detalle-paciente"
        options={{ presentation: "modal" }}
      />
    </Stack>
  );
}
