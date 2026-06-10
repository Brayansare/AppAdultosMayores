/**
 * mis-tratamientos-fisio.tsx
 *
 * Pantalla del PACIENTE para ver su rutina de ejercicios de Terapia Fisio.
 * Diseño tipo app de ejercicio pero adaptado a adultos mayores:
 * letras grandes, colores cálidos, un ejercicio a la vez, progreso visual.
 *
 * INTEGRACIÓN: En tu mis-tratamientos.tsx, cuando filtro === "Terapia Fisio"
 * renderiza <RutinaFisioView rutina={rutinaDelFirestore} /> en lugar del
 * bloque de instrucciones genérico.
 */

import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { auth, db } from "../../firebaseConfig";

// ──────────────────────────────────────────
// Tipos (iguales que en el builder del fisio)
// ──────────────────────────────────────────
interface Ejercicio {
  nombre: string;
  duracion: string;
  series: string;
  categoria: string;
  descripcion: string;
  completado?: boolean;
}

type DiaSemana =
  | "Lunes" | "Martes" | "Miércoles" | "Jueves"
  | "Viernes" | "Sábado" | "Domingo";

type RutinaFisio = Record<DiaSemana, Ejercicio[]>;

const DIAS: DiaSemana[] = [
  "Lunes","Martes","Miércoles","Jueves","Viernes","Sábado","Domingo",
];

const DIAS_CORTO: Record<DiaSemana, string> = {
  Lunes:"Lun", Martes:"Mar", Miércoles:"Mié", Jueves:"Jue",
  Viernes:"Vie", Sábado:"Sáb", Domingo:"Dom",
};

// Devuelve el día actual como DiaSemana
function getDiaHoy(): DiaSemana {
  const mapa: Record<number, DiaSemana> = {
    0: "Domingo", 1: "Lunes", 2: "Martes", 3: "Miércoles",
    4: "Jueves", 5: "Viernes", 6: "Sábado",
  };
  return mapa[new Date().getDay()];
}

const COLORES_CATEGORIA: Record<string, { bg: string; txt: string; borde: string }> = {
  Movilidad:    { bg: "#E6F1FB", txt: "#0C447C", borde: "#85B7EB" },
  Fuerza:       { bg: "#FCEBEB", txt: "#791F1F", borde: "#F09595" },
  Equilibrio:   { bg: "#FAEEDA", txt: "#633806", borde: "#FAC775" },
  Flexibilidad: { bg: "#EEEDFE", txt: "#3C3489", borde: "#AFA9EC" },
  Relajación:   { bg: "#EAF3DE", txt: "#27500A", borde: "#97C459" },
};

const COLOR_DEFAULT = { bg: "#F1EFE8", txt: "#444441", borde: "#B4B2A9" };

// ──────────────────────────────────────────
// Barra animada de progreso
// ──────────────────────────────────────────
function BarraProgreso({ pct }: { pct: number }) {
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(anim, {
      toValue: pct,
      duration: 600,
      useNativeDriver: false,
    }).start();
  }, [pct]);
  const width = anim.interpolate({ inputRange: [0, 100], outputRange: ["0%", "100%"] });
  return (
    <View style={estilos.barraWrap}>
      <Animated.View
        style={[
          estilos.barraFill,
          { width, backgroundColor: pct === 100 ? "#3B6D11" : "#639922" },
        ]}
      />
    </View>
  );
}

// ──────────────────────────────────────────
// Tarjeta de un ejercicio para el paciente
// ──────────────────────────────────────────
function TarjetaEjercicioPaciente({
  ejercicio,
  numero,
  total,
  onCompletar,
}: {
  ejercicio: Ejercicio;
  numero: number;
  total: number;
  onCompletar: () => void;
}) {
  const color = COLORES_CATEGORIA[ejercicio.categoria] ?? COLOR_DEFAULT;

  return (
    <View style={[estilos.ejCard, { borderTopColor: color.borde, borderTopWidth: 5 }]}>
      {/* Número y categoría */}
      <View style={estilos.ejTop}>
        <View style={[estilos.numeroBadge, { backgroundColor: color.bg }]}>
          <Text style={[estilos.numeroBadgeTxt, { color: color.txt }]}>
            {numero} / {total}
          </Text>
        </View>
        <View style={[estilos.catBadge, { backgroundColor: color.bg }]}>
          <Text style={[estilos.catBadgeTxt, { color: color.txt }]}>
            {ejercicio.categoria}
          </Text>
        </View>
      </View>

      {/* Nombre */}
      <Text style={estilos.ejNombre}>{ejercicio.nombre}</Text>

      {/* Datos rápidos */}
      <View style={estilos.datosRapidos}>
        {ejercicio.duracion ? (
          <View style={estilos.datoItem}>
            <Ionicons name="time-outline" size={22} color="#639922" />
            <Text style={estilos.datoNum}>{ejercicio.duracion}</Text>
            <Text style={estilos.datoLbl}>duración</Text>
          </View>
        ) : null}
        {ejercicio.series ? (
          <View style={estilos.datoItem}>
            <Ionicons name="repeat-outline" size={22} color="#639922" />
            <Text style={estilos.datoNum}>{ejercicio.series}</Text>
            <Text style={estilos.datoLbl}>series</Text>
          </View>
        ) : null}
      </View>

      {/* Descripción */}
      {ejercicio.descripcion ? (
        <View style={estilos.descBox}>
          <Ionicons name="information-circle-outline" size={20} color="#888" />
          <Text style={estilos.descTxt}>{ejercicio.descripcion}</Text>
        </View>
      ) : null}

      {/* Botón completar */}
      {ejercicio.completado ? (
        <View style={estilos.btnCompletado}>
          <Ionicons name="checkmark-circle" size={24} color="#3B6D11" />
          <Text style={estilos.txtCompletado}>¡Ejercicio completado!</Text>
        </View>
      ) : (
        <TouchableOpacity style={estilos.btnCompletar} onPress={onCompletar}>
          <Ionicons name="checkmark-circle-outline" size={24} color="#fff" />
          <Text style={estilos.txtCompletar}>Marcar como hecho</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

// ──────────────────────────────────────────
// Pantalla principal
// ──────────────────────────────────────────
export default function MisTratamientosFisio() {
  const router = useRouter();
  const { filtro } = useLocalSearchParams();

  const [rutina, setRutina] = useState<RutinaFisio | null>(null);
  const [instruccionesExtra, setInstruccionesExtra] = useState<string>("");
  const [diaActivo, setDiaActivo] = useState<DiaSemana>(getDiaHoy());
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);

  // ── Cargar rutina ──
  useEffect(() => {
    const cargar = async () => {
      const user = auth.currentUser;
      if (!user) return;
      try {
        const idUnico = `${user.uid}_Terapia Fisio`;
        const snap = await getDoc(doc(db, "asignaciones", idUnico));
        if (snap.exists()) {
          const json = JSON.parse(snap.data().detalles);
          if (json.rutina) setRutina(json.rutina as RutinaFisio);
          if (json.instrucciones) setInstruccionesExtra(json.instrucciones);
        }
      } catch (e) {
        Alert.alert("Error", "No se pudo cargar tu rutina.");
      } finally {
        setCargando(false);
      }
    };
    cargar();
  }, []);

  // ── Marcar ejercicio completado ──
  const completarEjercicio = async (diaKey: DiaSemana, idx: number) => {
    if (!rutina) return;
    const user = auth.currentUser;
    if (!user) return;

    const nuevaRutina = {
      ...rutina,
      [diaKey]: rutina[diaKey].map((ej, i) =>
        i === idx ? { ...ej, completado: true } : ej
      ),
    };
    setRutina(nuevaRutina);

    setGuardando(true);
    try {
      const idUnico = `${user.uid}_Terapia Fisio`;
      const snap = await getDoc(doc(db, "asignaciones", idUnico));
      if (snap.exists()) {
        const data = snap.data();
        const json = JSON.parse(data.detalles);
        json.rutina = nuevaRutina;
        await setDoc(
          doc(db, "asignaciones", idUnico),
          { detalles: JSON.stringify(json) },
          { merge: true }
        );
      }
      // Revisar si terminó todos los del día
      const todosHechos = nuevaRutina[diaKey].every((ej) => ej.completado);
      if (todosHechos) {
        Alert.alert(
          "🎉 ¡Rutina del día completada!",
          `¡Excelente trabajo! Terminaste todos los ejercicios del ${diaKey}.`
        );
      }
    } catch (e) {
      Alert.alert("Error", "No se pudo guardar el progreso.");
    } finally {
      setGuardando(false);
    }
  };

  // ── Calcular progreso del día ──
  const ejerciciosDelDia = rutina ? rutina[diaActivo] : [];
  const completadosHoy = ejerciciosDelDia.filter((e) => e.completado).length;
  const pctHoy =
    ejerciciosDelDia.length > 0
      ? Math.round((completadosHoy / ejerciciosDelDia.length) * 100)
      : 0;

  // Total semanal
  const totalSemana = rutina
    ? DIAS.reduce((a, d) => a + rutina[d].length, 0)
    : 0;
  const completadosSemana = rutina
    ? DIAS.reduce((a, d) => a + rutina[d].filter((e) => e.completado).length, 0)
    : 0;

  if (cargando) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" color="#639922" />
        <Text style={{ marginTop: 12, color: "#666", fontSize: 16 }}>
          Cargando tu rutina...
        </Text>
      </View>
    );
  }

  if (!rutina) {
    return (
      <ScrollView style={estilos.container}>
        <TouchableOpacity style={estilos.btnRegresar} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={26} color="#639922" />
          <Text style={estilos.txtRegresar}>Regresar</Text>
        </TouchableOpacity>
        <View style={estilos.sinRutina}>
          <Ionicons name="barbell-outline" size={50} color="#C0DD97" />
          <Text style={estilos.sinRutinaTxt}>
            Tu fisioterapeuta aún no ha asignado una rutina.
          </Text>
        </View>
      </ScrollView>
    );
  }

  return (
    <ScrollView style={estilos.container} contentContainerStyle={{ paddingBottom: 40 }}>
      {/* Botón regresar */}
      <TouchableOpacity style={estilos.btnRegresar} onPress={() => router.back()}>
        <Ionicons name="arrow-back" size={26} color="#639922" />
        <Text style={estilos.txtRegresar}>Regresar</Text>
      </TouchableOpacity>

      {/* Encabezado motivacional */}
      <View style={estilos.header}>
        <Text style={estilos.headerSub}>Mi rutina de ejercicios</Text>
        <Text style={estilos.headerTitulo}>¡Hoy es {getDiaHoy()}!</Text>
      </View>

      {/* Tarjetas de resumen */}
      <View style={estilos.resumenGrid}>
        <View style={estilos.resumenCard}>
          <Text style={estilos.resumenNum}>{completadosHoy}/{ejerciciosDelDia.length}</Text>
          <Text style={estilos.resumenLbl}>Hoy</Text>
        </View>
        <View style={estilos.resumenCard}>
          <Text style={estilos.resumenNum}>{completadosSemana}/{totalSemana}</Text>
          <Text style={estilos.resumenLbl}>Esta semana</Text>
        </View>
        <View style={estilos.resumenCard}>
          <Text style={estilos.resumenNum}>{pctHoy}%</Text>
          <Text style={estilos.resumenLbl}>Avance hoy</Text>
        </View>
      </View>

      {/* Barra progreso del día */}
      {ejerciciosDelDia.length > 0 && (
        <View style={estilos.progresoWrap}>
          <View style={estilos.progresoFila}>
            <Text style={estilos.progresoLbl}>Progreso del día</Text>
            <Text style={estilos.progresoPct}>{pctHoy}%</Text>
          </View>
          <BarraProgreso pct={pctHoy} />
        </View>
      )}

      {/* Selector de días */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ marginBottom: 20 }}
        contentContainerStyle={{ gap: 8, paddingRight: 8 }}
      >
        {DIAS.map((dia) => {
          const tieneEjs = rutina[dia].length > 0;
          const completados = rutina[dia].filter((e) => e.completado).length;
          const todosHechos = tieneEjs && completados === rutina[dia].length;
          const activo = dia === diaActivo;
          const esHoy = dia === getDiaHoy();

          return (
            <TouchableOpacity
              key={dia}
              onPress={() => setDiaActivo(dia)}
              style={[
                estilos.diaPill,
                activo && estilos.diaPillActivo,
                todosHechos && !activo && estilos.diaPillHecho,
              ]}
            >
              {esHoy && !activo && <View style={estilos.puntito} />}
              <Text
                style={[
                  estilos.diaTxt,
                  activo && { color: "#fff" },
                  todosHechos && !activo && { color: "#3B6D11" },
                ]}
              >
                {DIAS_CORTO[dia]}
              </Text>
              {tieneEjs && (
                <Text style={[estilos.diaCount, activo && { color: "#C0DD97" }]}>
                  {todosHechos ? "✓" : `${rutina[dia].length}`}
                </Text>
              )}
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Ejercicios del día seleccionado */}
      <Text style={estilos.diaTitulo}>{diaActivo}</Text>

      {ejerciciosDelDia.length === 0 ? (
        <View style={estilos.diaDescanso}>
          <Ionicons name="sunny-outline" size={40} color="#FAC775" />
          <Text style={estilos.diaDescansoTxt}>Día de descanso</Text>
          <Text style={estilos.diaDescansoSub}>
            Aprovecha para relajarte y recuperar energías.
          </Text>
        </View>
      ) : (
        ejerciciosDelDia.map((ej, idx) => (
          <TarjetaEjercicioPaciente
            key={idx}
            ejercicio={ej}
            numero={idx + 1}
            total={ejerciciosDelDia.length}
            onCompletar={() => completarEjercicio(diaActivo, idx)}
          />
        ))
      )}

      {/* Instrucciones extra del fisio */}
      {instruccionesExtra ? (
        <View style={estilos.instruccionesBox}>
          <View style={estilos.instruccionesHeader}>
            <Ionicons name="clipboard-outline" size={20} color="#639922" />
            <Text style={estilos.instruccionesLbl}>Notas del fisioterapeuta</Text>
          </View>
          <Text style={estilos.instruccionesTxt}>{instruccionesExtra}</Text>
        </View>
      ) : null}

      {guardando && (
        <ActivityIndicator
          style={{ marginTop: 10 }}
          size="small"
          color="#639922"
        />
      )}
    </ScrollView>
  );
}

// ──────────────────────────────────────────
// Estilos
// ──────────────────────────────────────────
const estilos = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff", padding: 20 },

  btnRegresar: {
    flexDirection: "row", alignItems: "center",
    marginTop: 20, marginBottom: 16, gap: 6,
  },
  txtRegresar: { color: "#639922", fontSize: 18, fontWeight: "bold" },

  header: { marginBottom: 20 },
  headerSub: { fontSize: 14, color: "#888", marginBottom: 2 },
  headerTitulo: { fontSize: 28, fontWeight: "bold", color: "#222" },

  resumenGrid: { flexDirection: "row", gap: 10, marginBottom: 16 },
  resumenCard: {
    flex: 1, backgroundColor: "#EAF3DE",
    borderRadius: 12, padding: 14, alignItems: "center",
  },
  resumenNum: { fontSize: 22, fontWeight: "bold", color: "#27500A" },
  resumenLbl: { fontSize: 12, color: "#3B6D11", marginTop: 2 },

  progresoWrap: { marginBottom: 20 },
  progresoFila: {
    flexDirection: "row", justifyContent: "space-between", marginBottom: 8,
  },
  progresoLbl: { fontSize: 14, color: "#555" },
  progresoPct: { fontSize: 14, fontWeight: "bold", color: "#3B6D11" },
  barraWrap: {
    height: 10, backgroundColor: "#C0DD97",
    borderRadius: 10, overflow: "hidden",
  },
  barraFill: { height: "100%", borderRadius: 10 },

  diaPill: {
    alignItems: "center", paddingHorizontal: 14, paddingVertical: 10,
    borderRadius: 16, borderWidth: 1, borderColor: "#ddd",
    backgroundColor: "#f9f9f9", minWidth: 54,
  },
  diaPillActivo: { backgroundColor: "#3B6D11", borderColor: "#3B6D11" },
  diaPillHecho: { backgroundColor: "#EAF3DE", borderColor: "#639922" },
  diaTxt: { fontSize: 13, fontWeight: "bold", color: "#666" },
  diaCount: { fontSize: 11, color: "#aaa", marginTop: 2 },
  puntito: {
    width: 5, height: 5, borderRadius: 3,
    backgroundColor: "#fd7e14", marginBottom: 2,
  },

  diaTitulo: {
    fontSize: 20, fontWeight: "bold", color: "#333", marginBottom: 14,
  },

  diaDescanso: {
    alignItems: "center", padding: 30,
    backgroundColor: "#FAEEDA", borderRadius: 16,
    marginBottom: 20,
  },
  diaDescansoTxt: {
    fontSize: 20, fontWeight: "bold", color: "#633806", marginTop: 12,
  },
  diaDescansoSub: {
    fontSize: 14, color: "#854F0B", textAlign: "center", marginTop: 6,
  },

  ejCard: {
    backgroundColor: "#fff", borderRadius: 14,
    borderWidth: 1, borderColor: "#e8e8e8",
    padding: 18, marginBottom: 16, elevation: 2,
  },
  ejTop: {
    flexDirection: "row", justifyContent: "space-between",
    alignItems: "center", marginBottom: 10,
  },
  numeroBadge: {
    paddingHorizontal: 12, paddingVertical: 4, borderRadius: 20,
  },
  numeroBadgeTxt: { fontSize: 12, fontWeight: "bold" },
  catBadge: {
    paddingHorizontal: 12, paddingVertical: 4, borderRadius: 20,
  },
  catBadgeTxt: { fontSize: 12, fontWeight: "bold" },

  ejNombre: { fontSize: 22, fontWeight: "bold", color: "#222", marginBottom: 14 },

  datosRapidos: {
    flexDirection: "row", gap: 20, marginBottom: 14,
    paddingVertical: 14,
    borderTopWidth: 0.5, borderBottomWidth: 0.5,
    borderColor: "#eee",
  },
  datoItem: { alignItems: "center", gap: 4 },
  datoNum: { fontSize: 20, fontWeight: "bold", color: "#3B6D11" },
  datoLbl: { fontSize: 12, color: "#888" },

  descBox: {
    flexDirection: "row", alignItems: "flex-start",
    gap: 8, backgroundColor: "#f9f9f9",
    borderRadius: 10, padding: 12, marginBottom: 16,
  },
  descTxt: { flex: 1, fontSize: 15, color: "#444", lineHeight: 22 },

  btnCompletar: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 8, backgroundColor: "#3B6D11",
    padding: 16, borderRadius: 12,
  },
  txtCompletar: { color: "#fff", fontSize: 17, fontWeight: "bold" },
  btnCompletado: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 8, backgroundColor: "#EAF3DE",
    padding: 16, borderRadius: 12,
    borderWidth: 1, borderColor: "#97C459",
  },
  txtCompletado: { color: "#3B6D11", fontSize: 17, fontWeight: "bold" },

  instruccionesBox: {
    backgroundColor: "#EAF3DE", borderRadius: 12,
    padding: 16, marginTop: 8,
  },
  instruccionesHeader: {
    flexDirection: "row", alignItems: "center",
    gap: 8, marginBottom: 8,
  },
  instruccionesLbl: { fontSize: 15, fontWeight: "bold", color: "#3B6D11" },
  instruccionesTxt: { fontSize: 15, color: "#444", lineHeight: 22 },

  sinRutina: {
    alignItems: "center", padding: 40, marginTop: 40,
  },
  sinRutinaTxt: {
    fontSize: 18, color: "#888", textAlign: "center", marginTop: 16, lineHeight: 26,
  },
});const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F0F4F8", padding: 20 },
  botonRegresar: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 24,
    marginBottom: 20,
    backgroundColor: "#FFFFFF",
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderRadius: 16,
    alignSelf: "flex-start",
    elevation: 1,
  },
  textoRegresar: {
    color: "#1565C0",
    fontSize: 20,
    marginLeft: 8,
    fontWeight: "800",
  },
  titulo: {
    fontSize: 30,
    fontWeight: "900",
    color: "#1A1A2E",
    marginBottom: 8,
  },
  subtitulo: {
    fontSize: 18,
    color: "#4A4A6A",
    marginBottom: 24,
    lineHeight: 26,
  },
  sinRutina: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 36,
    alignItems: "center",
    borderWidth: 2,
    borderColor: "#BBDEFB",
    marginTop: 20,
  },
  sinRutinaTxt: {
    fontSize: 20,
    color: "#4A4A6A",
    marginTop: 16,
    textAlign: "center",
    lineHeight: 30,
  },
  diaSeccion: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
    borderWidth: 2,
    borderColor: "#E3F0FF",
    elevation: 2,
    shadowColor: "#1565C0",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 6,
  },
  diaHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#E3F0FF",
  },
  diaTitulo: {
    fontSize: 22,
    fontWeight: "900",
    color: "#1565C0",
    marginLeft: 10,
  },
  ejercicioCard: {
    backgroundColor: "#F0F4F8",
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#BBDEFB",
  },
  ejercicioHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  numBadge: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#1565C0",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  numTxt: { color: "#FFFFFF", fontWeight: "900", fontSize: 16 },
  ejercicioNombre: {
    fontSize: 20,
    fontWeight: "800",
    color: "#1A1A2E",
    flex: 1,
  },
  ejercicioDetalleFila: {
    flexDirection: "row",
    gap: 16,
    marginBottom: 6,
    marginLeft: 46,
  },
  ejercicioChip: {
    backgroundColor: "#BBDEFB",
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
  },
  ejercicioChipTxt: {
    fontSize: 15,
    fontWeight: "700",
    color: "#1565C0",
  },
  ejercicioDesc: {
    fontSize: 16,
    color: "#4A4A6A",
    marginLeft: 46,
    lineHeight: 24,
  },
});