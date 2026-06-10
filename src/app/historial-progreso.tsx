/**
 * historial-progreso.tsx
 * Pantalla de Historial de Progreso para el PACIENTE.
 *
 * INTEGRACIÓN:
 * 1. Copia este archivo a tu carpeta app/
 * 2. En Paciente.tsx agrega la tarjeta del botón (código abajo)
 * 3. Instala la librería de PDF: npx expo install expo-print expo-sharing
 */

import { Ionicons } from "@expo/vector-icons";
import * as Print from "expo-print";
import { useRouter } from "expo-router";
import * as Sharing from "expo-sharing";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { BarChart, LineChart } from "react-native-chart-kit";
import { auth, db } from "../../firebaseConfig";

// ──────────────────────────────────────────
// Tipos
// ──────────────────────────────────────────
interface RegistroDiario {
  fecha: string; // "2024-06-02"
  peso: number | null;
  calorias: number | null;
}

interface HistorialData {
  registros: RegistroDiario[];
}

// ──────────────────────────────────────────
// Helpers
// ──────────────────────────────────────────
function fechaHoy(): string {
  return new Date().toISOString().split("T")[0];
}

function formatearFechaCorta(iso: string): string {
  const d = new Date(iso + "T12:00:00");
  return d.toLocaleDateString("es-MX", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

function ultimos7(registros: RegistroDiario[]): RegistroDiario[] {
  return [...registros]
    .sort((a, b) => a.fecha.localeCompare(b.fecha))
    .slice(-7);
}

const ANCHO = Dimensions.get("window").width - 40;

const CONFIG_GRAFICA = {
  backgroundGradientFrom: "#ffffff",
  backgroundGradientTo: "#ffffff",
  color: (opacity = 1) => `rgba(21, 101, 192, ${opacity})`,
  labelColor: () => "#888",
  strokeWidth: 2,
  barPercentage: 0.7,
  decimalPlaces: 1,
  propsForDots: { r: "5", strokeWidth: "2", stroke: "#1565C0" },
};

const CONFIG_GRAFICA_CAL = {
  ...CONFIG_GRAFICA,
  color: (opacity = 1) => `rgba(59, 109, 17, ${opacity})`,
  propsForDots: { r: "5", strokeWidth: "2", stroke: "#3B6D11" },
};

// ──────────────────────────────────────────
// Pantalla principal
// ──────────────────────────────────────────
export default function HistorialProgresoScreen() {
  const router = useRouter();
  const [historial, setHistorial] = useState<HistorialData>({ registros: [] });
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [exportando, setExportando] = useState(false);
  const [inputPeso, setInputPeso] = useState("");
  const [inputCalorias, setInputCalorias] = useState("");

  const idDoc = auth.currentUser ? `historial_${auth.currentUser.uid}` : null;

  // ── Cargar historial ──
  useEffect(() => {
    const cargar = async () => {
      if (!idDoc) return;
      try {
        const snap = await getDoc(doc(db, "historial", idDoc));
        if (snap.exists()) {
          setHistorial(snap.data() as HistorialData);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setCargando(false);
      }
    };
    cargar();
  }, []);

  // ── Guardar registro de hoy ──
  const guardarHoy = async () => {
    if (!inputPeso && !inputCalorias) {
      Alert.alert("Aviso", "Ingresa al menos el peso o las calorías.");
      return;
    }
    if (!idDoc) return;
    setGuardando(true);
    try {
      const hoy = fechaHoy();
      const nuevoRegistro: RegistroDiario = {
        fecha: hoy,
        peso: inputPeso ? parseFloat(inputPeso) : null,
        calorias: inputCalorias ? parseInt(inputCalorias) : null,
      };

      // Reemplaza si ya hay registro de hoy
      const registrosActualizados = [
        ...historial.registros.filter((r) => r.fecha !== hoy),
        nuevoRegistro,
      ];

      const nuevoHistorial: HistorialData = {
        registros: registrosActualizados,
      };
      await setDoc(doc(db, "historial", idDoc), nuevoHistorial);
      setHistorial(nuevoHistorial);
      setInputPeso("");
      setInputCalorias("");
      Alert.alert(
        "✅ Guardado",
        "Tu registro de hoy fue guardado correctamente.",
      );
    } catch (e) {
      Alert.alert("Error", "No se pudo guardar el registro.");
    } finally {
      setGuardando(false);
    }
  };

  // ── Exportar PDF ──
  const exportarPDF = async () => {
    setExportando(true);
    try {
      const semana = ultimos7(historial.registros);
      const filasPeso = semana
        .map(
          (r) =>
            `<tr><td>${formatearFechaCorta(r.fecha)}</td><td>${r.peso !== null ? r.peso + " kg" : "—"}</td><td>${r.calorias !== null ? r.calorias.toLocaleString() + " cal" : "—"}</td></tr>`,
        )
        .join("");

      const promedioCalInt = semana.filter((r) => r.calorias !== null);
      const promCal =
        promedioCalInt.length > 0
          ? Math.round(
              promedioCalInt.reduce((a, r) => a + (r.calorias ?? 0), 0) /
                promedioCalInt.length,
            )
          : 0;

      const pesoActual =
        semana.filter((r) => r.peso !== null).slice(-1)[0]?.peso ?? "—";
      const pesoInicial = semana.filter((r) => r.peso !== null)[0]?.peso ?? "—";
      const cambio =
        typeof pesoActual === "number" && typeof pesoInicial === "number"
          ? (pesoActual - pesoInicial).toFixed(1)
          : "—";

      const html = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8"/>
          <style>
            body { font-family: Arial, sans-serif; padding: 40px; color: #222; }
            h1 { color: #1565C0; font-size: 24px; margin-bottom: 4px; }
            .sub { color: #888; font-size: 14px; margin-bottom: 30px; }
            .metricas { display: flex; gap: 20px; margin-bottom: 30px; }
            .metrica { background: #F0F4F8; border-radius: 10px; padding: 16px 20px; flex: 1; text-align: center; }
            .metrica-num { font-size: 26px; font-weight: bold; color: #1565C0; }
            .metrica-lbl { font-size: 12px; color: #666; margin-top: 4px; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th { background: #1565C0; color: white; padding: 10px; text-align: left; font-size: 13px; }
            td { padding: 10px; border-bottom: 1px solid #eee; font-size: 13px; }
            tr:nth-child(even) td { background: #F8FAFF; }
            h2 { font-size: 16px; color: #333; margin-top: 30px; margin-bottom: 10px; border-left: 4px solid #1565C0; padding-left: 10px; }
            .footer { margin-top: 40px; font-size: 11px; color: #bbb; text-align: center; }
          </style>
        </head>
        <body>
          <h1>Reporte de Progreso — VidaPlena</h1>
          <div class="sub">Generado el ${new Date().toLocaleDateString("es-MX", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}</div>

          <div class="metricas">
            <div class="metrica"><div class="metrica-num">${pesoActual} kg</div><div class="metrica-lbl">Peso actual</div></div>
            <div class="metrica"><div class="metrica-num">${cambio} kg</div><div class="metrica-lbl">Cambio semanal</div></div>
            <div class="metrica"><div class="metrica-num">${promCal.toLocaleString()}</div><div class="metrica-lbl">Cal promedio/día</div></div>
            <div class="metrica"><div class="metrica-num">${semana.length}</div><div class="metrica-lbl">Días registrados</div></div>
          </div>

          <h2>Registros de la semana</h2>
          <table>
            <thead><tr><th>Fecha</th><th>Peso</th><th>Calorías</th></tr></thead>
            <tbody>${filasPeso}</tbody>
          </table>

          <div class="footer">VidaPlena — Reporte generado automáticamente. Consulta siempre a tu especialista de salud.</div>
        </body>
        </html>
      `;

      const { uri } = await Print.printToFileAsync({ html, base64: false });
      await Sharing.shareAsync(uri, {
        mimeType: "application/pdf",
        dialogTitle: "Compartir reporte de progreso",
        UTI: "com.adobe.pdf",
      });
    } catch (e) {
      Alert.alert("Error", "No se pudo generar el PDF.");
    } finally {
      setExportando(false);
    }
  };

  // ── Calcular datos para gráficas ──
  const semana = ultimos7(historial.registros);
  const labelsSemana = semana.map((r) => {
    const d = new Date(r.fecha + "T12:00:00");
    return d.toLocaleDateString("es-MX", { weekday: "short" });
  });

  const dataPeso = semana.map((r) => r.peso ?? 0);
  const dataCal = semana.map((r) => r.calorias ?? 0);

  const pesoActual =
    semana.filter((r) => r.peso !== null && r.peso !== undefined).slice(-1)[0]
      ?.peso ?? undefined;
  const pesoInicial =
    semana.filter((r) => r.peso !== null && r.peso !== undefined)[0]?.peso ??
    undefined;
  const cambioPeso =
    pesoActual !== undefined && pesoInicial !== undefined
      ? ((pesoActual as number) - (pesoInicial as number)).toFixed(1)
      : null;

  const calesConDatos = semana.filter((r) => r.calorias !== null);
  const promCalorias =
    calesConDatos.length > 0
      ? Math.round(
          calesConDatos.reduce((a, r) => a + (r.calorias ?? 0), 0) /
            calesConDatos.length,
        )
      : null;

  if (cargando) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" color="#1565C0" />
        <Text style={{ marginTop: 12, color: "#666", fontSize: 16 }}>
          Cargando tu historial...
        </Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={es.container}
      contentContainerStyle={{ paddingBottom: 50 }}
    >
      {/* Header */}
      <TouchableOpacity style={es.btnRegresar} onPress={() => router.back()}>
        <Ionicons name="arrow-back" size={26} color="#1565C0" />
        <Text style={es.txtRegresar}>Regresar</Text>
      </TouchableOpacity>

      <View style={es.headerFila}>
        <View>
          <Text style={es.titulo}>Mi Progreso</Text>
          <Text style={es.sub}>Últimos 7 registros</Text>
        </View>
        <TouchableOpacity
          style={es.btnPDF}
          onPress={exportarPDF}
          disabled={exportando}
        >
          {exportando ? (
            <ActivityIndicator size="small" color="#1565C0" />
          ) : (
            <>
              <Ionicons
                name="document-text-outline"
                size={18}
                color="#1565C0"
              />
              <Text style={es.btnPDFTxt}>Exportar PDF</Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      {/* Métricas resumen */}
      <View style={es.metricasGrid}>
        <View style={es.metricaCard}>
          <Text style={es.metricaNum}>
            {pesoActual !== undefined ? pesoActual + " kg" : "—"}
          </Text>
          <Text style={es.metricaLbl}>Peso actual</Text>
        </View>
        <View style={es.metricaCard}>
          <Text
            style={[
              es.metricaNum,
              cambioPeso !== null && parseFloat(cambioPeso) < 0
                ? { color: "#E53E3E" }
                : { color: "#3B6D11" },
            ]}
          >
            {cambioPeso !== null
              ? (parseFloat(cambioPeso) > 0 ? "+" : "") + cambioPeso + " kg"
              : "—"}
          </Text>
          <Text style={es.metricaLbl}>Cambio semanal</Text>
        </View>
        <View style={es.metricaCard}>
          <Text style={es.metricaNum}>
            {promCalorias !== null ? promCalorias.toLocaleString() : "—"}
          </Text>
          <Text style={es.metricaLbl}>Cal promedio</Text>
        </View>
        <View style={es.metricaCard}>
          <Text style={es.metricaNum}>{semana.length}</Text>
          <Text style={es.metricaLbl}>Días reg.</Text>
        </View>
      </View>

      {/* Gráfica de peso */}
      {dataPeso.some((v) => v > 0) && (
        <View style={es.seccion}>
          <Text style={es.secTitulo}>Evolución del peso</Text>
          <LineChart
            data={{ labels: labelsSemana, datasets: [{ data: dataPeso }] }}
            width={ANCHO}
            height={180}
            chartConfig={CONFIG_GRAFICA}
            bezier
            style={{ borderRadius: 12, marginLeft: -16 }}
            withInnerLines={false}
            yAxisSuffix=" kg"
          />
        </View>
      )}

      {/* Gráfica de calorías */}
      {dataCal.some((v) => v > 0) && (
        <View style={es.seccion}>
          <Text style={es.secTitulo}>Calorías consumidas por día</Text>
          <BarChart
            data={{ labels: labelsSemana, datasets: [{ data: dataCal }] }}
            width={ANCHO}
            height={160}
            chartConfig={CONFIG_GRAFICA_CAL}
            style={{ borderRadius: 12, marginLeft: -16 }}
            withInnerLines={false}
            yAxisLabel=""
            yAxisSuffix=""
            showValuesOnTopOfBars
          />
        </View>
      )}

      {semana.length === 0 && (
        <View style={es.sinDatos}>
          <Ionicons name="stats-chart-outline" size={48} color="#C0DD97" />
          <Text style={es.sinDatosTxt}>Aún no tienes registros.</Text>
          <Text style={es.sinDatosSub}>
            Usa el formulario de abajo para empezar.
          </Text>
        </View>
      )}

      {/* Registros recientes */}
      {semana.length > 0 && (
        <View style={es.seccion}>
          <Text style={es.secTitulo}>Registros recientes</Text>
          {[...semana].reverse().map((r, i) => (
            <View key={i} style={es.registroItem}>
              <Text style={es.registroFecha}>
                {formatearFechaCorta(r.fecha)}
              </Text>
              <Text style={es.registroVal}>
                {r.peso !== null ? r.peso + " kg" : "—"}
              </Text>
              <Text style={es.registroCal}>
                {r.calorias !== null
                  ? r.calorias.toLocaleString() + " cal"
                  : "—"}
              </Text>
            </View>
          ))}
        </View>
      )}

      {/* Formulario de registro */}
      <View style={es.seccion}>
        <Text style={es.secTitulo}>Registrar hoy</Text>
        <Text style={es.secSub}>Llena uno o los dos campos</Text>
        <View style={es.inputFila}>
          <View style={{ flex: 1 }}>
            <Text style={es.inputLbl}>Peso (kg)</Text>
            <TextInput
              style={es.input}
              keyboardType="decimal-pad"
              placeholder="Ej. 68.5"
              value={inputPeso}
              onChangeText={setInputPeso}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={es.inputLbl}>Calorías consumidas</Text>
            <TextInput
              style={es.input}
              keyboardType="numeric"
              placeholder="Ej. 1800"
              value={inputCalorias}
              onChangeText={setInputCalorias}
            />
          </View>
        </View>
        <TouchableOpacity
          style={es.btnGuardar}
          onPress={guardarHoy}
          disabled={guardando}
        >
          {guardando ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Ionicons name="save-outline" size={20} color="#fff" />
              <Text style={es.btnGuardarTxt}>Guardar registro de hoy</Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

// ──────────────────────────────────────────
// Estilos
// ──────────────────────────────────────────
const es = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F0F4F8", padding: 20 },

  btnRegresar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 20,
    marginBottom: 16,
  },
  txtRegresar: { color: "#1565C0", fontSize: 18, fontWeight: "bold" },

  headerFila: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    marginBottom: 20,
  },
  titulo: { fontSize: 28, fontWeight: "900", color: "#1A1A2E" },
  sub: { fontSize: 14, color: "#888", marginTop: 2 },
  btnPDF: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: "#1565C0",
    borderRadius: 10,
    backgroundColor: "#E6F1FB",
  },
  btnPDFTxt: { color: "#1565C0", fontWeight: "700", fontSize: 14 },

  metricasGrid: { flexDirection: "row", gap: 8, marginBottom: 20 },
  metricaCard: {
    flex: 1,
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 12,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#BBDEFB",
  },
  metricaNum: { fontSize: 18, fontWeight: "900", color: "#1565C0" },
  metricaLbl: {
    fontSize: 11,
    color: "#888",
    marginTop: 3,
    textAlign: "center",
  },

  seccion: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  secTitulo: {
    fontSize: 17,
    fontWeight: "800",
    color: "#222",
    marginBottom: 4,
  },
  secSub: { fontSize: 13, color: "#888", marginBottom: 14 },

  registroItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 0.5,
    borderBottomColor: "#eee",
  },
  registroFecha: { fontSize: 14, color: "#666", flex: 1 },
  registroVal: {
    fontSize: 15,
    fontWeight: "700",
    color: "#1565C0",
    flex: 1,
    textAlign: "center",
  },
  registroCal: { fontSize: 14, color: "#3B6D11", flex: 1, textAlign: "right" },

  inputFila: { flexDirection: "row", gap: 12, marginBottom: 14 },
  inputLbl: { fontSize: 13, fontWeight: "700", color: "#444", marginBottom: 6 },
  input: {
    backgroundColor: "#F0F4F8",
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 10,
    padding: 14,
    fontSize: 16,
    color: "#222",
  },

  btnGuardar: {
    backgroundColor: "#1565C0",
    padding: 16,
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  btnGuardarTxt: { color: "#fff", fontWeight: "900", fontSize: 17 },

  sinDatos: { alignItems: "center", padding: 40 },
  sinDatosTxt: {
    fontSize: 18,
    color: "#888",
    marginTop: 14,
    fontWeight: "700",
  },
  sinDatosSub: {
    fontSize: 14,
    color: "#aaa",
    marginTop: 6,
    textAlign: "center",
  },
});
