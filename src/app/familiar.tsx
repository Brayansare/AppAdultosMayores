import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
} from "firebase/firestore";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { db } from "../../firebaseConfig";

// ─────────────────────────────────────────
// Tipos
// ─────────────────────────────────────────
interface PacienteVinculado {
  id: string;
  email: string;
  edad?: number;
  peso?: number;
  altura?: number;
  tipoSangre?: string;
  diabetes?: string;
  hipertension?: string;
  cardiaco?: string;
  dolorArticular?: string;
  asma?: string;
  tiroides?: string;
  fuma?: string;
  alcohol?: string;
  ejercicio?: string;
  alergias?: string;
  medicamentosActuales?: string;
  antecedentesFamiliares?: string;
}

interface Medicamento {
  nombre: string;
  dosis: string;
  pastillasRestantes: number;
  cantidadTotal: string;
  fechaFin: string;
}

interface EjercicioFisio {
  nombre: string;
  series?: string;
  repeticiones?: string;
  descripcion?: string;
}

interface ComidaTiempo {
  nombre: string;
  dias: string[];
  alimentos: string;
}

interface PlanNutri {
  tiempos: ComidaTiempo[];
  prohibidos: string;
  recomendados: string;
  metaAguaLitros: number;
  notas: string;
}

interface ResumenTratamiento {
  tipo: string;
  medicamentos?: Medicamento[];
  instrucciones?: string;
  rutina?: Record<string, EjercicioFisio[]>;
  planNutri?: PlanNutri;
}

function calcularDiasRestantes(fechaFinISO: string): number {
  const hoy = new Date();
  const fin = new Date(fechaFinISO);
  return Math.max(
    0,
    Math.ceil((fin.getTime() - hoy.getTime()) / (1000 * 60 * 60 * 24)),
  );
}

function calcularIMC(peso: number, altura: number) {
  const a = altura / 100;
  const imc = peso / (a * a);
  const val = parseFloat(imc.toFixed(1));
  const etiqueta =
    val < 18.5
      ? "Bajo peso"
      : val < 25
        ? "Normal"
        : val < 30
          ? "Sobrepeso"
          : "Obesidad";
  const color =
    val < 18.5
      ? "#3182CE"
      : val < 25
        ? "#38A169"
        : val < 30
          ? "#D69E2E"
          : "#E53E3E";
  return { valor: val.toFixed(1), etiqueta, color };
}

// ─────────────────────────────────────────
// Sub-componentes
// ─────────────────────────────────────────
function SeccionHeader({
  icono,
  titulo,
  color = "#2B6CB0",
}: {
  icono: any;
  titulo: string;
  color?: string;
}) {
  return (
    <View style={styles.seccionHeader}>
      <View style={[styles.seccionIcono, { backgroundColor: color }]}>
        <Ionicons name={icono} size={16} color="#fff" />
      </View>
      <Text style={styles.seccionTitulo}>{titulo}</Text>
    </View>
  );
}

function CondicionRow({ label, valor }: { label: string; valor?: string }) {
  const esSi = valor === "Sí";
  return (
    <View style={styles.condRow}>
      <Text style={styles.condLabel}>{label}</Text>
      <View
        style={[
          styles.condBadge,
          { backgroundColor: esSi ? "#FED7D7" : "#C6F6D5" },
        ]}
      >
        <Text style={[styles.condVal, { color: esSi ? "#C53030" : "#276749" }]}>
          {valor ?? "—"}
        </Text>
      </View>
    </View>
  );
}

// ─────────────────────────────────────────
// Pantalla principal
// ─────────────────────────────────────────

const DIAS_ES = [
  "Domingo",
  "Lunes",
  "Martes",
  "Miércoles",
  "Jueves",
  "Viernes",
  "Sábado",
];
function diaHoy() {
  return DIAS_ES[new Date().getDay()];
}

function PlanNutriView({ plan }: { plan: PlanNutri }) {
  const hoy = diaHoy();
  const tiemposOrdenados = [
    ...plan.tiempos.filter((t) => t.dias.includes(hoy)),
    ...plan.tiempos.filter((t) => !t.dias.includes(hoy)),
  ];
  return (
    <View style={{ marginTop: 8 }}>
      {tiemposOrdenados.map((t, i) => {
        const esHoy = t.dias.includes(hoy);
        const sinAlimentos = !t.alimentos.trim();
        if (sinAlimentos && t.dias.length === 0) return null;
        return (
          <View
            key={i}
            style={[styles.nutriTiempoCard, esHoy && styles.nutriTiempoHoy]}
          >
            <View style={styles.nutriTiempoHeader}>
              <Text style={styles.nutriTiempoNombre}>{t.nombre}</Text>
              {esHoy && (
                <View style={styles.nutriBadgeHoy}>
                  <Text style={styles.nutriBadgeHoyTxt}>Hoy</Text>
                </View>
              )}
            </View>
            <Text style={styles.nutriDias}>
              {t.dias.length === 7
                ? "Todos los días"
                : t.dias.length === 0
                  ? "Sin días asignados"
                  : t.dias.join(" · ")}
            </Text>
            {t.alimentos ? (
              <Text style={styles.nutriAlimentos}>{t.alimentos}</Text>
            ) : null}
          </View>
        );
      })}
      {!!plan.prohibidos && (
        <View style={styles.nutriListaRojo}>
          <Text style={styles.nutriListaTituloRojo}>🚫 Alimentos a evitar</Text>
          <Text style={styles.nutriListaTxtRojo}>{plan.prohibidos}</Text>
        </View>
      )}
      {!!plan.recomendados && (
        <View style={styles.nutriListaVerde}>
          <Text style={styles.nutriListaTituloVerde}>
            ✅ Alimentos recomendados
          </Text>
          <Text style={styles.nutriListaTxtVerde}>{plan.recomendados}</Text>
        </View>
      )}
      <View style={styles.nutriAgua}>
        <Text style={styles.nutriAguaTxt}>
          💧 Meta de agua:{" "}
          <Text style={{ fontWeight: "800", color: "#2563EB" }}>
            {plan.metaAguaLitros.toFixed(1)} L/día
          </Text>
        </Text>
      </View>
      {!!plan.notas && (
        <View style={styles.nutriNotas}>
          <Text style={styles.nutriNotasTitulo}>📝 Notas</Text>
          <Text style={styles.nutriNotasTxt}>{plan.notas}</Text>
        </View>
      )}
    </View>
  );
}

export default function FamiliarScreen() {
  const router = useRouter();

  const [busqueda, setBusqueda] = useState("");
  const [buscando, setBuscando] = useState(false);
  const [paciente, setPaciente] = useState<PacienteVinculado | null>(null);
  const [tratamientos, setTratamientos] = useState<ResumenTratamiento[]>([]);
  const [cargandoTratamientos, setCargandoTratamientos] = useState(false);
  const [seccionAbierta, setSeccionAbierta] = useState<string | null>("perfil");

  // ── Buscar paciente por correo ──
  const buscarPaciente = async () => {
    const correo = busqueda.trim().toLowerCase();
    if (!correo) {
      Alert.alert("Aviso", "Escribe el correo del paciente.");
      return;
    }
    setBuscando(true);
    setPaciente(null);
    setTratamientos([]);
    try {
      const q = query(
        collection(db, "usuarios"),
        where("rol", "==", "Paciente"),
        where("email", "==", correo),
      );
      const snap = await getDocs(q);
      if (snap.empty) {
        Alert.alert("No encontrado", "No existe un paciente con ese correo.");
        return;
      }
      const docData = snap.docs[0];
      setPaciente({ id: docData.id, ...docData.data() } as PacienteVinculado);
      cargarTratamientos(docData.id);
    } catch (e) {
      Alert.alert("Error", "No se pudo realizar la búsqueda.");
    } finally {
      setBuscando(false);
    }
  };

  // ── Cargar tratamientos del paciente ──
  const cargarTratamientos = async (pacienteId: string) => {
    setCargandoTratamientos(true);
    try {
      const tipos = ["Médica", "Nutricion", "Terapia Fisio"];
      const resultados: ResumenTratamiento[] = [];
      for (const tipo of tipos) {
        const idUnico = `${pacienteId}_${tipo}`;
        const snap = await getDoc(doc(db, "asignaciones", idUnico));
        if (snap.exists()) {
          const data = snap.data();
          try {
            const json = JSON.parse(data.detalles);
            const res: ResumenTratamiento = { tipo };
            if (json.medicamentos) res.medicamentos = json.medicamentos;
            if (json.instrucciones) res.instrucciones = json.instrucciones;
            if (json.rutina) res.rutina = json.rutina;
            if (json.planNutri) res.planNutri = json.planNutri;
            resultados.push(res);
          } catch {}
        }
      }
      setTratamientos(resultados);
    } catch (e) {
      console.error(e);
    } finally {
      setCargandoTratamientos(false);
    }
  };

  const toggle = (seccion: string) =>
    setSeccionAbierta((prev) => (prev === seccion ? null : seccion));

  const tieneExpediente = paciente && paciente.edad !== undefined;
  const imc =
    paciente?.peso && paciente?.altura
      ? calcularIMC(paciente.peso, paciente.altura)
      : null;

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* ── Header ── */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.replace("/")}
          style={styles.btnBack}
        >
          <Ionicons name="arrow-back" size={22} color="#7C3AED" />
        </TouchableOpacity>
        <View style={styles.headerAvatar}>
          <Ionicons name="people" size={34} color="#fff" />
        </View>
        <Text style={styles.headerTitulo}>Portal del Familiar</Text>
        <Text style={styles.headerSub}>
          Monitorea el bienestar de tu ser querido
        </Text>
      </View>

      {/* ── Buscador ── */}
      <View style={styles.buscadorCard}>
        <Text style={styles.buscadorTitulo}>Buscar paciente</Text>
        <Text style={styles.buscadorSub}>
          Ingresa el correo con el que se registró
        </Text>
        <View style={styles.buscadorFila}>
          <TextInput
            style={styles.buscadorInput}
            placeholder="correo@ejemplo.com"
            placeholderTextColor="#A0AEC0"
            value={busqueda}
            onChangeText={setBusqueda}
            autoCapitalize="none"
            keyboardType="email-address"
          />
          <TouchableOpacity
            style={styles.btnBuscar}
            onPress={buscarPaciente}
            disabled={buscando}
          >
            {buscando ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <Ionicons name="search" size={20} color="#fff" />
            )}
          </TouchableOpacity>
        </View>
      </View>

      {/* ── Resultados ── */}
      {paciente && (
        <View style={{ paddingHorizontal: 16 }}>
          {/* Cabecera del paciente */}
          <View style={styles.pacienteHeader}>
            <View style={styles.pacienteAvatar}>
              <Ionicons name="person" size={28} color="#7C3AED" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.pacienteEmail}>{paciente.email}</Text>
              <Text style={styles.pacienteTag}>
                {tieneExpediente
                  ? "✅ Expediente completo"
                  : "⚠️ Sin expediente médico"}
              </Text>
            </View>
          </View>

          {/* ── Sección: Perfil médico ── */}
          {tieneExpediente && (
            <View style={styles.seccion}>
              <TouchableOpacity
                onPress={() => toggle("perfil")}
                style={styles.seccionToggle}
              >
                <SeccionHeader
                  icono="body-outline"
                  titulo="Perfil Médico"
                  color="#2B6CB0"
                />
                <Ionicons
                  name={
                    seccionAbierta === "perfil" ? "chevron-up" : "chevron-down"
                  }
                  size={20}
                  color="#A0AEC0"
                />
              </TouchableOpacity>

              {seccionAbierta === "perfil" && (
                <>
                  {/* Datos numéricos */}
                  <View style={styles.datosFila}>
                    {[
                      { val: `${paciente.edad}`, lbl: "años" },
                      { val: `${paciente.peso}`, lbl: "kg" },
                      { val: `${paciente.altura ?? "—"}`, lbl: "cm" },
                      {
                        val: paciente.tipoSangre || "—",
                        lbl: "sangre",
                        color: "#E53E3E",
                      },
                    ].map(({ val, lbl, color }, i) => (
                      <View key={i} style={styles.datoItem}>
                        <Text style={[styles.datoNum, color ? { color } : {}]}>
                          {val}
                        </Text>
                        <Text style={styles.datoLbl}>{lbl}</Text>
                      </View>
                    ))}
                  </View>

                  {/* IMC */}
                  {imc && (
                    <View style={[styles.imcRow, { borderColor: imc.color }]}>
                      <Text style={[styles.imcValor, { color: imc.color }]}>
                        IMC {imc.valor}
                      </Text>
                      <Text style={[styles.imcEtiqueta, { color: imc.color }]}>
                        {imc.etiqueta}
                      </Text>
                    </View>
                  )}

                  {/* Condiciones */}
                  <Text style={styles.subLbl}>Condiciones médicas</Text>
                  {[
                    { label: "Diabetes", valor: paciente.diabetes },
                    { label: "Hipertensión", valor: paciente.hipertension },
                    { label: "Problemas cardíacos", valor: paciente.cardiaco },
                    {
                      label: "Dolor articular",
                      valor: paciente.dolorArticular,
                    },
                    { label: "Asma", valor: paciente.asma },
                    { label: "Tiroides", valor: paciente.tiroides },
                  ].map(({ label, valor }) => (
                    <CondicionRow key={label} label={label} valor={valor} />
                  ))}

                  {/* Hábitos */}
                  <Text style={[styles.subLbl, { marginTop: 12 }]}>
                    Hábitos
                  </Text>
                  {[
                    { label: "Fuma", valor: paciente.fuma },
                    { label: "Alcohol", valor: paciente.alcohol },
                  ].map(({ label, valor }) => (
                    <CondicionRow key={label} label={label} valor={valor} />
                  ))}
                  {paciente.ejercicio && (
                    <View style={styles.condRow}>
                      <Text style={styles.condLabel}>Ejercicio</Text>
                      <View
                        style={[
                          styles.condBadge,
                          { backgroundColor: "#BEE3F8" },
                        ]}
                      >
                        <Text style={[styles.condVal, { color: "#2B6CB0" }]}>
                          {paciente.ejercicio}
                        </Text>
                      </View>
                    </View>
                  )}

                  {/* Alergias */}
                  {paciente.alergias ? (
                    <>
                      <Text style={[styles.subLbl, { marginTop: 12 }]}>
                        Alergias
                      </Text>
                      <Text style={styles.textoLibre}>{paciente.alergias}</Text>
                    </>
                  ) : null}

                  {/* Antecedentes */}
                  {paciente.antecedentesFamiliares ? (
                    <>
                      <Text style={[styles.subLbl, { marginTop: 12 }]}>
                        Antecedentes familiares
                      </Text>
                      <Text style={styles.textoLibre}>
                        {paciente.antecedentesFamiliares}
                      </Text>
                    </>
                  ) : null}
                </>
              )}
            </View>
          )}

          {/* ── Sección: Tratamientos ── */}
          {cargandoTratamientos ? (
            <ActivityIndicator color="#7C3AED" style={{ marginTop: 20 }} />
          ) : tratamientos.length === 0 ? (
            <View style={styles.sinTratamiento}>
              <Ionicons name="document-outline" size={32} color="#CBD5E0" />
              <Text style={styles.sinTratamientoTxt}>
                Sin tratamientos asignados aún
              </Text>
            </View>
          ) : (
            tratamientos.map((t) => (
              <View key={t.tipo} style={styles.seccion}>
                <TouchableOpacity
                  onPress={() => toggle(t.tipo)}
                  style={styles.seccionToggle}
                >
                  <SeccionHeader
                    icono={
                      t.tipo === "Médica"
                        ? "medkit-outline"
                        : t.tipo === "Nutricion"
                          ? "nutrition-outline"
                          : "fitness-outline"
                    }
                    titulo={
                      t.tipo === "Médica"
                        ? "Receta Médica"
                        : t.tipo === "Nutricion"
                          ? "Plan de Nutrición"
                          : "Rutina de Ejercicios"
                    }
                    color={
                      t.tipo === "Médica"
                        ? "#E53E3E"
                        : t.tipo === "Nutricion"
                          ? "#D69E2E"
                          : "#38A169"
                    }
                  />
                  <Ionicons
                    name={
                      seccionAbierta === t.tipo ? "chevron-up" : "chevron-down"
                    }
                    size={20}
                    color="#A0AEC0"
                  />
                </TouchableOpacity>

                {seccionAbierta === t.tipo && (
                  <>
                    {/* Medicamentos */}
                    {t.medicamentos && t.medicamentos.length > 0 && (
                      <View style={{ marginTop: 8 }}>
                        {t.medicamentos.map((med, i) => {
                          const total = parseInt(med.cantidadTotal) || 1;
                          const tomadas = total - med.pastillasRestantes;
                          const pct = Math.round((tomadas / total) * 100);
                          const dias = calcularDiasRestantes(med.fechaFin);
                          const colorBarra =
                            pct >= 70
                              ? "#E53E3E"
                              : pct >= 40
                                ? "#D69E2E"
                                : "#38A169";
                          return (
                            <View key={i} style={styles.medCard}>
                              <View style={styles.medHeader}>
                                <Text style={styles.medNombre}>
                                  {med.nombre}
                                </Text>
                                {med.dosis ? (
                                  <Text style={styles.medDosis}>
                                    {med.dosis}
                                  </Text>
                                ) : null}
                                <View
                                  style={[
                                    styles.diasBadge,
                                    {
                                      backgroundColor:
                                        dias <= 3
                                          ? "#FED7D7"
                                          : dias <= 7
                                            ? "#FEEBC8"
                                            : "#C6F6D5",
                                    },
                                  ]}
                                >
                                  <Text
                                    style={[
                                      styles.diasTxt,
                                      {
                                        color:
                                          dias <= 3
                                            ? "#C53030"
                                            : dias <= 7
                                              ? "#C05621"
                                              : "#276749",
                                      },
                                    ]}
                                  >
                                    {dias === 0 ? "Último día" : `${dias} días`}
                                  </Text>
                                </View>
                              </View>

                              {/* Barra progreso */}
                              <View style={styles.progresoWrap}>
                                <View style={styles.progresoLabelFila}>
                                  <Text style={styles.progresoLabel}>
                                    Progreso
                                  </Text>
                                  <Text style={styles.progresoPct}>{pct}%</Text>
                                </View>
                                <View style={styles.barra}>
                                  <View
                                    style={[
                                      styles.barraFill,
                                      {
                                        width: `${pct}%` as any,
                                        backgroundColor: colorBarra,
                                      },
                                    ]}
                                  />
                                </View>
                              </View>

                              <View style={styles.medStats}>
                                <Text style={styles.medStatTxt}>
                                  <Text
                                    style={{
                                      fontWeight: "700",
                                      color: "#38A169",
                                    }}
                                  >
                                    {tomadas}
                                  </Text>{" "}
                                  tomadas
                                </Text>
                                <Text style={styles.medStatTxt}>
                                  <Text
                                    style={{
                                      fontWeight: "700",
                                      color: "#E53E3E",
                                    }}
                                  >
                                    {med.pastillasRestantes}
                                  </Text>{" "}
                                  quedan
                                </Text>
                                <Text style={styles.medStatTxt}>
                                  <Text
                                    style={{
                                      fontWeight: "700",
                                      color: "#2B6CB0",
                                    }}
                                  >
                                    {total}
                                  </Text>{" "}
                                  total
                                </Text>
                              </View>
                            </View>
                          );
                        })}
                      </View>
                    )}

                    {/* Plan de nutrición estructurado */}
                    {t.tipo === "Nutricion" && t.planNutri && (
                      <PlanNutriView plan={t.planNutri} />
                    )}
                    {/* Fallback: instrucciones de texto plano (datos viejos) */}
                    {t.tipo !== "Nutricion" && t.instrucciones && (
                      <View style={styles.instruccionesBox}>
                        <Text style={styles.instruccionesTxt}>
                          {t.instrucciones}
                        </Text>
                      </View>
                    )}

                    {/* Rutina de fisioterapia */}
                    {t.rutina &&
                      Object.entries(t.rutina).map(([dia, ejercicios]) => {
                        if (!ejercicios || ejercicios.length === 0) return null;
                        return (
                          <View key={dia} style={styles.rutinaDiaBox}>
                            <Text style={styles.rutinaDiaTitulo}>📅 {dia}</Text>
                            {ejercicios.map((ej, i) => (
                              <View key={i} style={styles.ejercicioRow}>
                                <View style={styles.ejercicioNum}>
                                  <Text style={styles.ejercicioNumTxt}>
                                    {i + 1}
                                  </Text>
                                </View>
                                <View style={{ flex: 1 }}>
                                  <Text style={styles.ejercicioNombre}>
                                    {ej.nombre}
                                  </Text>
                                  {(ej.series || ej.repeticiones) && (
                                    <Text style={styles.ejercicioDetalle}>
                                      {ej.series ? `${ej.series} series` : ""}
                                      {ej.series && ej.repeticiones
                                        ? "  •  "
                                        : ""}
                                      {ej.repeticiones
                                        ? `${ej.repeticiones} reps`
                                        : ""}
                                    </Text>
                                  )}
                                  {ej.descripcion ? (
                                    <Text style={styles.ejercicioDesc}>
                                      {ej.descripcion}
                                    </Text>
                                  ) : null}
                                </View>
                              </View>
                            ))}
                          </View>
                        );
                      })}
                  </>
                )}
              </View>
            ))
          )}

          {/* Nota informativa */}
          <View style={styles.notaInfo}>
            <Ionicons name="eye-outline" size={16} color="#7C3AED" />
            <Text style={styles.notaTxt}>
              Estás viendo esta información en modo de solo lectura.
            </Text>
          </View>
        </View>
      )}

      {/* Cerrar sesión */}
      <TouchableOpacity
        style={styles.btnSalir}
        onPress={() => router.replace("/")}
      >
        <Text style={styles.btnSalirTxt}>Cerrar Sesión</Text>
      </TouchableOpacity>

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

// ─────────────────────────────────────────
// Estilos
// ─────────────────────────────────────────
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F7FAFC" },

  // Header
  header: {
    backgroundColor: "#7C3AED",
    paddingTop: 60,
    paddingBottom: 30,
    paddingHorizontal: 24,
    alignItems: "center",
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  btnBack: {
    position: "absolute",
    top: 54,
    left: 20,
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 6,
  },
  headerAvatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.35)",
  },
  headerTitulo: { fontSize: 22, fontWeight: "800", color: "#fff" },
  headerSub: {
    fontSize: 13,
    color: "rgba(255,255,255,0.8)",
    marginTop: 4,
    textAlign: "center",
  },

  // Buscador
  buscadorCard: {
    backgroundColor: "#fff",
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 16,
    padding: 18,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  buscadorTitulo: {
    fontSize: 16,
    fontWeight: "700",
    color: "#1A202C",
    marginBottom: 2,
  },
  buscadorSub: { fontSize: 13, color: "#718096", marginBottom: 14 },
  buscadorFila: { flexDirection: "row", gap: 10 },
  buscadorInput: {
    flex: 1,
    backgroundColor: "#F7FAFC",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: "#2D3748",
  },
  btnBuscar: {
    backgroundColor: "#7C3AED",
    borderRadius: 10,
    width: 48,
    alignItems: "center",
    justifyContent: "center",
  },

  // Paciente encontrado
  pacienteHeader: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 16,
    marginTop: 14,
    marginBottom: 4,
    gap: 14,
    borderWidth: 1,
    borderColor: "#E9D8FD",
    shadowColor: "#7C3AED",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  pacienteAvatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: "#EDE9FE",
    alignItems: "center",
    justifyContent: "center",
  },
  pacienteEmail: { fontSize: 15, fontWeight: "700", color: "#1A202C" },
  pacienteTag: { fontSize: 13, color: "#718096", marginTop: 3 },

  // Secciones
  seccion: {
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 16,
    marginTop: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  seccionToggle: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  seccionHeader: { flexDirection: "row", alignItems: "center" },
  seccionIcono: {
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  seccionTitulo: { fontSize: 15, fontWeight: "700", color: "#1A202C" },

  // Datos del perfil
  datosFila: {
    flexDirection: "row",
    backgroundColor: "#F7FAFC",
    borderRadius: 10,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    marginTop: 14,
    marginBottom: 10,
    justifyContent: "space-around",
  },
  datoItem: { alignItems: "center", flex: 1 },
  datoNum: { fontSize: 18, fontWeight: "800", color: "#2B6CB0" },
  datoLbl: { fontSize: 11, color: "#718096", marginTop: 2 },
  imcRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    borderWidth: 1.5,
    borderRadius: 10,
    paddingVertical: 8,
    marginBottom: 12,
  },
  imcValor: { fontSize: 16, fontWeight: "800" },
  imcEtiqueta: { fontSize: 13, fontWeight: "500" },
  subLbl: {
    fontSize: 12,
    fontWeight: "700",
    color: "#718096",
    marginBottom: 6,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  condRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#F0F4F8",
  },
  condLabel: { fontSize: 14, color: "#4A5568" },
  condBadge: { paddingHorizontal: 12, paddingVertical: 3, borderRadius: 20 },
  condVal: { fontSize: 13, fontWeight: "700" },
  textoLibre: {
    fontSize: 14,
    color: "#2D3748",
    backgroundColor: "#F7FAFC",
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    lineHeight: 20,
  },

  // Medicamentos
  medCard: {
    backgroundColor: "#F7FAFC",
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  medHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 10,
    flexWrap: "wrap",
  },
  medNombre: { fontSize: 15, fontWeight: "700", color: "#1A202C", flex: 1 },
  medDosis: { fontSize: 13, color: "#718096" },
  diasBadge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 20 },
  diasTxt: { fontSize: 12, fontWeight: "700" },
  progresoWrap: { marginBottom: 10 },
  progresoLabelFila: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 5,
  },
  progresoLabel: { fontSize: 12, color: "#718096" },
  progresoPct: { fontSize: 12, fontWeight: "700", color: "#2D3748" },
  barra: {
    height: 8,
    backgroundColor: "#E2E8F0",
    borderRadius: 10,
    overflow: "hidden",
  },
  barraFill: { height: "100%", borderRadius: 10 },
  medStats: { flexDirection: "row", justifyContent: "space-around" },
  medStatTxt: { fontSize: 13, color: "#718096" },

  // Instrucciones
  instruccionesBox: {
    backgroundColor: "#F0FFF4",
    borderRadius: 10,
    padding: 12,
    marginTop: 8,
    borderWidth: 1,
    borderColor: "#C6F6D5",
  },
  instruccionesTxt: { fontSize: 14, color: "#276749", lineHeight: 22 },

  // Sin tratamiento
  sinTratamiento: {
    alignItems: "center",
    paddingVertical: 30,
    gap: 10,
  },
  sinTratamientoTxt: { fontSize: 15, color: "#A0AEC0" },

  // Nota
  notaInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#EDE9FE",
    borderRadius: 10,
    padding: 12,
    marginTop: 14,
  },
  notaTxt: { fontSize: 13, color: "#6B21A8", flex: 1 },

  // Cerrar sesión
  btnSalir: {
    marginHorizontal: 16,
    marginTop: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: "#E53E3E",
    borderRadius: 12,
    alignItems: "center",
  },
  btnSalirTxt: { color: "#E53E3E", fontWeight: "700", fontSize: 16 },

  // Nutrición familiar
  nutriTiempoCard: {
    backgroundColor: "#F7FAFC",
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1.5,
    borderColor: "#E2E8F0",
  },
  nutriTiempoHoy: {
    backgroundColor: "#EBF8FF",
    borderColor: "#3182CE",
  },
  nutriTiempoHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  nutriTiempoNombre: { fontSize: 17, fontWeight: "800", color: "#1A202C" },
  nutriBadgeHoy: {
    backgroundColor: "#3182CE",
    paddingHorizontal: 12,
    paddingVertical: 3,
    borderRadius: 20,
  },
  nutriBadgeHoyTxt: { fontSize: 13, fontWeight: "800", color: "#fff" },
  nutriDias: {
    fontSize: 13,
    color: "#718096",
    fontWeight: "600",
    marginBottom: 6,
  },
  nutriAlimentos: { fontSize: 16, color: "#2D3748", lineHeight: 24 },
  nutriListaRojo: {
    backgroundColor: "#FFF5F5",
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: "#FECACA",
  },
  nutriListaTituloRojo: {
    fontSize: 15,
    fontWeight: "800",
    color: "#B91C1C",
    marginBottom: 6,
  },
  nutriListaTxtRojo: { fontSize: 15, color: "#7F1D1D", lineHeight: 22 },
  nutriListaVerde: {
    backgroundColor: "#F0FDF4",
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: "#BBF7D0",
  },
  nutriListaTituloVerde: {
    fontSize: 15,
    fontWeight: "800",
    color: "#15803D",
    marginBottom: 6,
  },
  nutriListaTxtVerde: { fontSize: 15, color: "#14532D", lineHeight: 22 },
  nutriAgua: {
    backgroundColor: "#EFF6FF",
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: "#BFDBFE",
  },
  nutriAguaTxt: { fontSize: 16, color: "#1E40AF" },
  nutriNotas: {
    backgroundColor: "#FFFBEB",
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: "#FDE68A",
  },
  nutriNotasTitulo: {
    fontSize: 15,
    fontWeight: "800",
    color: "#92400E",
    marginBottom: 4,
  },
  nutriNotasTxt: { fontSize: 15, color: "#78350F", lineHeight: 22 },

  // Rutina fisioterapia
  rutinaDiaBox: {
    backgroundColor: "#F0FFF4",
    borderRadius: 12,
    padding: 14,
    marginTop: 10,
    borderWidth: 1,
    borderColor: "#C6F6D5",
  },
  rutinaDiaTitulo: {
    fontSize: 14,
    fontWeight: "800",
    color: "#276749",
    marginBottom: 10,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  ejercicioRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    marginBottom: 10,
  },
  ejercicioNum: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: "#38A169",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 1,
  },
  ejercicioNumTxt: { color: "#fff", fontSize: 12, fontWeight: "800" },
  ejercicioNombre: { fontSize: 14, fontWeight: "700", color: "#1A202C" },
  ejercicioDetalle: {
    fontSize: 12,
    color: "#38A169",
    fontWeight: "600",
    marginTop: 2,
  },
  ejercicioDesc: {
    fontSize: 12,
    color: "#718096",
    marginTop: 2,
    lineHeight: 18,
  },
});
