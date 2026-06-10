/**
 * notificaciones.ts
 * Coloca este archivo en la raíz del proyecto, junto a firebaseConfig.js
 *
 * Funciones exportadas:
 *   pedirPermisosNotificaciones()         — pide permisos al OS
 *   notificarPlanNuevo(tipo)              — notificación inmediata al guardar plan
 *   programarRecordatoriosMedicamento()   — recordatorio diario por cada toma
 *   programarRecordatoriosRutina()        — recordatorio semanal por día con ejercicios
 *   programarRecordatoriosDieta()         — recordatorio 3 veces al día
 *   cancelarRecordatorios(ids)            — cancela IDs anteriores (evita duplicados)
 *   cancelarTodasLasNotificaciones()      — limpia todo
 */

import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

// ─────────────────────────────────────────────────────────────
// 1. Pedir permisos
// ─────────────────────────────────────────────────────────────
export async function pedirPermisosNotificaciones(): Promise<boolean> {
  // Canal Android (requerido para que aparezcan en Android 8+)
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("recordatorios-salud", {
      name: "Recordatorios de salud",
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 300, 200, 300],
      lightColor: "#208AEF",
      sound: "default",
    });
  }

  const { status: statusActual } = await Notifications.getPermissionsAsync();
  if (statusActual === "granted") return true;

  const { status: statusNuevo } = await Notifications.requestPermissionsAsync();
  return statusNuevo === "granted";
}

// ─────────────────────────────────────────────────────────────
// 2. Notificación inmediata al guardar un plan
//    Llama esto justo después del setDoc en Firestore
// ─────────────────────────────────────────────────────────────
export async function notificarPlanNuevo(
  tipo: "Médica" | "Nutricion" | "Terapia Fisio",
): Promise<void> {
  const config: Record<string, { titulo: string; cuerpo: string }> = {
    Médica: {
      titulo: "💊 Nueva receta médica",
      cuerpo:
        "Tu doctor actualizó tu receta. Ábrela para ver tus medicamentos.",
    },
    Nutricion: {
      titulo: "🥗 Nuevo plan de nutrición",
      cuerpo: "Tu nutriólogo actualizó tu dieta. Revísala en la app.",
    },
    "Terapia Fisio": {
      titulo: "🏃 Nueva rutina de ejercicios",
      cuerpo: "Tu terapeuta programó ejercicios para esta semana. ¡A moverse!",
    },
  };

  const { titulo, cuerpo } = config[tipo] ?? {
    titulo: "📋 Plan actualizado",
    cuerpo: "Tu especialista actualizó tu plan de salud.",
  };

  await Notifications.scheduleNotificationAsync({
    content: {
      title: titulo,
      body: cuerpo,
      sound: true,
      data: { tipo },
      ...(Platform.OS === "android" && { channelId: "recordatorios-salud" }),
    },
    trigger: null, // Inmediata
  });
}

// ─────────────────────────────────────────────────────────────
// 3. Recordatorios de medicamentos
//    Primera toma a las 8:00 AM, luego cada `frecuenciaHoras`
//    Devuelve los IDs creados para poder cancelarlos después
// ─────────────────────────────────────────────────────────────
interface MedicamentoInfo {
  nombre: string;
  frecuenciaHoras: string;
}

/*export async function programarRecordatoriosMedicamento(
  medicamentos: MedicamentoInfo[]
): Promise<string[]> {
  const ids: string[] = [];

  for (const med of medicamentos) {
    if (!med.nombre.trim()) continue;
    const frecuencia = parseInt(med.frecuenciaHoras) || 8;

    // Calcular qué horas del día toca (desde 8:00 AM)
    const horasDelDia: number[] = [];
    for (let h = 8; h < 24; h += frecuencia) {
      horasDelDia.push(h);
    }

    for (const hora of horasDelDia) {
      const id = await Notifications.scheduleNotificationAsync({
        content: {
          title: "💊 Hora de tu medicamento",
          body: `Es momento de tomar: ${med.nombre}`,
          sound: true,
          data: { tipo: "medicamento", nombre: med.nombre },
          ...(Platform.OS === "android" && { channelId: "recordatorios-salud" }),
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DAILY,
          hour: hora,
          minute: 0,
        },
      });
      ids.push(id);
    }
  }

  return ids;
}
*/
// ─────────────────────────────────────────────────────────────
// 4. Recordatorios de rutina de fisioterapia
//    Un recordatorio a las 9:00 AM cada día que tenga ejercicios
// ─────────────────────────────────────────────────────────────

// Expo usa 1=Domingo, 2=Lunes ... 7=Sábado
const DIA_A_WEEKDAY: Record<string, number> = {
  Domingo: 1,
  Lunes: 2,
  Martes: 3,
  Miércoles: 4,
  Jueves: 5,
  Viernes: 6,
  Sábado: 7,
};

type RutinaFisio = Record<string, { nombre: string }[]>;

/*export async function programarRecordatoriosRutina(
  rutina: RutinaFisio
): Promise<string[]> {
  const ids: string[] = [];

  for (const [dia, ejercicios] of Object.entries(rutina)) {
    if (!ejercicios || ejercicios.length === 0) continue;

    const weekday = DIA_A_WEEKDAY[dia];
    if (!weekday) continue;

    // Armar texto con los primeros 2 ejercicios
    const nombres = ejercicios.slice(0, 2).map((e) => e.nombre).join(", ");
    const extra = ejercicios.length > 2 ? ` y ${ejercicios.length - 2} más` : "";

    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: "🏃 ¡Día de ejercicios!",
        body: `Hoy toca: ${nombres}${extra}. ¡Tú puedes!`,
        sound: true,
        data: { tipo: "rutina", dia },
        ...(Platform.OS === "android" && { channelId: "recordatorios-salud" }),
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
        weekday,
        hour: 9,
        minute: 0,
      },
    });
    ids.push(id);
  }

  return ids;
}
*/
// ─────────────────────────────────────────────────────────────
// 5. Recordatorios de dieta — 3 veces al día
// ─────────────────────────────────────────────────────────────
/*export async function programarRecordatoriosDieta(): Promise<string[]> {
  const ids: string[] = [];

  const horarios = [
    { hora: 7,  minuto: 30, comida: "el desayuno" },
    { hora: 13, minuto: 30, comida: "la comida"   },
    { hora: 19, minuto: 30, comida: "la cena"     },
  ];

  for (const { hora, minuto, comida } of horarios) {
    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: `🥗 Hora de ${comida}`,
        body: `Recuerda seguir tu plan de nutrición para ${comida}.`,
        sound: true,
        data: { tipo: "dieta" },
        ...(Platform.OS === "android" && { channelId: "recordatorios-salud" }),
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: hora,
        minute: minuto,
      },
    });
    ids.push(id);
  }

  return ids;
}

// ─────────────────────────────────────────────────────────────
// 6. Cancelar recordatorios anteriores (evita duplicados)
//    Guarda los IDs en Firestore o AsyncStorage y pásalos aquí
//    antes de programar nuevos.
// ─────────────────────────────────────────────────────────────
export async function cancelarRecordatorios(ids: string[]): Promise<void> {
  for (const id of ids) {
    try {
      await Notifications.cancelScheduledNotificationAsync(id);
    } catch (_) {
      // Si ya fue cancelada, ignorar el error
    }
  }
}

export async function cancelarTodasLasNotificaciones(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
}*/
