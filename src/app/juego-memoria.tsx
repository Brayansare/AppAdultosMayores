import { useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  Animated,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

const EMOJIS_POOL = [
  "🌸", "🦋", "🍎", "⭐", "🌙", "🎈",
  "🐶", "🌺", "🍀", "🎵", "🌈", "🦜",
];

function generarTablero(pares: number) {
  const seleccion = EMOJIS_POOL.slice(0, pares);
  const cartas = [...seleccion, ...seleccion]
    .map((emoji, i) => ({ id: i, emoji, volteada: false, encontrada: false }))
    .sort(() => Math.random() - 0.5);
  return cartas;
}

type Carta = { id: number; emoji: string; volteada: boolean; encontrada: boolean };

function CartaView({
  carta,
  onPress,
  tamano,
}: {
  carta: Carta;
  onPress: () => void;
  tamano: number;
}) {
  const escala = useRef(new Animated.Value(1)).current;
  const volteada = carta.volteada || carta.encontrada;

  useEffect(() => {
    // Animación de "rebote" al voltear — funciona en Android y iOS
    if (volteada) {
      Animated.sequence([
        Animated.timing(escala, { toValue: 0.85, duration: 100, useNativeDriver: true }),
        Animated.spring(escala, { toValue: 1, friction: 4, useNativeDriver: true }),
      ]).start();
    }
  }, [volteada]);

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={carta.volteada || carta.encontrada}
      activeOpacity={0.75}
      style={{ width: tamano, height: tamano, margin: 6 }}
    >
      <Animated.View
        style={[
          s.carta,
          {
            width: tamano,
            height: tamano,
            backgroundColor: carta.encontrada
              ? "#D1FAE5"
              : volteada
              ? "#EDE9FE"
              : "#7C3AED",
            borderColor: carta.encontrada
              ? "#059669"
              : volteada
              ? "#7C3AED"
              : "#5B21B6",
            transform: [{ scale: escala }],
          },
        ]}
      >
        {volteada ? (
          <Text style={[s.cartaEmoji, { fontSize: tamano * 0.45 }]}>
            {carta.emoji}
          </Text>
        ) : (
          <Text style={s.cartaDorsoEmoji}>❓</Text>
        )}
      </Animated.View>
    </TouchableOpacity>
  );
}

export default function JuegoMemoriaScreen() {
  const router = useRouter();
  const [nivel, setNivel] = useState<4 | 6 | 8 | null>(null);
  const [cartas, setCartas] = useState<Carta[]>([]);
  const [seleccionadas, setSeleccionadas] = useState<number[]>([]);
  const [bloqueado, setBloqueado] = useState(false);
  const [movimientos, setMovimientos] = useState(0);
  const [ganado, setGanado] = useState(false);
  const [segundos, setSegundos] = useState(0);
  const timerRef = useRef<any>(null);

  useEffect(() => {
    if (nivel !== null && !ganado) {
      timerRef.current = setInterval(() => setSegundos((s) => s + 1), 1000);
    }
    return () => clearInterval(timerRef.current);
  }, [nivel, ganado]);

  const iniciar = (pares: 4 | 6 | 8) => {
    setNivel(pares);
    setCartas(generarTablero(pares));
    setSeleccionadas([]);
    setBloqueado(false);
    setMovimientos(0);
    setGanado(false);
    setSegundos(0);
  };

  const voltear = (id: number) => {
    if (bloqueado) return;
    const carta = cartas[id];
    if (carta.volteada || carta.encontrada) return;
    if (seleccionadas.length === 1 && seleccionadas[0] === id) return;

    const nuevas = cartas.map((c) =>
      c.id === id ? { ...c, volteada: true } : c
    );
    setCartas(nuevas);

    if (seleccionadas.length === 0) {
      setSeleccionadas([id]);
      return;
    }

    // Segunda carta
    const primera = seleccionadas[0];
    setMovimientos((m) => m + 1);
    setBloqueado(true);

    if (nuevas[primera].emoji === nuevas[id].emoji) {
      // Par encontrado
      const conEncontradas = nuevas.map((c) =>
        c.id === primera || c.id === id
          ? { ...c, encontrada: true, volteada: false }
          : c
      );
      setCartas(conEncontradas);
      setSeleccionadas([]);
      setBloqueado(false);
      if (conEncontradas.every((c) => c.encontrada)) {
        setGanado(true);
        clearInterval(timerRef.current);
      }
    } else {
      // No coinciden → voltear de nuevo
      setTimeout(() => {
        setCartas((prev) =>
          prev.map((c) =>
            c.id === primera || c.id === id
              ? { ...c, volteada: false }
              : c
          )
        );
        setSeleccionadas([]);
        setBloqueado(false);
      }, 1000);
    }
  };

  const formatTiempo = (s: number) =>
    `${Math.floor(s / 60).toString().padStart(2, "0")}:${(s % 60).toString().padStart(2, "0")}`;

  // Calcular tamaño de carta según nivel
  const cols = nivel === 4 ? 4 : nivel === 6 ? 4 : 4;
  const cartaTamano = nivel === 4 ? 88 : 80;

  // Pantalla de selección de nivel
  if (nivel === null) {
    return (
      <View style={s.container}>
        <TouchableOpacity style={s.btnBack} onPress={() => router.back()}>
          <Text style={s.btnBackTxt}>← Regresar</Text>
        </TouchableOpacity>
        <Text style={s.pantallaEmoji}>🃏</Text>
        <Text style={s.pantallaTitulo}>Juego de Memoria</Text>
        <Text style={s.pantallaSub}>Encuentra todas las parejas</Text>

        <Text style={s.nivelLabel}>Elige la dificultad:</Text>
        {([
          { pares: 4, label: "🟢  Fácil", desc: "8 tarjetas — Para empezar", color: "#15803D", fondo: "#DCFCE7" },
          { pares: 6, label: "🔵  Normal", desc: "12 tarjetas — Un poco más", color: "#1D4ED8", fondo: "#DBEAFE" },
          { pares: 8, label: "🟣  Difícil", desc: "16 tarjetas — Para expertos", color: "#9333EA", fondo: "#F3E8FF" },
        ] as const).map((n) => (
          <TouchableOpacity
            key={n.pares}
            style={[s.nivelCard, { backgroundColor: n.fondo, borderColor: n.color + "50" }]}
            onPress={() => iniciar(n.pares)}
            activeOpacity={0.8}
          >
            <Text style={[s.nivelNombre, { color: n.color }]}>{n.label}</Text>
            <Text style={s.nivelDesc}>{n.desc}</Text>
          </TouchableOpacity>
        ))}
      </View>
    );
  }

  return (
    <ScrollView style={s.container} contentContainerStyle={{ alignItems: "center", paddingBottom: 40 }}>
      {/* Barra superior */}
      <View style={s.barra}>
        <TouchableOpacity onPress={() => setNivel(null)} style={s.btnBarraBack}>
          <Text style={s.btnBarraTxt}>← Salir</Text>
        </TouchableOpacity>
        <View style={s.stats}>
          <View style={s.statItem}>
            <Text style={s.statNum}>{movimientos}</Text>
            <Text style={s.statLbl}>movimientos</Text>
          </View>
          <View style={s.statSep} />
          <View style={s.statItem}>
            <Text style={s.statNum}>{formatTiempo(segundos)}</Text>
            <Text style={s.statLbl}>tiempo</Text>
          </View>
        </View>
      </View>

      {/* Tablero */}
      {ganado ? (
        <View style={s.ganasteBox}>
          <Text style={s.ganasteEmoji}>🎉</Text>
          <Text style={s.ganasteTitulo}>¡Ganaste!</Text>
          <Text style={s.ganasteInfo}>{movimientos} movimientos · {formatTiempo(segundos)}</Text>
          <TouchableOpacity style={s.btnReiniciar} onPress={() => iniciar(nivel)}>
            <Text style={s.btnReiniciarTxt}>Jugar de nuevo</Text>
          </TouchableOpacity>
          <TouchableOpacity style={s.btnOtroNivel} onPress={() => setNivel(null)}>
            <Text style={s.btnOtroNivelTxt}>Cambiar nivel</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={s.tablero}>
          {cartas.map((c) => (
            <CartaView
              key={c.id}
              carta={c}
              onPress={() => voltear(c.id)}
              tamano={cartaTamano}
            />
          ))}
        </View>
      )}

      <TouchableOpacity style={s.btnReset} onPress={() => iniciar(nivel)}>
        <Text style={s.btnResetTxt}>🔄 Reiniciar</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F7F4FF" },

  // Selección nivel
  btnBack: { marginTop: 60, marginLeft: 20, alignSelf: "flex-start", marginBottom: 10 },
  btnBackTxt: { fontSize: 18, color: "#7C3AED", fontWeight: "700" },
  pantallaEmoji: { fontSize: 64, textAlign: "center", marginTop: 10 },
  pantallaTitulo: { fontSize: 32, fontWeight: "900", color: "#1A1A2E", textAlign: "center", marginTop: 8 },
  pantallaSub: { fontSize: 20, color: "#718096", textAlign: "center", marginTop: 4, marginBottom: 30 },
  nivelLabel: { fontSize: 18, fontWeight: "700", color: "#4A5568", marginBottom: 14, paddingHorizontal: 24 },
  nivelCard: {
    marginHorizontal: 24,
    marginBottom: 14,
    borderRadius: 18,
    padding: 22,
    borderWidth: 2,
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 6,
  },
  nivelNombre: { fontSize: 24, fontWeight: "900" },
  nivelDesc: { fontSize: 18, color: "#4A5568", marginTop: 6 },

  // Juego
  barra: {
    width: "100%",
    backgroundColor: "#7C3AED",
    paddingTop: 54,
    paddingBottom: 16,
    paddingHorizontal: 20,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  btnBarraBack: { backgroundColor: "rgba(255,255,255,0.2)", borderRadius: 12, paddingHorizontal: 14, paddingVertical: 8 },
  btnBarraTxt: { color: "#fff", fontWeight: "700", fontSize: 16 },
  stats: { flexDirection: "row", alignItems: "center", gap: 16 },
  statItem: { alignItems: "center" },
  statNum: { fontSize: 24, fontWeight: "900", color: "#fff" },
  statLbl: { fontSize: 15, color: "rgba(255,255,255,0.85)" },
  statSep: { width: 1, height: 30, backgroundColor: "rgba(255,255,255,0.3)" },

  tablero: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    padding: 16,
    marginTop: 16,
  },

  carta: {
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    position: "absolute",
  },
  cartaDorsoEmoji: { fontSize: 32, color: "#fff" },
  cartaEmoji: { textAlign: "center" },

  // Ganaste
  ganasteBox: { alignItems: "center", padding: 30, marginTop: 30 },
  ganasteEmoji: { fontSize: 72, marginBottom: 10 },
  ganasteTitulo: { fontSize: 34, fontWeight: "900", color: "#15803D" },
  ganasteInfo: { fontSize: 18, color: "#4A5568", marginTop: 6, marginBottom: 24 },
  btnReiniciar: {
    backgroundColor: "#7C3AED",
    paddingHorizontal: 36,
    paddingVertical: 18,
    borderRadius: 18,
    marginBottom: 14,
  },
  btnReiniciarTxt: { color: "#fff", fontSize: 20, fontWeight: "900" },
  btnOtroNivel: {
    borderWidth: 2,
    borderColor: "#7C3AED",
    paddingHorizontal: 36,
    paddingVertical: 16,
    borderRadius: 18,
  },
  btnOtroNivelTxt: { color: "#7C3AED", fontSize: 18, fontWeight: "800" },

  btnReset: {
    marginTop: 10,
    paddingHorizontal: 28,
    paddingVertical: 14,
    backgroundColor: "#EDE9FE",
    borderRadius: 16,
    marginBottom: 10,
  },
  btnResetTxt: { fontSize: 17, color: "#7C3AED", fontWeight: "700" },
});
