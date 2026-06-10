import { useRouter } from "expo-router";
import { useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

// ── Tableros predefinidos ──────────────────────────────────────────────────
// Cada tablero tiene la grilla y las palabras con sus coordenadas para marcar

interface PalabraInfo {
  palabra: string;
  celdas: [number, number][]; // [fila, col]
}

interface Tablero {
  titulo: string;
  tema: string;
  grilla: string[][];
  palabras: PalabraInfo[];
}

const TABLEROS: Tablero[] = [
  {
    titulo: "Naturaleza",
    tema: "🌿",
    grilla: [
      ["R", "O", "S", "A", "L", "U", "Z", "M"],
      ["Á", "B", "O", "L", "P", "E", "Z", "A"],
      ["R", "I", "O", "C", "I", "E", "L", "O"],
      ["M", "A", "R", "S", "O", "L", "V", "N"],
      ["A", "G", "U", "A", "R", "F", "L", "O"],
      ["R", "L", "U", "N", "A", "L", "I", "R"],
      ["A", "V", "E", "F", "L", "O", "R", "X"],
      ["V", "I", "E", "N", "T", "O", "P", "Q"],
    ],
    palabras: [
      { palabra: "ROSA",   celdas: [[0,0],[0,1],[0,2],[0,3]] },
      { palabra: "LUZ",    celdas: [[0,4],[0,5],[0,6]] },
      { palabra: "ÁRBOL",  celdas: [[1,0],[1,1],[1,2],[1,3],[1,4]] },
      { palabra: "CIELO",  celdas: [[2,3],[2,4],[2,5],[2,6],[2,7]] },   // C,I,E,L,O → col 3..7 fila 2 — ajustado
      { palabra: "MAR",    celdas: [[3,0],[3,1],[3,2]] },
      { palabra: "SOL",    celdas: [[3,3],[3,4],[3,5]] },
      { palabra: "AGUA",   celdas: [[4,0],[4,1],[4,2],[4,3]] },
      { palabra: "LUNA",   celdas: [[5,3],[5,4],[5,5],[5,6]] },
      { palabra: "FLOR",   celdas: [[6,4],[6,5],[6,6],[6,7]] },         // F,L,O,R
      { palabra: "VIENTO", celdas: [[7,0],[7,1],[7,2],[7,3],[7,4],[7,5]] },
    ],
  },
  {
    titulo: "Salud",
    tema: "💊",
    grilla: [
      ["V", "I", "D", "A", "P", "A", "Z", "X"],
      ["S", "A", "L", "U", "D", "M", "E", "D"],
      ["R", "E", "P", "O", "S", "O", "Z", "A"],
      ["A", "I", "R", "E", "C", "A", "L", "M"],
      ["A", "G", "U", "A", "F", "E", "S", "A"],
      ["A", "N", "I", "M", "O", "P", "P", "Q"],
      ["D", "I", "E", "T", "A", "C", "A", "R"],
      ["S", "U", "E", "Ñ", "O", "R", "T", "S"],
    ],
    palabras: [
      { palabra: "VIDA",   celdas: [[0,0],[0,1],[0,2],[0,3]] },
      { palabra: "PAZ",    celdas: [[0,4],[0,5],[0,6]] },
      { palabra: "SALUD",  celdas: [[1,0],[1,1],[1,2],[1,3],[1,4]] },
      { palabra: "REPOSO", celdas: [[2,0],[2,1],[2,2],[2,3],[2,4],[2,5]] },
      { palabra: "AIRE",   celdas: [[3,0],[3,1],[3,2],[3,3]] },
      { palabra: "CALMA",  celdas: [[3,4],[3,5],[3,6],[3,7],[4,7]] },
      { palabra: "AGUA",   celdas: [[4,0],[4,1],[4,2],[4,3]] },
      { palabra: "ANIMO",  celdas: [[5,0],[5,1],[5,2],[5,3],[5,4]] },
      { palabra: "DIETA",  celdas: [[6,0],[6,1],[6,2],[6,3],[6,4]] },
      { palabra: "SUEÑO",  celdas: [[7,0],[7,1],[7,2],[7,3],[7,4]] },
    ],
  },
];

function colorCelda(encontradas: Set<string>, fila: number, col: number) {
  return encontradas.has(`${fila}-${col}`) ? "#7C3AED" : "#EDE9FE";
}

export default function JuegoSopaScreen() {
  const router = useRouter();
  const [tableroIdx, setTableroIdx] = useState(0);
  const [encontradas, setEncontradas] = useState<Set<string>>(new Set());
  const [seleccion, setSeleccion] = useState<[number, number][]>([]);
  const [palabrasHalladas, setPalabrasHalladas] = useState<Set<string>>(new Set());
  const [mensaje, setMensaje] = useState("");
  const [ganado, setGanado] = useState(false);

  const tablero = TABLEROS[tableroIdx];

  const reiniciar = (idx: number) => {
    setTableroIdx(idx);
    setEncontradas(new Set());
    setSeleccion([]);
    setPalabrasHalladas(new Set());
    setMensaje("");
    setGanado(false);
  };

  const tocaCelda = (fila: number, col: number) => {
    if (ganado) return;
    const key = `${fila}-${col}`;
    if (encontradas.has(key)) return;

    const yaSel = seleccion.findIndex(([f, c]) => f === fila && c === col);
    let nuevaSel: [number, number][];

    if (yaSel >= 0) {
      // Deseleccionar tocando la misma celda
      nuevaSel = seleccion.filter((_, i) => i !== yaSel);
    } else {
      nuevaSel = [...seleccion, [fila, col]];
    }

    // Auto-limpiar si la selección supera la palabra más larga sin coincidir
    const maxLong = Math.max(...tablero.palabras.map(p => p.celdas.length));
    if (nuevaSel.length > maxLong) {
      // Empezar nueva selección con la celda actual
      nuevaSel = [[fila, col]];
    }

    setSeleccion(nuevaSel);

    // Verificar si coincide con alguna palabra (en cualquier orden)
    for (const pw of tablero.palabras) {
      if (palabrasHalladas.has(pw.palabra)) continue;
      if (pw.celdas.length !== nuevaSel.length) continue;

      const coincide = pw.celdas.every(([pf, pc]) =>
        nuevaSel.some(([sf, sc]) => sf === pf && sc === pc)
      );

      if (coincide) {
        const nuevoEncontradas = new Set(encontradas);
        pw.celdas.forEach(([f, c]) => nuevoEncontradas.add(`${f}-${c}`));
        setEncontradas(nuevoEncontradas);
        const nuevasHalladas = new Set(palabrasHalladas);
        nuevasHalladas.add(pw.palabra);
        setPalabrasHalladas(nuevasHalladas);
        setSeleccion([]);
        setMensaje(`✅ ¡Encontraste "${pw.palabra}"!`);
        setTimeout(() => setMensaje(""), 2000);

        if (nuevasHalladas.size === tablero.palabras.length) {
          setGanado(true);
        }
        return;
      }
    }
  };

  const estaSeleccionada = (fila: number, col: number) =>
    seleccion.some(([f, c]) => f === fila && c === col);

  const CELL = 46;

  return (
    <ScrollView style={s.container} showsVerticalScrollIndicator={false}>
      {/* Header */}
      <View style={s.header}>
        <TouchableOpacity style={s.btnBack} onPress={() => router.back()}>
          <Text style={s.btnBackTxt}>← Regresar</Text>
        </TouchableOpacity>
        <Text style={s.headerEmoji}>{tablero.tema}</Text>
        <Text style={s.headerTitulo}>Sopa de Letras</Text>
        <Text style={s.headerSub}>{tablero.titulo}</Text>
      </View>

      {/* Selector de tema */}
      <View style={s.temas}>
        {TABLEROS.map((t, i) => (
          <TouchableOpacity
            key={i}
            style={[s.temaBtn, tableroIdx === i && s.temaBtnActivo]}
            onPress={() => reiniciar(i)}
          >
            <Text style={s.temaEmoji}>{t.tema}</Text>
            <Text style={[s.temaTxt, tableroIdx === i && s.temaTxtActivo]}>{t.titulo}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Mensaje de acierto */}
      {!!mensaje && (
        <View style={s.mensajeWrap}>
          <Text style={s.mensajeTxt}>{mensaje}</Text>
        </View>
      )}

      {/* Tablero */}
      {ganado ? (
        <View style={s.ganasteBox}>
          <Text style={s.ganasteEmoji}>🎉</Text>
          <Text style={s.ganasteTitulo}>¡Completaste la sopa!</Text>
          <TouchableOpacity style={s.btnReiniciar} onPress={() => reiniciar(tableroIdx)}>
            <Text style={s.btnReiniciarTxt}>Jugar de nuevo</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={s.tableroWrap}>
          {tablero.grilla.map((fila, fi) => (
            <View key={fi} style={s.fila}>
              {fila.map((letra, ci) => {
                const enc = encontradas.has(`${fi}-${ci}`);
                const sel = estaSeleccionada(fi, ci);
                return (
                  <TouchableOpacity
                    key={ci}
                    style={[
                      s.celda,
                      { width: CELL, height: CELL },
                      enc && s.celdaEncontrada,
                      sel && !enc && s.celdaSeleccionada,
                    ]}
                    onPress={() => tocaCelda(fi, ci)}
                    activeOpacity={0.7}
                  >
                    <Text style={[s.letra, enc && s.letraEncontrada, sel && !enc && s.letraSeleccionada]}>
                      {letra}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          ))}
        </View>
      )}

      {/* Lista de palabras */}
      <View style={s.listaWrap}>
        <Text style={s.listaTitulo}>Palabras a encontrar:</Text>
        <View style={s.lista}>
          {tablero.palabras.map((pw) => (
            <View
              key={pw.palabra}
              style={[s.palabraTag, palabrasHalladas.has(pw.palabra) && s.palabraTagEncontrada]}
            >
              <Text style={[s.palabraTxt, palabrasHalladas.has(pw.palabra) && s.palabraTxtEncontrada]}>
                {palabrasHalladas.has(pw.palabra) ? "✓ " : ""}{pw.palabra}
              </Text>
            </View>
          ))}
        </View>
      </View>

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F0F9FF" },

  header: {
    backgroundColor: "#0891B2",
    paddingTop: 60,
    paddingBottom: 24,
    alignItems: "center",
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  btnBack: { position: "absolute", top: 54, left: 20 },
  btnBackTxt: { fontSize: 20, color: "#fff", fontWeight: "800" },
  headerEmoji: { fontSize: 44, marginBottom: 6 },
  headerTitulo: { fontSize: 26, fontWeight: "900", color: "#fff" },
  headerSub: { fontSize: 16, color: "rgba(255,255,255,0.85)", marginTop: 2 },

  temas: { flexDirection: "row", justifyContent: "center", gap: 12, marginTop: 18, marginBottom: 8 },
  temaBtn: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: "#BAE6FD",
    backgroundColor: "#fff",
    gap: 6,
  },
  temaBtnActivo: { backgroundColor: "#0891B2", borderColor: "#0891B2" },
  temaEmoji: { fontSize: 18 },
  temaTxt: { fontSize: 16, fontWeight: "700", color: "#0891B2" },
  temaTxtActivo: { color: "#fff" },

  mensajeWrap: {
    backgroundColor: "#ECFDF5",
    borderRadius: 14,
    padding: 14,
    marginHorizontal: 20,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: "#6EE7B7",
    alignItems: "center",
  },
  mensajeTxt: { fontSize: 22, fontWeight: "800", color: "#059669" },

  tableroWrap: { alignItems: "center", marginVertical: 12 },
  fila: { flexDirection: "row" },
  celda: {
    margin: 2,
    borderRadius: 8,
    backgroundColor: "#EDE9FE",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#DDD6FE",
  },
  celdaEncontrada: { backgroundColor: "#7C3AED", borderColor: "#6D28D9" },
  celdaSeleccionada: { backgroundColor: "#BAE6FD", borderColor: "#0891B2" },
  letra: { fontSize: 20, fontWeight: "800", color: "#4C1D95" },
  letraEncontrada: { color: "#fff" },
  letraSeleccionada: { color: "#0C4A6E" },

  // Ganaste
  ganasteBox: { alignItems: "center", padding: 40 },
  ganasteEmoji: { fontSize: 64, marginBottom: 10 },
  ganasteTitulo: { fontSize: 32, fontWeight: "900", color: "#0891B2", marginBottom: 24 },
  btnReiniciar: {
    backgroundColor: "#0891B2",
    paddingHorizontal: 36,
    paddingVertical: 18,
    borderRadius: 18,
  },
  btnReiniciarTxt: { color: "#fff", fontSize: 22, fontWeight: "900" },

  // Lista
  listaWrap: { paddingHorizontal: 20, marginTop: 10 },
  listaTitulo: { fontSize: 20, fontWeight: "800", color: "#1A202C", marginBottom: 12 },
  lista: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  palabraTag: {
    backgroundColor: "#fff",
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 2,
    borderColor: "#BAE6FD",
  },
  palabraTagEncontrada: { backgroundColor: "#7C3AED", borderColor: "#7C3AED" },
  palabraTxt: { fontSize: 18, fontWeight: "700", color: "#0891B2" },
  palabraTxtEncontrada: { color: "#fff" },
});
