import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import {
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";

export default function PacienteDashboard() {
  const router = useRouter();

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ paddingBottom: 50 }}
      showsVerticalScrollIndicator={false}
    >
      {/* Encabezado */}
      <View style={styles.header}>
        <Text style={styles.headerEmoji}>👋</Text>
        <Text style={styles.titulo}>Mi Panel de Bienestar</Text>
        <Text style={styles.subtitulo}>¿Qué deseas revisar hoy?</Text>
      </View>

      {/* 1. Mi Perfil Médico */}
      <TouchableOpacity
        style={[styles.card, { borderLeftColor: "#1565C0" }]}
        onPress={() => router.push("/perfil-medico" as any)}
        activeOpacity={0.75}
      >
        <View style={styles.cardContent}>
          <View style={[styles.iconWrap, { backgroundColor: "#E3F0FF" }]}>
            <Ionicons name="medical" size={38} color="#1565C0" />
          </View>
          <View style={styles.textContainer}>
            <Text style={styles.cardTitulo}>Mi Perfil Médico</Text>
            <Text style={styles.cardDescripcion}>
              Ver y actualizar mis datos de salud
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={28} color="#9AA5B4" />
        </View>
      </TouchableOpacity>

      {/* 2. Mis Recetas Médicas */}
      <TouchableOpacity
        style={[styles.card, { borderLeftColor: "#2E7D32" }]}
        onPress={() => router.push("/mis-tratamientos?filtro=Médica" as any)}
        activeOpacity={0.75}
      >
        <View style={styles.cardContent}>
          <View style={[styles.iconWrap, { backgroundColor: "#E8F5E9" }]}>
            <Ionicons name="document-text" size={38} color="#2E7D32" />
          </View>
          <View style={styles.textContainer}>
            <Text style={styles.cardTitulo}>Mis Recetas Médicas</Text>
            <Text style={styles.cardDescripcion}>
              Medicamentos e indicaciones del Doctor
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={28} color="#9AA5B4" />
        </View>
      </TouchableOpacity>

      {/* 3. Rutinas de Ejercicio */}
      <TouchableOpacity
        style={[styles.card, { borderLeftColor: "#0277BD" }]}
        onPress={() => router.push("/mis-tratamientos?filtro=Terapia Fisio" as any)}
        activeOpacity={0.75}
      >
        <View style={styles.cardContent}>
          <View style={[styles.iconWrap, { backgroundColor: "#E1F5FE" }]}>
            <Ionicons name="fitness" size={38} color="#0277BD" />
          </View>
          <View style={styles.textContainer}>
            <Text style={styles.cardTitulo}>Mis Ejercicios</Text>
            <Text style={styles.cardDescripcion}>
              Rutina asignada por el Terapeuta
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={28} color="#9AA5B4" />
        </View>
      </TouchableOpacity>

      {/* 4. Mi Nutrición */}
      <TouchableOpacity
        style={[styles.card, { borderLeftColor: "#E65100" }]}
        onPress={() => router.push("/mis-tratamientos?filtro=Nutricion" as any)}
        activeOpacity={0.75}
      >
        <View style={styles.cardContent}>
          <View style={[styles.iconWrap, { backgroundColor: "#FFF3E0" }]}>
            <Ionicons name="nutrition" size={38} color="#E65100" />
          </View>
          <View style={styles.textContainer}>
            <Text style={styles.cardTitulo}>Mi Plan de Nutrición</Text>
            <Text style={styles.cardDescripcion}>
              Dieta y consejos del Nutriólogo
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={28} color="#9AA5B4" />
        </View>
      </TouchableOpacity>

      {/* 5. Historial de Progreso ← NUEVO */}
      <TouchableOpacity
        style={[styles.card, { borderLeftColor: "#1565C0" }]}
        onPress={() => router.push("/historial-progreso" as any)}
        activeOpacity={0.75}
      >
        <View style={styles.cardContent}>
          <View style={[styles.iconWrap, { backgroundColor: "#E3F0FF" }]}>
            <Ionicons name="stats-chart-outline" size={38} color="#1565C0" />
          </View>
          <View style={styles.textContainer}>
            <Text style={styles.cardTitulo}>Mi Historial de Progreso</Text>
            <Text style={styles.cardDescripcion}>
              Peso, calorías y exportar reporte PDF
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={28} color="#9AA5B4" />
        </View>
      </TouchableOpacity>

      {/* 6. Enfermedades Frecuentes */}
      <TouchableOpacity
        style={[styles.card, { borderLeftColor: "#6A1B9A" }]}
        onPress={() => router.push("/enfermedades" as any)}
        activeOpacity={0.75}
      >
        <View style={styles.cardContent}>
          <View style={[styles.iconWrap, { backgroundColor: "#F3E5F5" }]}>
            <Ionicons name="medkit" size={38} color="#6A1B9A" />
          </View>
          <View style={styles.textContainer}>
            <Text style={styles.cardTitulo}>Enfermedades Frecuentes</Text>
            <Text style={styles.cardDescripcion}>
              Información sobre enfermedades comunes
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={28} color="#9AA5B4" />
        </View>
      </TouchableOpacity>

      {/* 7. Juegos */}
      <TouchableOpacity
        style={[styles.card, { borderLeftColor: "#7C3AED" }]}
        onPress={() => router.push("/juegos" as any)}
        activeOpacity={0.75}
      >
        <View style={styles.cardContent}>
          <View style={[styles.iconWrap, { backgroundColor: "#EDE9FE" }]}>
            <Ionicons name="game-controller" size={38} color="#7C3AED" />
          </View>
          <View style={styles.textContainer}>
            <Text style={styles.cardTitulo}>Juegos</Text>
            <Text style={styles.cardDescripcion}>
              Ejercita tu mente y diviértete
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={28} color="#9AA5B4" />
        </View>
      </TouchableOpacity>

      {/* Cerrar Sesión */}
      <TouchableOpacity
        style={styles.botonSalir}
        onPress={() => router.replace("/")}
        activeOpacity={0.8}
      >
        <Ionicons name="log-out-outline" size={26} color="#C62828" />
        <Text style={styles.textoSalir}>Cerrar Sesión</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F0F4F8" },
  header: {
    backgroundColor: "#1565C0",
    paddingTop: 60,
    paddingBottom: 32,
    paddingHorizontal: 24,
    alignItems: "center",
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    marginBottom: 24,
  },
  headerEmoji: { fontSize: 52, marginBottom: 10 },
  titulo: {
    fontSize: 30,
    fontWeight: "900",
    color: "#FFFFFF",
    textAlign: "center",
    marginBottom: 6,
  },
  subtitulo: {
    fontSize: 18,
    color: "rgba(255,255,255,0.85)",
    textAlign: "center",
  },
  card: {
    backgroundColor: "#FFFFFF",
    marginHorizontal: 16,
    marginBottom: 14,
    borderRadius: 20,
    borderLeftWidth: 8,
    padding: 20,
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
  },
  cardContent: {
    flexDirection: "row",
    alignItems: "center",
  },
  iconWrap: {
    width: 64,
    height: 64,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 16,
  },
  textContainer: { flex: 1 },
  cardTitulo: {
    fontSize: 22,
    fontWeight: "800",
    color: "#1A1A2E",
    marginBottom: 4,
  },
  cardDescripcion: {
    fontSize: 16,
    color: "#4A4A6A",
    lineHeight: 22,
  },
  botonSalir: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    marginHorizontal: 16,
    marginTop: 10,
    marginBottom: 10,
    paddingVertical: 20,
    backgroundColor: "#FFFFFF",
    borderWidth: 2,
    borderColor: "#C62828",
    borderRadius: 20,
  },
  textoSalir: {
    fontSize: 20,
    color: "#C62828",
    fontWeight: "800",
  },
});
