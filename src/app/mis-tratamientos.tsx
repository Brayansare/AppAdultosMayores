import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { auth, db } from "../../firebaseConfig";
import MisTratamientosFisioScreen from "./mis-tratamientos-fisio";
import MisTratamientosNutriScreen from "./mis-tratamientos-nutri";

// ──────────────────────────────────────────
// Tipos
// ──────────────────────────────────────────
interface MedicamentoActivo {
  nombre: string;
  dosis: string;
  frecuenciaHoras: string;
  cantidadTotal: string;
  duracionTipo: string;
  duracionValor: string;
  pastillasRestantes: number;
  fechaFin: string; // ISO string
}

// ──────────────────────────────────────────
// Configurar notificaciones
// ──────────────────────────────────────────

// ──────────────────────────────────────────
// Helpers
// ──────────────────────────────────────────
function calcularDiasRestantes(fechaFinISO: string): number {
  const hoy = new Date();
  const fin = new Date(fechaFinISO);
  const diff = fin.getTime() - hoy.getTime();
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
}

function obtenerColorBarra(pct: number): string {
  if (pct >= 70) return "#E24B4A"; // casi terminado → rojo
  if (pct >= 40) return "#fd7e14"; // mitad → naranja
  return "#208AEF"; // inicio → azul
}

// ──────────────────────────────────────────
// Componente de cada medicamento
// ──────────────────────────────────────────
function TarjetaMedicamento({
  med,
  onTomar,
  guardando,
}: {
  med: MedicamentoActivo;
  onTomar: () => void;
  guardando: boolean;
}) {
  const total = parseInt(med.cantidadTotal) || 1;
  const tomadas = total - med.pastillasRestantes;
  const pct = Math.round((tomadas / total) * 100);
  const diasRestantes = calcularDiasRestantes(med.fechaFin);

  const colorBadge =
    diasRestantes <= 3
      ? { bg: "#FCEBEB", txt: "#A32D2D" }
      : diasRestantes <= 7
        ? { bg: "#FAEEDA", txt: "#854F0B" }
        : { bg: "#EAF3DE", txt: "#3B6D11" };

  return (
    <View style={styles.tarjeta}>
      {/* Encabezado */}
      <View style={styles.encabezadoTarjeta}>
        <View style={{ flex: 1 }}>
          <Text style={styles.medNombre}>{med.nombre}</Text>
          {med.dosis ? <Text style={styles.medDosis}>{med.dosis}</Text> : null}
        </View>
        <View style={[styles.badge, { backgroundColor: colorBadge.bg }]}>
          <Text style={[styles.badgeTxt, { color: colorBadge.txt }]}>
            {diasRestantes === 0 ? "Último día" : `${diasRestantes} días`}
          </Text>
        </View>
      </View>

      {/* Info rápida */}
      <View style={styles.filaInfo}>
        <View style={styles.datoInfo}>
          <Text style={styles.datoNum}>{med.pastillasRestantes}</Text>
          <Text style={styles.datoLbl}>quedan</Text>
        </View>
        <View style={styles.separadorV} />
        <View style={styles.datoInfo}>
          <Text style={styles.datoNum}>{tomadas}</Text>
          <Text style={styles.datoLbl}>tomadas</Text>
        </View>
        <View style={styles.separadorV} />
        <View style={styles.datoInfo}>
          <Text style={styles.datoNum}>{total}</Text>
          <Text style={styles.datoLbl}>total</Text>
        </View>
        {med.frecuenciaHoras ? (
          <>
            <View style={styles.separadorV} />
            <View style={styles.datoInfo}>
              <Text style={styles.datoNum}>c/{med.frecuenciaHoras}h</Text>
              <Text style={styles.datoLbl}>frecuencia</Text>
            </View>
          </>
        ) : null}
      </View>

      {/* Barra de progreso */}
      <View style={styles.progresoWrap}>
        <View style={styles.progresoLabelFila}>
          <Text style={styles.progresoLabel}>Progreso del tratamiento</Text>
          <Text style={styles.progresoPct}>{pct}%</Text>
        </View>
        <View style={styles.barra}>
          <View
            style={[
              styles.barraFill,
              {
                width: `${pct}%` as any,
                backgroundColor: obtenerColorBarra(pct),
              },
            ]}
          />
        </View>
      </View>

      {/* Botón */}
      <TouchableOpacity
        style={styles.btnTomada}
        onPress={onTomar}
        disabled={guardando || med.pastillasRestantes === 0}
        activeOpacity={0.75}
      >
        {guardando ? (
          <ActivityIndicator color="#fff" size="small" />
        ) : (
          <>
            <Ionicons name="checkmark-circle-outline" size={22} color="#fff" />
            <Text style={styles.txtBtnTomada}>Ya me la tomé</Text>
          </>
        )}
      </TouchableOpacity>
    </View>
  );
}

// ──────────────────────────────────────────
// Pantalla principal
// ──────────────────────────────────────────
export default function MisTratamientosScreen() {
  const [medicamentos, setMedicamentos] = useState<MedicamentoActivo[]>([]);
  const [indicaciones, setIndicaciones] = useState<string | null>(null);
  const [tipoTratamiento, setTipoTratamiento] = useState<string>("");
  const [cargando, setCargando] = useState(true);
  const [guardandoIdx, setGuardandoIdx] = useState<number | null>(null);
  // Filtros nutricionales del plan asignado
  const [esBajoEnSodio, setEsBajoEnSodio] = useState(false);
  const [esSinAzucar, setEsSinAzucar] = useState(false);
  const [rutinaFisioSincronizada, setRutinaFisioSincronizada] = useState<any>(null);

  const { filtro } = useLocalSearchParams();
  const router = useRouter();

  // ── Cargar ──
  const cargarTratamiento = async () => {
    const usuarioActual = auth.currentUser;
    if (!usuarioActual || !filtro) return;

    try {
      setCargando(true);
      const idUnico = `${usuarioActual.uid}_${filtro}`;
      const docSnap = await getDoc(doc(db, "asignaciones", idUnico));

      if (docSnap.exists()) {
        const data = docSnap.data();
        setTipoTratamiento(data.tipo || "");
        try {
          const json = JSON.parse(data.detalles);

          if (filtro === "Médica") {
            if (json.medicamentos && Array.isArray(json.medicamentos)) {
              // Filtrar los que ya vencieron O ya no tienen pastillas
              const activos = json.medicamentos.filter(
                (m: MedicamentoActivo) => {
                  const diasR = calcularDiasRestantes(m.fechaFin);
                  return diasR > 0 && m.pastillasRestantes > 0;
                },
              );
              setMedicamentos(activos);

              // Programar recordatorios
            } else if (json.medicamento) {
              // Compatibilidad formato antiguo
              setMedicamentos([
                {
                  nombre: json.medicamento,
                  dosis: "",
                  frecuenciaHoras: json.frecuenciaHoras || "",
                  cantidadTotal: "1",
                  duracionTipo: "dias",
                  duracionValor: "1",
                  pastillasRestantes: 1,
                  fechaFin: new Date(
                    Date.now() + 30 * 24 * 3600 * 1000,
                  ).toISOString(),
                },
              ]);
            }
            if (json.instrucciones) setIndicaciones(json.instrucciones);
          } else {
            if (json.instrucciones) setIndicaciones(json.instrucciones);
            if (json.bajoEnSodio) setEsBajoEnSodio(json.bajoEnSodio);
            if (json.sinAzucarAniadida) setEsSinAzucar(json.sinAzucarAniadida);
            if (json.rutinaFisioSincronizada) setRutinaFisioSincronizada(json.rutinaFisioSincronizada);
          }
        } catch (e) {}
      }
    } catch (error) {
      Alert.alert("Error", "No pudimos cargar tus indicaciones.");
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarTratamiento();
  }, [filtro]);

  // ── Marcar pastilla tomada ──
  const marcarTomada = async (idx: number) => {
    const usuarioActual = auth.currentUser;
    if (!usuarioActual) return;

    const med = medicamentos[idx];
    if (med.pastillasRestantes <= 0) return;

    setGuardandoIdx(idx);
    try {
      const nuevasCantidad = med.pastillasRestantes - 1;
      const medsActualizados = medicamentos.map((m, i) =>
        i === idx ? { ...m, pastillasRestantes: nuevasCantidad } : m,
      );

      // Guardar en Firestore todos los medicamentos actualizados
      const idUnico = `${usuarioActual.uid}_${filtro}`;
      const docSnap = await getDoc(doc(db, "asignaciones", idUnico));
      if (docSnap.exists()) {
        const data = docSnap.data();
        const json = JSON.parse(data.detalles);

        // Sincronizar el medicamento modificado dentro del array completo guardado
        if (json.medicamentos && Array.isArray(json.medicamentos)) {
          const idxOriginal = json.medicamentos.findIndex(
            (m: MedicamentoActivo) => m.nombre === med.nombre,
          );
          if (idxOriginal >= 0) {
            json.medicamentos[idxOriginal].pastillasRestantes = nuevasCantidad;
          }
        }

        await setDoc(
          doc(db, "asignaciones", idUnico),
          { detalles: JSON.stringify(json) },
          { merge: true },
        );
      }

      // Si se acabaron las pastillas → cancelar recordatorio y filtrar
      if (nuevasCantidad === 0) {
        Alert.alert(
          "¡Tratamiento completado!",
          `Terminaste el ${med.nombre}. ¡Excelente disciplina! 🎉`,
        );
        setMedicamentos((prev) => prev.filter((_, i) => i !== idx));
      } else {
        Alert.alert(
          "✅ Registrado",
          `Quedan ${nuevasCantidad} pastillas de ${med.nombre}.`,
        );
        setMedicamentos(medsActualizados);
      }
    } catch (e) {
      Alert.alert("Error", "No se pudo registrar la toma.");
    } finally {
      setGuardandoIdx(null);
    }
  };

  // ── Títulos ──
  let tituloPantalla = "Mis Indicaciones";
  if (filtro === "Médica") tituloPantalla = "Receta Médica Actual";
  if (filtro === "Nutricion") tituloPantalla = "Mi Plan de Nutrición";
  if (filtro === "Terapia Fisio") tituloPantalla = "Mi Rutina de Ejercicios";

  return (
    <ScrollView style={styles.container}>
      <TouchableOpacity
        style={styles.botonRegresar}
        onPress={() => router.back()}
      >
        <Ionicons name="arrow-back" size={28} color="#208AEF" />
        <Text style={styles.textoRegresar}>Regresar</Text>
      </TouchableOpacity>

      <Text style={styles.titulo}>{tituloPantalla}</Text>

      {cargando ? (
        <ActivityIndicator
          style={{ marginTop: 50 }}
          size="large"
          color="#208AEF"
        />
      ) : (
        <>
          {/* ── MEDICAMENTOS (solo para rol Médica) ── */}
          {filtro === "Médica" && (
            <>
              {medicamentos.length === 0 ? (
                <Text style={styles.listaVacia}>
                  No tienes medicamentos activos en este momento.
                </Text>
              ) : (
                medicamentos.map((med, idx) => (
                  <TarjetaMedicamento
                    key={`${med.nombre}-${idx}`}
                    med={med}
                    onTomar={() => marcarTomada(idx)}
                    guardando={guardandoIdx === idx}
                  />
                ))
              )}
            </>
          )}
          {filtro === "Terapia Fisio" ? <MisTratamientosFisioScreen /> : null}
          {filtro === "Nutricion" ? <MisTratamientosNutriScreen /> : null}

          {/* ── INSTRUCCIONES (solo para Médica con notas adicionales) ── */}
          {filtro === "Médica" && indicaciones ? (
            <View style={styles.tarjetaInstrucciones}>
              <Text style={styles.lblIndicaciones}>
                Instrucciones adicionales
              </Text>
              <Text style={styles.textoInstruccion}>{indicaciones}</Text>
            </View>
          ) : null}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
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
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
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
    marginBottom: 24,
    lineHeight: 38,
  },

  // Tarjeta de medicamento
  tarjeta: {
    backgroundColor: "#FFFFFF",
    padding: 22,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: "#BBDEFB",
    marginBottom: 20,
    elevation: 2,
    shadowColor: "#1565C0",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
  },
  encabezadoTarjeta: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 18,
  },
  medNombre: { fontSize: 22, fontWeight: "900", color: "#1A1A2E" },
  medDosis: { fontSize: 18, color: "#4A4A6A", marginTop: 4 },
  badge: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 24,
    marginLeft: 10,
    alignSelf: "flex-start",
  },
  badgeTxt: { fontSize: 15, fontWeight: "800" },

  filaInfo: {
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
    backgroundColor: "#F0F4F8",
    borderRadius: 14,
    paddingVertical: 16,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: "#BBDEFB",
  },
  datoInfo: { alignItems: "center", flex: 1 },
  datoNum: { fontSize: 22, fontWeight: "900", color: "#1565C0" },
  datoLbl: { fontSize: 14, color: "#4A4A6A", marginTop: 4 },
  separadorV: { width: 1, height: 36, backgroundColor: "#BBDEFB" },

  progresoWrap: { marginBottom: 18 },
  progresoLabelFila: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  progresoLabel: { fontSize: 16, color: "#4A4A6A" },
  progresoPct: { fontSize: 16, fontWeight: "800", color: "#1A1A2E" },
  barra: {
    height: 14,
    backgroundColor: "#BBDEFB",
    borderRadius: 10,
    overflow: "hidden",
  },
  barraFill: { height: "100%", borderRadius: 10 },

  btnTomada: {
    backgroundColor: "#1565C0",
    paddingVertical: 20,
    borderRadius: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    elevation: 2,
  },
  txtBtnTomada: {
    color: "#FFFFFF",
    fontWeight: "900",
    fontSize: 20,
    marginLeft: 8,
  },

  // Tarjeta de instrucciones
  tarjetaInstrucciones: {
    backgroundColor: "#FFFFFF",
    padding: 24,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: "#BBDEFB",
    marginBottom: 30,
    elevation: 2,
  },
  lblIndicaciones: {
    fontSize: 20,
    fontWeight: "900",
    color: "#1565C0",
    marginBottom: 14,
  },
  textoInstruccion: {
    fontSize: 20,
    color: "#1A1A2E",
    lineHeight: 32,
  },

  listaVacia: {
    textAlign: "center",
    marginTop: 60,
    fontSize: 20,
    color: "#4A4A6A",
    lineHeight: 30,
  },
  badgesFila: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 16,
  },
  badgeFiltro: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 24,
  },
  badgeFiltroTxt: {
    fontSize: 16,
    fontWeight: "800",
  },

  // Sincronización fisio
  sincroBox: {
    backgroundColor: "#F0FFF4",
    borderRadius: 18,
    padding: 20,
    marginBottom: 24,
    borderWidth: 2,
    borderColor: "#86EFAC",
    borderLeftWidth: 6,
    borderLeftColor: "#15803D",
  },
  sincroHeaderFila: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 14,
  },
  sincroEmoji: { fontSize: 30 },
  sincroTitulo: { fontSize: 18, fontWeight: "900", color: "#15803D" },
  sincroSub: { fontSize: 14, color: "#4A5568", marginTop: 2, lineHeight: 20 },
  sincroDiaBox: {
    backgroundColor: "#DCFCE7",
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
  },
  sincroDiaTxt: { fontSize: 16, fontWeight: "800", color: "#166534", marginBottom: 6 },
  sincroEjTxt: { fontSize: 16, color: "#1A1A2E", lineHeight: 24, marginLeft: 4 },
});
