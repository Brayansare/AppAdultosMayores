import { useRouter } from "expo-router";
import { useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

// ── Puzzles 4×4 ──────────────────────────────────────────────────────────
// 0 = celda vacía que el usuario completa
// Los números van del 1 al 4

interface Puzzle {
  inicial: number[][];
  solucion: number[][];
}

const PUZZLES: Puzzle[] = [
  {
    // Puzzle 1 — Fácil: solo 4 celdas vacías
    inicial: [
      [1, 2, 3, 4],
      [3, 4, 0, 2],
      [2, 1, 4, 3],
      [4, 3, 2, 0],
    ],
    solucion: [
      [1, 2, 3, 4],
      [3, 4, 1, 2],
      [2, 1, 4, 3],
      [4, 3, 2, 1],
    ],
  },
  {
    // Puzzle 2 — Medio: 6 celdas vacías
    inicial: [
      [1, 2, 0, 4],
      [3, 0, 1, 2],
      [2, 1, 0, 3],
      [0, 3, 2, 1],
    ],
    solucion: [
      [1, 2, 3, 4],
      [3, 4, 1, 2],
      [2, 1, 4, 3],
      [4, 3, 2, 1],
    ],
  },
  {
    // Puzzle 3 — Desafiante: 8 celdas vacías
    inicial: [
      [1, 0, 3, 0],
      [0, 4, 0, 2],
      [2, 0, 4, 0],
      [0, 3, 0, 1],
    ],
    solucion: [
      [1, 2, 3, 4],
      [3, 4, 1, 2],
      [2, 1, 4, 3],
      [4, 3, 2, 1],
    ],
  },
];

function clonarTablero(t: number[][]): number[][] {
  return t.map((fila) => [...fila]);
}

function verificarCompleto(tablero: number[][], solucion: number[][]): boolean {
  for (let f = 0; f < 4; f++)
    for (let c = 0; c < 4; c++)
      if (tablero[f][c] !== solucion[f][c]) return false;
  return true;
}

function esCeldaValida(tablero: number[][], fila: number, col: number, val: number): boolean {
  // Verificar fila
  for (let c = 0; c < 4; c++) {
    if (c !== col && tablero[fila][c] === val) return false;
  }
  // Verificar columna
  for (let f = 0; f < 4; f++) {
    if (f !== fila && tablero[f][col] === val) return false;
  }
  // Verificar cuadrante 2×2
  const qf = Math.floor(fila / 2) * 2;
  const qc = Math.floor(col / 2) * 2;
  for (let f = qf; f < qf + 2; f++)
    for (let c = qc; c < qc + 2; c++)
      if ((f !== fila || c !== col) && tablero[f][c] === val) return false;
  return true;
}

export default function JuegoSudokuScreen() {
  const router = useRouter();
  const [puzzleIdx, setPuzzleIdx] = useState(0);
  const [tablero, setTablero] = useState<number[][]>(clonarTablero(PUZZLES[0].inicial));
  const [celdaActiva, setCeldaActiva] = useState<[number, number] | null>(null);
  const [errores, setErrores] = useState<Set<string>>(new Set());
  const [ganado, setGanado] = useState(false);
  const [pistas, setPistas] = useState(5);

  const puzzle = PUZZLES[puzzleIdx];
  const esFija = (f: number, c: number) => puzzle.inicial[f][c] !== 0;

  const reiniciar = (idx: number) => {
    setPuzzleIdx(idx);
    setTablero(clonarTablero(PUZZLES[idx].inicial));
    setCeldaActiva(null);
    setErrores(new Set());
    setGanado(false);
    setPistas(3);
  };

  const seleccionarCelda = (f: number, c: number) => {
    if (esFija(f, c) || ganado) return;
    setCeldaActiva([f, c]);
  };

  const ingresarNumero = (num: number) => {
    if (!celdaActiva || ganado) return;
    const [f, c] = celdaActiva;
    if (esFija(f, c)) return;

    const nuevo = clonarTablero(tablero);
    nuevo[f][c] = num;

    const nuevosErrores = new Set(errores);
    const key = `${f}-${c}`;
    if (num !== 0 && !esCeldaValida(nuevo, f, c, num)) {
      nuevosErrores.add(key);
    } else {
      nuevosErrores.delete(key);
    }

    setTablero(nuevo);
    setErrores(nuevosErrores);

    if (num !== 0 && nuevosErrores.size === 0 && verificarCompleto(nuevo, puzzle.solucion)) {
      setGanado(true);
      setCeldaActiva(null);
    }
  };

  const usarPista = () => {
    if (pistas <= 0 || !celdaActiva) return;
    const [f, c] = celdaActiva;
    if (esFija(f, c)) return;
    const correcto = puzzle.solucion[f][c];
    const nuevo = clonarTablero(tablero);
    nuevo[f][c] = correcto;
    const nuevosErrores = new Set(errores);
    nuevosErrores.delete(`${f}-${c}`);
    setTablero(nuevo);
    setErrores(nuevosErrores);
    setPistas((p) => p - 1);
    if (nuevosErrores.size === 0 && verificarCompleto(nuevo, puzzle.solucion)) {
      setGanado(true);
      setCeldaActiva(null);
    }
  };

  const CELL = 82;

  return (
    <ScrollView style={s.container} contentContainerStyle={{ paddingBottom: 50 }}>
      {/* Header */}
      <View style={s.header}>
        <TouchableOpacity style={s.btnBack} onPress={() => router.back()}>
          <Text style={s.btnBackTxt}>← Regresar</Text>
        </TouchableOpacity>
        <Text style={s.headerEmoji}>🔢</Text>
        <Text style={s.headerTitulo}>Sudoku Fácil</Text>
        <Text style={s.headerSub}>Completa el tablero 4×4</Text>
      </View>

      {/* Selector puzzle */}
      <View style={s.selectorFila}>
        {PUZZLES.map((_, i) => (
          <TouchableOpacity
            key={i}
            style={[s.selectorBtn, puzzleIdx === i && s.selectorBtnActivo]}
            onPress={() => reiniciar(i)}
          >
            <Text style={[s.selectorTxt, puzzleIdx === i && s.selectorTxtActivo]}>
              Puzzle {i + 1}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Instrucción */}
      {!ganado && (
        <Text style={s.instruccion}>
          {celdaActiva ? "Toca un número para colocarlo" : "Toca una celda vacía para comenzar"}
        </Text>
      )}

      {/* Tablero */}
      {ganado ? (
        <View style={s.ganasteBox}>
          <Text style={s.ganasteEmoji}>🎉</Text>
          <Text style={s.ganasteTitulo}>¡Excelente!</Text>
          <Text style={s.ganasteInfo}>Completaste el Sudoku</Text>
          <TouchableOpacity style={s.btnReiniciar} onPress={() => reiniciar(puzzleIdx)}>
            <Text style={s.btnReiniciarTxt}>Jugar de nuevo</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          <View style={s.tableroWrap}>
            {tablero.map((fila, fi) => (
              <View key={fi} style={[s.fila, fi === 1 && s.filaBordeAbajo]}>
                {fila.map((val, ci) => {
                  const fija = esFija(fi, ci);
                  const activa = celdaActiva?.[0] === fi && celdaActiva?.[1] === ci;
                  const error = errores.has(`${fi}-${ci}`);
                  // Mismo cuadrante que la activa
                  const mismoCuad = celdaActiva
                    ? Math.floor(fi / 2) === Math.floor(celdaActiva[0] / 2) &&
                      Math.floor(ci / 2) === Math.floor(celdaActiva[1] / 2)
                    : false;

                  return (
                    <TouchableOpacity
                      key={ci}
                      style={[
                        s.celda,
                        { width: CELL, height: CELL },
                        ci === 1 && s.celdaBordeDerecho,
                        fija && s.celdaFija,
                        activa && s.celdaActiva,
                        error && s.celdaError,
                        mismoCuad && !activa && !fija && !error && s.celdaMismoCuad,
                      ]}
                      onPress={() => seleccionarCelda(fi, ci)}
                      activeOpacity={fija ? 1 : 0.7}
                    >
                      <Text
                        style={[
                          s.celdaTxt,
                          fija && s.celdaTxtFija,
                          activa && s.celdaTxtActiva,
                          error && s.celdaTxtError,
                        ]}
                      >
                        {val !== 0 ? val : ""}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            ))}
          </View>

          {/* Teclado numérico */}
          {celdaActiva && (
            <View style={s.teclado}>
              {[1, 2, 3, 4].map((n) => (
                <TouchableOpacity
                  key={n}
                  style={s.teclaNum}
                  onPress={() => ingresarNumero(n)}
                  activeOpacity={0.75}
                >
                  <Text style={s.teclaTxt}>{n}</Text>
                </TouchableOpacity>
              ))}
              <TouchableOpacity
                style={[s.teclaNum, s.teclaBorrar]}
                onPress={() => ingresarNumero(0)}
                activeOpacity={0.75}
              >
                <Text style={s.teclaBorrarTxt}>⌫</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Botón pista */}
          <View style={s.botonesExtra}>
            <TouchableOpacity
              style={[s.btnPista, pistas === 0 && { opacity: 0.4 }, !celdaActiva && { opacity: 0.4 }]}
              onPress={usarPista}
              disabled={pistas === 0 || !celdaActiva}
            >
              <Text style={s.btnPistaTxt}>💡 Pista ({pistas} restantes)</Text>
            </TouchableOpacity>
            <TouchableOpacity style={s.btnReset} onPress={() => reiniciar(puzzleIdx)}>
              <Text style={s.btnResetTxt}>🔄 Reiniciar</Text>
            </TouchableOpacity>
          </View>

          {/* Reglas */}
          <View style={s.reglasWrap}>
            <Text style={s.reglasTitulo}>📌 Reglas</Text>
            <Text style={s.reglasDesc}>
              Cada fila, columna y cuadro de 2×2 debe tener los números del 1 al 4 sin repetir.
            </Text>
          </View>
        </>
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F0FFF4" },

  header: {
    backgroundColor: "#15803D",
    paddingTop: 60,
    paddingBottom: 24,
    alignItems: "center",
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  btnBack: { position: "absolute", top: 54, left: 20 },
  btnBackTxt: { fontSize: 17, color: "#fff", fontWeight: "700" },
  headerEmoji: { fontSize: 44, marginBottom: 6 },
  headerTitulo: { fontSize: 26, fontWeight: "900", color: "#fff" },
  headerSub: { fontSize: 16, color: "rgba(255,255,255,0.85)", marginTop: 2 },

  selectorFila: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 10,
    marginTop: 18,
    marginBottom: 4,
  },
  selectorBtn: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: "#86EFAC",
    backgroundColor: "#fff",
  },
  selectorBtnActivo: { backgroundColor: "#15803D", borderColor: "#15803D" },
  selectorTxt: { fontSize: 15, fontWeight: "700", color: "#15803D" },
  selectorTxtActivo: { color: "#fff" },

  instruccion: {
    textAlign: "center",
    fontSize: 19,
    color: "#4A5568",
    marginVertical: 10,
    fontWeight: "600",
  },

  tableroWrap: {
    alignSelf: "center",
    borderWidth: 3,
    borderColor: "#15803D",
    borderRadius: 12,
    overflow: "hidden",
    marginVertical: 10,
  },
  fila: { flexDirection: "row" },
  filaBordeAbajo: { borderBottomWidth: 3, borderBottomColor: "#15803D" },
  celda: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#D1FAE5",
  },
  celdaBordeDerecho: { borderRightWidth: 3, borderRightColor: "#15803D" },
  celdaFija: { backgroundColor: "#DCFCE7" },
  celdaActiva: { backgroundColor: "#FEF9C3", borderColor: "#CA8A04" },
  celdaError: { backgroundColor: "#FEE2E2", borderColor: "#DC2626" },
  celdaMismoCuad: { backgroundColor: "#F0FFF4" },
  celdaTxt: { fontSize: 36, fontWeight: "700", color: "#374151" },
  celdaTxtFija: { color: "#15803D", fontWeight: "900" },
  celdaTxtActiva: { color: "#92400E" },
  celdaTxtError: { color: "#DC2626" },

  teclado: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 12,
    marginVertical: 16,
    paddingHorizontal: 16,
  },
  teclaNum: {
    width: 72,
    height: 72,
    borderRadius: 16,
    backgroundColor: "#15803D",
    alignItems: "center",
    justifyContent: "center",
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  teclaTxt: { fontSize: 32, fontWeight: "900", color: "#fff" },
  teclaBorrar: { backgroundColor: "#DC2626" },
  teclaBorrarTxt: { fontSize: 24, color: "#fff" },

  botonesExtra: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 12,
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  btnPista: {
    backgroundColor: "#FEF9C3",
    borderRadius: 14,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderWidth: 1.5,
    borderColor: "#FCD34D",
  },
  btnPistaTxt: { fontSize: 16, fontWeight: "700", color: "#92400E" },
  btnReset: {
    backgroundColor: "#DCFCE7",
    borderRadius: 14,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderWidth: 1.5,
    borderColor: "#86EFAC",
  },
  btnResetTxt: { fontSize: 16, fontWeight: "700", color: "#15803D" },

  reglasWrap: {
    marginHorizontal: 24,
    backgroundColor: "#F0FFF4",
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: "#86EFAC",
  },
  reglasTitulo: { fontSize: 20, fontWeight: "800", color: "#15803D", marginBottom: 8 },
  reglasDesc: { fontSize: 18, color: "#374151", lineHeight: 28 },

  ganasteBox: { alignItems: "center", padding: 40 },
  ganasteEmoji: { fontSize: 72, marginBottom: 12 },
  ganasteTitulo: { fontSize: 32, fontWeight: "900", color: "#15803D" },
  ganasteInfo: { fontSize: 18, color: "#4A5568", marginTop: 4, marginBottom: 28 },
  btnReiniciar: {
    backgroundColor: "#15803D",
    paddingHorizontal: 36,
    paddingVertical: 18,
    borderRadius: 18,
  },
  btnReiniciarTxt: { color: "#fff", fontSize: 20, fontWeight: "900" },
});
