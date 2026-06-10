import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import {
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

const JUEGOS_INTERNOS = [
  {
    id: "memoria",
    emoji: "🃏",
    titulo: "Memoria",
    desc: "Encuentra las parejas de tarjetas",
    color: "#7C3AED",
    fondo: "#EDE9FE",
    ruta: "/juego-memoria",
  },
  {
    id: "sopa",
    emoji: "🔤",
    titulo: "Sopa de Letras",
    desc: "Encuentra las palabras escondidas",
    color: "#0891B2",
    fondo: "#E0F2FE",
    ruta: "/juego-sopa",
  },
  {
    id: "sudoku",
    emoji: "🔢",
    titulo: "Sudoku Fácil",
    desc: "Completa el tablero 4×4",
    color: "#15803D",
    fondo: "#DCFCE7",
    ruta: "/juego-sudoku",
  },
];

const LINKS_EXTERNOS = [
  {
    emoji: "🎮",
    titulo: "Juegos AARP",
    desc: "Crucigramas, mahjong y más",
    url: "https://games.aarp.org",
    color: "#EA580C",
  },
  {
    emoji: "🧩",
    titulo: "Lumosity",
    desc: "Entrenamiento mental científico",
    url: "https://www.lumosity.com",
    color: "#2563EB",
  },
  {
    emoji: "🎯",
    titulo: "Puzzle Baron",
    desc: "Acrostics, kakuro y lógica",
    url: "https://www.puzzlebaron.com",
    color: "#9333EA",
  },
];

export default function JuegosScreen() {
  const router = useRouter();

  return (
    <ScrollView style={s.container} showsVerticalScrollIndicator={false}>
      {/* Header */}
      <View style={s.header}>
        <TouchableOpacity style={s.btnBack} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#7C3AED" />
        </TouchableOpacity>
        <Text style={s.headerEmoji}>🎉</Text>
        <Text style={s.headerTitulo}>Juegos</Text>
        <Text style={s.headerSub}>Ejercita tu mente y diviértete</Text>
      </View>

      {/* Juegos internos */}
      <View style={s.seccion}>
        <Text style={s.seccionTitulo}>🎮 Jugar ahora</Text>
        {JUEGOS_INTERNOS.map((j) => (
          <TouchableOpacity
            key={j.id}
            style={[
              s.juegoCard,
              { backgroundColor: j.fondo, borderColor: j.color + "40" },
            ]}
            onPress={() => router.push(j.ruta as any)}
            activeOpacity={0.8}
          >
            <View style={[s.juegoIcono, { backgroundColor: j.color }]}>
              <Text style={s.juegoEmoji}>{j.emoji}</Text>
            </View>
            <View style={s.juegoTexto}>
              <Text style={[s.juegoTitulo, { color: j.color }]}>
                {j.titulo}
              </Text>
              <Text style={s.juegoDesc}>{j.desc}</Text>
            </View>
            <Ionicons name="chevron-forward" size={24} color={j.color} />
          </TouchableOpacity>
        ))}
      </View>

      {/* Links externos */}
      <View style={s.seccion}>
        <Text style={s.seccionTitulo}>🌐 Más juegos en línea</Text>
        <Text style={s.seccionSub}>Se abrirán en tu navegador</Text>
        {LINKS_EXTERNOS.map((l, i) => (
          <TouchableOpacity
            key={i}
            style={s.linkCard}
            onPress={() => Linking.openURL(l.url)}
            activeOpacity={0.8}
          >
            <View style={[s.linkIcono, { backgroundColor: l.color + "18" }]}>
              <Text style={s.linkEmoji}>{l.emoji}</Text>
            </View>
            <View style={s.linkTexto}>
              <Text style={s.linkTitulo}>{l.titulo}</Text>
              <Text style={s.linkDesc}>{l.desc}</Text>
            </View>
            <Ionicons name="open-outline" size={20} color="#A0AEC0" />
          </TouchableOpacity>
        ))}
      </View>

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F7F4FF" },

  header: {
    backgroundColor: "#7C3AED",
    paddingTop: 60,
    paddingBottom: 32,
    alignItems: "center",
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  btnBack: {
    position: "absolute",
    top: 54,
    left: 20,
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 6,
  },
  headerEmoji: { fontSize: 48, marginBottom: 8 },
  headerTitulo: { fontSize: 28, fontWeight: "900", color: "#fff" },
  headerSub: { fontSize: 16, color: "rgba(255,255,255,0.8)", marginTop: 4 },

  seccion: { paddingHorizontal: 20, marginTop: 28 },
  seccionTitulo: {
    fontSize: 22,
    fontWeight: "900",
    color: "#1A1A2E",
    marginBottom: 4,
  },
  seccionSub: { fontSize: 14, color: "#718096", marginBottom: 14 },

  // Juego interno
  juegoCard: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 20,
    padding: 18,
    marginBottom: 14,
    borderWidth: 1.5,
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 6,
  },
  juegoIcono: {
    width: 60,
    height: 60,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 16,
  },
  juegoEmoji: { fontSize: 30 },
  juegoTexto: { flex: 1 },
  juegoTitulo: { fontSize: 20, fontWeight: "900", marginBottom: 2 },
  juegoDesc: { fontSize: 15, color: "#4A5568" },

  // Link externo
  linkCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    elevation: 1,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  linkIcono: {
    width: 52,
    height: 52,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 14,
  },
  linkEmoji: { fontSize: 26 },
  linkTexto: { flex: 1 },
  linkTitulo: {
    fontSize: 17,
    fontWeight: "800",
    color: "#1A202C",
    marginBottom: 2,
  },
  linkDesc: { fontSize: 14, color: "#718096" },
});
