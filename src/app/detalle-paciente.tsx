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
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { auth, db } from "../../firebaseConfig";
import BuilderFisio, {
    RUTINA_VACIA,
    RutinaFisio,
} from "./detalle-paciente-fisio";
import BuilderNutri, {
    PLAN_NUTRI_VACIO,
    PlanNutri,
} from "./detalle-paciente-nutri";

// ─── NOTIFICACIONES ────────────────────────────────────────────────────────
// EXPO GO: estas líneas están comentadas porque Expo Go no soporta
//          notificaciones locales programadas.
// APK REAL: descomenta todo este bloque para activar las notificaciones.
//
// import {
//   cancelarRecordatorios,
//   notificarPlanNuevo,
//   programarRecordatoriosMedicamento,
//   programarRecordatoriosDieta,
//   programarRecordatoriosRutina,
// } from "../../notificaciones";
// ───────────────────────────────────────────────────────────────────────────

// ──────────────────────────────────────────
// Tipos
// ──────────────────────────────────────────
interface Medicamento {
  nombre: string;
  dosis: string; // Ej: "500mg"
  frecuenciaHoras: string; // Ej: "8"
  cantidadTotal: string; // Número de pastillas / comprimidos
  duracionTipo: "dias" | "semanas" | "meses"; // tipo de duración
  duracionValor: string; // Ej: "1", "2", "30"
}

const MEDICAMENTO_VACIO: Medicamento = {
  nombre: "",
  dosis: "",
  frecuenciaHoras: "",
  cantidadTotal: "",
  duracionTipo: "dias",
  duracionValor: "",
};

const mapeoRolaTipo: { [key: string]: string } = {
  Nutriólogo: "Nutricion",
  Nutriologo: "Nutricion",
  Doctor: "Médica",
  Médico: "Médica",
  Medico: "Médica",
  Terapeuta: "Terapia Fisio",
  Fisioterapeuta: "Terapia Fisio",
  Fisio: "Terapia Fisio",
};

// ──────────────────────────────────────────
// Componente para un medicamento individual
// ──────────────────────────────────────────
function TarjetaMedicamento({
  med,
  index,
  onChange,
  onEliminar,
}: {
  med: Medicamento;
  index: number;
  onChange: (index: number, campo: keyof Medicamento, valor: string) => void;
  onEliminar: (index: number) => void;
}) {
  return (
    <View style={styles.tarjetaMed}>
      <View style={styles.encabezadoMed}>
        <Text style={styles.tituloMed}>Medicamento {index + 1}</Text>
        {index > 0 && (
          <TouchableOpacity
            onPress={() => onEliminar(index)}
            style={styles.btnEliminar}
          >
            <Text style={styles.textoEliminar}>✕ Quitar</Text>
          </TouchableOpacity>
        )}
      </View>

      <Text style={styles.lbl}>Nombre del medicamento:</Text>
      <TextInput
        style={styles.input}
        placeholder="Ej. Metformina"
        value={med.nombre}
        onChangeText={(v) => onChange(index, "nombre", v)}
      />

      <Text style={styles.lbl}>Dosis:</Text>
      <TextInput
        style={styles.input}
        placeholder="Ej. 500mg"
        value={med.dosis}
        onChangeText={(v) => onChange(index, "dosis", v)}
      />

      <Text style={styles.lbl}>Frecuencia (cada cuántas horas):</Text>
      <TextInput
        style={styles.input}
        placeholder="Ej. 8"
        keyboardType="numeric"
        value={med.frecuenciaHoras}
        onChangeText={(v) => onChange(index, "frecuenciaHoras", v)}
      />

      <Text style={styles.lbl}>Cantidad total de pastillas:</Text>
      <TextInput
        style={styles.input}
        placeholder="Ej. 30"
        keyboardType="numeric"
        value={med.cantidadTotal}
        onChangeText={(v) => onChange(index, "cantidadTotal", v)}
      />

      <Text style={styles.lbl}>Duración del tratamiento:</Text>
      <View style={styles.filaHorizontal}>
        <TextInput
          style={[styles.input, { flex: 1, marginRight: 10 }]}
          placeholder="Ej. 1"
          keyboardType="numeric"
          value={med.duracionValor}
          onChangeText={(v) => onChange(index, "duracionValor", v)}
        />
        <View style={styles.selectorDuracion}>
          {(["dias", "semanas", "meses"] as const).map((tipo) => (
            <TouchableOpacity
              key={tipo}
              style={[
                styles.btnTipo,
                med.duracionTipo === tipo && styles.btnTipoActivo,
              ]}
              onPress={() => onChange(index, "duracionTipo", tipo)}
            >
              <Text
                style={[
                  styles.txtTipo,
                  med.duracionTipo === tipo && styles.txtTipoActivo,
                ]}
              >
                {tipo.charAt(0).toUpperCase() + tipo.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </View>
  );
}

// ──────────────────────────────────────────
// Pantalla principal
// ──────────────────────────────────────────
export default function DetallePacienteScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const [rutinaFisio, setRutinaFisio] = useState<RutinaFisio>(RUTINA_VACIA);
  const [planNutri, setPlanNutri] = useState<PlanNutri>(PLAN_NUTRI_VACIO);
  const [cargando, setCargando] = useState(true);
  const [pacienteData, setPacienteData] = useState<any>(null);
  const [tipoEspecialidad, setTipoEspecialidad] = useState("");

  // Para doctor: lista de medicamentos
  const [medicamentos, setMedicamentos] = useState<Medicamento[]>([
    { ...MEDICAMENTO_VACIO },
  ]);

  // Para nutriólogo / fisio
  const [indicacionesGenerales, setIndicacionesGenerales] = useState("");
  // Filtros de clasificación nutricional
  const [bajoEnSodio, setBajoEnSodio] = useState(false);
  const [sinAzucarAniadida, setSinAzucarAniadida] = useState(false);
  // Rutina de fisio del paciente — para mostrar al nutriólogo (sincronización)
  const [rutinaFisioDelPaciente, setRutinaFisioDelPaciente] = useState<RutinaFisio | null>(null);

  // EXPO GO: comentado — descomentar para APK real
  // const [idsNotificaciones, setIdsNotificaciones] = useState<string[]>([]);

  useEffect(() => {
    const cargarTodo = async () => {
      try {
        const user = auth.currentUser;
        if (!user) return;

        const pacienteIdLimpio = Array.isArray(id) ? id[0] : id;

        // Saber qué especialista soy
        const docEsp = await getDoc(doc(db, "usuarios", user.uid));
        let tipo = "";
        if (docEsp.exists()) {
          tipo = mapeoRolaTipo[docEsp.data().rol] || "General";
          setTipoEspecialidad(tipo);
        }

        // Datos del paciente
        const docPac = await getDoc(
          doc(db, "usuarios", pacienteIdLimpio as string),
        );
        if (docPac.exists()) {
          setPacienteData(docPac.data());
        }

        // Plan guardado
        const idUnico = `${pacienteIdLimpio}_${tipo}`;
        // Cargar también la rutina de fisio para sincronización con nutrición
        const idFisio = `${pacienteIdLimpio}_Terapia Fisio`;
        const docFisio = await getDoc(doc(db, "asignaciones", idFisio));
        if (docFisio.exists()) {
          try {
            const jsonFisio = JSON.parse(docFisio.data().detalles);
            if (jsonFisio.rutina) setRutinaFisioDelPaciente(jsonFisio.rutina);
          } catch (_) {}
        }

        const docPlan = await getDoc(doc(db, "asignaciones", idUnico));
        if (docPlan.exists()) {
          const dataPlan = docPlan.data();
          try {
            const json = JSON.parse(dataPlan.detalles);
            if (tipo === "Terapia Fisio" && json.rutina) {
              setRutinaFisio(json.rutina);
            }
            if (tipo === "Nutricion") {
              if (json.planNutri) setPlanNutri(json.planNutri);
              if (json.bajoEnSodio !== undefined)
                setBajoEnSodio(json.bajoEnSodio);
              if (json.sinAzucarAniadida !== undefined)
                setSinAzucarAniadida(json.sinAzucarAniadida);
            }
            if (tipo === "Médica") {
              if (json.medicamentos && Array.isArray(json.medicamentos)) {
                setMedicamentos(json.medicamentos);
              } else if (json.medicamento) {
                setMedicamentos([
                  {
                    nombre: json.medicamento,
                    dosis: "",
                    frecuenciaHoras: json.frecuenciaHoras || "",
                    cantidadTotal: "",
                    duracionTipo: "dias",
                    duracionValor: "",
                  },
                ]);
              }
            }
          } catch (e) {}
        }
      } catch (e) {
        console.error("Error en Firebase:", e);
      } finally {
        setCargando(false);
      }
    };
    cargarTodo();
  }, [id]);

  // ── Handlers para la lista de medicamentos ──
  const actualizarMedicamento = (
    index: number,
    campo: keyof Medicamento,
    valor: string,
  ) => {
    setMedicamentos((prev) => {
      const copia = [...prev];
      copia[index] = { ...copia[index], [campo]: valor };
      return copia;
    });
  };

  const agregarMedicamento = () => {
    setMedicamentos((prev) => [...prev, { ...MEDICAMENTO_VACIO }]);
  };

  const eliminarMedicamento = (index: number) => {
    setMedicamentos((prev) => prev.filter((_, i) => i !== index));
  };

  // ── Guardar ──
  const guardarPlan = async () => {
    const pacienteIdLimpio = Array.isArray(id) ? id[0] : id;

    if (tipoEspecialidad === "Médica") {
      // Validar que al menos un medicamento tenga nombre
      const alguno = medicamentos.some((m) => m.nombre.trim() !== "");
      if (!alguno) {
        Alert.alert(
          "Aviso",
          "Agrega al menos un medicamento antes de guardar.",
        );
        return;
      }
    }

    setCargando(true);
    try {
      let detallesJson: any = {};

      if (tipoEspecialidad === "Médica") {
        // Calcular fechaFin para cada medicamento y agregar pastillasRestantes
        const medsConFecha = medicamentos
          .filter((m) => m.nombre.trim() !== "")
          .map((m) => {
            const hoy = new Date();
            let dias = 0;
            const valor = parseInt(m.duracionValor) || 0;
            if (m.duracionTipo === "dias") dias = valor;
            else if (m.duracionTipo === "semanas") dias = valor * 7;
            else if (m.duracionTipo === "meses") dias = valor * 30;
            const fechaFin = new Date(hoy);
            fechaFin.setDate(hoy.getDate() + dias);
            return {
              ...m,
              pastillasRestantes: parseInt(m.cantidadTotal) || 0,
              fechaFin: fechaFin.toISOString(),
            };
          });
        detallesJson.medicamentos = medsConFecha;
      } else {
        if (tipoEspecialidad === "Nutricion") {
          detallesJson.bajoEnSodio = bajoEnSodio;
          detallesJson.sinAzucarAniadida = sinAzucarAniadida;
          detallesJson.planNutri = planNutri;
          // Guardar referencia a la rutina de fisio para mostrarla sincronizada
          if (rutinaFisioDelPaciente) {
            detallesJson.rutinaFisioSincronizada = rutinaFisioDelPaciente;
          }
        } else if (tipoEspecialidad === "Terapia Fisio") {
          detallesJson.rutina = rutinaFisio;
        }
      }

      const idUnico = `${pacienteIdLimpio}_${tipoEspecialidad}`;
      await setDoc(doc(db, "asignaciones", idUnico), {
        pacienteId: pacienteIdLimpio,
        tipo: tipoEspecialidad,
        detalles: JSON.stringify(detallesJson),
        estado: "Aprobado",
        fecha: new Date().toLocaleDateString(),
      });

      Alert.alert(
        "¡Actualizado!",
        "La receta ha sido guardada. El paciente ya puede verla.",
      );

      // ─── NOTIFICACIONES ─────────────────────────────────────────────────
      // EXPO GO: bloque comentado. Para APK real descomenta todo esto:
      //
      // if (idsNotificaciones.length > 0) {
      //   await cancelarRecordatorios(idsNotificaciones);
      // }
      // await notificarPlanNuevo(tipoEspecialidad as "Médica" | "Nutricion" | "Terapia Fisio");
      // let nuevosIds: string[] = [];
      // if (tipoEspecialidad === "Médica") {
      //   nuevosIds = await programarRecordatoriosMedicamento(
      //     medicamentos.filter((m) => m.nombre.trim() !== "")
      //   );
      // } else if (tipoEspecialidad === "Terapia Fisio") {
      //   nuevosIds = await programarRecordatoriosRutina(rutinaFisio);
      // } else if (tipoEspecialidad === "Nutricion") {
      //   nuevosIds = await programarRecordatoriosDieta();
      // }
      // setIdsNotificaciones(nuevosIds);
      // ────────────────────────────────────────────────────────────────────

      router.back();
    } catch (e) {
      Alert.alert("Error", "No se pudo guardar.");
    } finally {
      setCargando(false);
    }
  };

  if (cargando)
    return (
      <ActivityIndicator
        style={{ flex: 1, marginTop: 50 }}
        size="large"
        color="#208AEF"
      />
    );

  const tieneExpediente = pacienteData && pacienteData.diabetes !== undefined;

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.titulo}>Expediente del Paciente</Text>

      {tieneExpediente ? (
        <>
          {/* ── Datos básicos ── */}
          <View style={styles.expSeccion}>
            <View style={styles.expSeccionHeader}>
              <View style={styles.expIcono}>
                <Ionicons name="body-outline" size={16} color="#fff" />
              </View>
              <Text style={styles.expSeccionTitulo}>Datos Personales</Text>
            </View>
            <View style={styles.expFila}>
              <View style={styles.expDato}>
                <Text style={styles.expDatoNum}>
                  {pacienteData.edad ?? "—"}
                </Text>
                <Text style={styles.expDatoLbl}>años</Text>
              </View>
              <View style={styles.expSep} />
              <View style={styles.expDato}>
                <Text style={styles.expDatoNum}>
                  {pacienteData.peso ?? "—"}
                </Text>
                <Text style={styles.expDatoLbl}>kg</Text>
              </View>
              <View style={styles.expSep} />
              <View style={styles.expDato}>
                <Text style={styles.expDatoNum}>
                  {pacienteData.altura ?? "—"}
                </Text>
                <Text style={styles.expDatoLbl}>cm</Text>
              </View>
              <View style={styles.expSep} />
              <View style={styles.expDato}>
                <Text style={[styles.expDatoNum, { color: "#E53E3E" }]}>
                  {pacienteData.tipoSangre || "—"}
                </Text>
                <Text style={styles.expDatoLbl}>sangre</Text>
              </View>
            </View>
            {/* IMC calculado */}
            {pacienteData.peso &&
              pacienteData.altura &&
              (() => {
                const p = parseFloat(pacienteData.peso);
                const a = parseFloat(pacienteData.altura) / 100;
                if (!p || !a) return null;
                const imc = (p / (a * a)).toFixed(1);
                const val = parseFloat(imc);
                const color =
                  val < 18.5
                    ? "#3182CE"
                    : val < 25
                      ? "#38A169"
                      : val < 30
                        ? "#D69E2E"
                        : "#E53E3E";
                const etiqueta =
                  val < 18.5
                    ? "Bajo peso"
                    : val < 25
                      ? "Normal"
                      : val < 30
                        ? "Sobrepeso"
                        : "Obesidad";
                return (
                  <View style={[styles.expImcBadge, { borderColor: color }]}>
                    <Text style={[styles.expImcValor, { color }]}>
                      IMC {imc}
                    </Text>
                    <Text style={[styles.expImcEtiqueta, { color }]}>
                      {etiqueta}
                    </Text>
                  </View>
                );
              })()}
          </View>

          {/* ── Condiciones ── */}
          <View style={styles.expSeccion}>
            <View style={styles.expSeccionHeader}>
              <View style={[styles.expIcono, { backgroundColor: "#E53E3E" }]}>
                <Ionicons name="fitness-outline" size={16} color="#fff" />
              </View>
              <Text style={styles.expSeccionTitulo}>Condiciones Médicas</Text>
            </View>
            {[
              { label: "Diabetes", val: pacienteData.diabetes },
              { label: "Hipertensión", val: pacienteData.hipertension },
              { label: "Problemas cardíacos", val: pacienteData.cardiaco },
              { label: "Dolor articular", val: pacienteData.dolorArticular },
              { label: "Asma", val: pacienteData.asma },
              { label: "Tiroides", val: pacienteData.tiroides },
            ].map(({ label, val }) => (
              <View key={label} style={styles.expCondRow}>
                <Text style={styles.expCondLabel}>{label}</Text>
                <View
                  style={[
                    styles.expCondBadge,
                    { backgroundColor: val === "Sí" ? "#FED7D7" : "#C6F6D5" },
                  ]}
                >
                  <Text
                    style={[
                      styles.expCondVal,
                      { color: val === "Sí" ? "#C53030" : "#276749" },
                    ]}
                  >
                    {val ?? "—"}
                  </Text>
                </View>
              </View>
            ))}
          </View>

          {/* ── Hábitos ── */}
          <View style={styles.expSeccion}>
            <View style={styles.expSeccionHeader}>
              <View style={[styles.expIcono, { backgroundColor: "#38A169" }]}>
                <Ionicons name="leaf-outline" size={16} color="#fff" />
              </View>
              <Text style={styles.expSeccionTitulo}>Hábitos de Vida</Text>
            </View>
            {[
              { label: "Fuma", val: pacienteData.fuma },
              { label: "Consume alcohol", val: pacienteData.alcohol },
            ].map(({ label, val }) => (
              <View key={label} style={styles.expCondRow}>
                <Text style={styles.expCondLabel}>{label}</Text>
                <View
                  style={[
                    styles.expCondBadge,
                    { backgroundColor: val === "Sí" ? "#FED7D7" : "#C6F6D5" },
                  ]}
                >
                  <Text
                    style={[
                      styles.expCondVal,
                      { color: val === "Sí" ? "#C53030" : "#276749" },
                    ]}
                  >
                    {val ?? "—"}
                  </Text>
                </View>
              </View>
            ))}
            {pacienteData.ejercicio && (
              <View style={styles.expCondRow}>
                <Text style={styles.expCondLabel}>Ejercicio</Text>
                <View
                  style={[styles.expCondBadge, { backgroundColor: "#BEE3F8" }]}
                >
                  <Text style={[styles.expCondVal, { color: "#2B6CB0" }]}>
                    {pacienteData.ejercicio}
                  </Text>
                </View>
              </View>
            )}
          </View>

          {/* ── Alergias y medicamentos ── */}
          {(pacienteData.alergias || pacienteData.medicamentosActuales) && (
            <View style={styles.expSeccion}>
              <View style={styles.expSeccionHeader}>
                <View style={[styles.expIcono, { backgroundColor: "#D69E2E" }]}>
                  <Ionicons
                    name="alert-circle-outline"
                    size={16}
                    color="#fff"
                  />
                </View>
                <Text style={styles.expSeccionTitulo}>
                  Alergias y Medicamentos
                </Text>
              </View>
              {pacienteData.alergias ? (
                <>
                  <Text style={styles.expSubLbl}>Alergias conocidas</Text>
                  <Text style={styles.expTextoLibre}>
                    {pacienteData.alergias}
                  </Text>
                </>
              ) : null}
              {pacienteData.medicamentosActuales ? (
                <>
                  <Text style={[styles.expSubLbl, { marginTop: 10 }]}>
                    Medicamentos actuales
                  </Text>
                  <Text style={styles.expTextoLibre}>
                    {pacienteData.medicamentosActuales}
                  </Text>
                </>
              ) : null}
            </View>
          )}

          {/* ── Antecedentes familiares ── */}
          {pacienteData.antecedentesFamiliares ? (
            <View style={styles.expSeccion}>
              <View style={styles.expSeccionHeader}>
                <View style={[styles.expIcono, { backgroundColor: "#805AD5" }]}>
                  <Ionicons name="people-outline" size={16} color="#fff" />
                </View>
                <Text style={styles.expSeccionTitulo}>
                  Antecedentes Familiares
                </Text>
              </View>
              <Text style={styles.expTextoLibre}>
                {pacienteData.antecedentesFamiliares}
              </Text>
            </View>
          ) : null}
        </>
      ) : (
        <View style={styles.cajaAlerta}>
          <Text style={styles.textoAlerta}>
            Este paciente aún no ha llenado su expediente médico.
          </Text>
        </View>
      )}

      <Text style={styles.titulo}>Editar Plan de {tipoEspecialidad}</Text>

      {/* ── SECCIÓN MÉDICA: múltiples medicamentos ── */}
      {tipoEspecialidad === "Médica" && (
        <>
          {medicamentos.map((med, idx) => (
            <TarjetaMedicamento
              key={idx}
              med={med}
              index={idx}
              onChange={actualizarMedicamento}
              onEliminar={eliminarMedicamento}
            />
          ))}

          <TouchableOpacity
            style={styles.btnAgregar}
            onPress={agregarMedicamento}
          >
            <Text style={styles.textoAgregar}>+ Agregar otro medicamento</Text>
          </TouchableOpacity>
        </>
      )}

      {tipoEspecialidad === "Nutricion" && (
        <View style={styles.cajaFormulario}>
          {/* ── Clasificación nutricional ── */}
          <Text style={[styles.lbl, { marginTop: 4 }]}>
            Clasificación del plan:
          </Text>
          <TouchableOpacity
            style={styles.filtroBtnRow}
            onPress={() => setBajoEnSodio(!bajoEnSodio)}
            activeOpacity={0.7}
          >
            <View
              style={[styles.checkbox, bajoEnSodio && styles.checkboxActivo]}
            >
              {bajoEnSodio && <Text style={styles.checkmark}>✓</Text>}
            </View>
            <View style={{ marginLeft: 10 }}>
              <Text style={styles.filtroTitulo}>🧂 Bajo en Sodio</Text>
              <Text style={styles.filtroDesc}>
                Apto para pacientes con hipertensión
              </Text>
            </View>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.filtroBtnRow}
            onPress={() => setSinAzucarAniadida(!sinAzucarAniadida)}
            activeOpacity={0.7}
          >
            <View
              style={[
                styles.checkbox,
                sinAzucarAniadida && styles.checkboxActivo,
              ]}
            >
              {sinAzucarAniadida && <Text style={styles.checkmark}>✓</Text>}
            </View>
            <View style={{ marginLeft: 10 }}>
              <Text style={styles.filtroTitulo}>🍬 Sin Azúcares Añadidos</Text>
              <Text style={styles.filtroDesc}>
                Apto para pacientes con diabetes
              </Text>
            </View>
          </TouchableOpacity>
        </View>
      )}

      {tipoEspecialidad === "Nutricion" && (
        <BuilderNutri plan={planNutri} onChange={setPlanNutri} />
      )}

      {tipoEspecialidad === "Terapia Fisio" && (
        <BuilderFisio rutina={rutinaFisio} onChange={setRutinaFisio} />
      )}

      {/* ── Sincronización con ejercicios (solo visible para Nutrición) ── */}
      {tipoEspecialidad === "Nutricion" && rutinaFisioDelPaciente && (
        <View style={styles.sincroBox}>
          <View style={styles.sincroHeader}>
            <Text style={styles.sincroEmoji}>🔗</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.sincroTitulo}>Ejercicios del paciente</Text>
              <Text style={styles.sincroSub}>
                Considera esta rutina al planear la dieta
              </Text>
            </View>
          </View>
          {Object.entries(rutinaFisioDelPaciente).map(([dia, ejercicios]: [string, any]) => {
            if (!ejercicios || ejercicios.length === 0) return null;
            return (
              <View key={dia} style={styles.sincroDia}>
                <Text style={styles.sincroDiaTxt}>📅 {dia}</Text>
                {ejercicios.map((ej: any, i: number) => (
                  <Text key={i} style={styles.sincroEjercicio}>
                    • {ej.nombre}{ej.series ? `  (${ej.series} series)` : ""}
                  </Text>
                ))}
              </View>
            );
          })}
        </View>
      )}

      {tipoEspecialidad === "Nutricion" && !rutinaFisioDelPaciente && (
        <View style={styles.sincroBoxVacio}>
          <Text style={styles.sincroVacioTxt}>
            🔗 Este paciente aún no tiene rutina de fisioterapia asignada
          </Text>
        </View>
      )}

      <TouchableOpacity style={styles.btnEnviar} onPress={guardarPlan}>
        <Text style={{ color: "#fff", fontWeight: "bold", fontSize: 16 }}>
          GUARDAR Y ACTUALIZAR PLAN
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: "#ffffff" },

  // Sincronización con fisio
  sincroBox: {
    backgroundColor: "#F0FFF4",
    borderRadius: 16,
    padding: 18,
    marginBottom: 16,
    borderWidth: 2,
    borderColor: "#86EFAC",
    borderLeftWidth: 6,
    borderLeftColor: "#15803D",
  },
  sincroHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 14,
    gap: 10,
  },
  sincroEmoji: { fontSize: 28 },
  sincroTitulo: { fontSize: 17, fontWeight: "800", color: "#15803D" },
  sincroSub: { fontSize: 13, color: "#4A5568", marginTop: 2 },
  sincroDia: {
    backgroundColor: "#DCFCE7",
    borderRadius: 10,
    padding: 10,
    marginBottom: 8,
  },
  sincroDiaTxt: { fontSize: 15, fontWeight: "700", color: "#166534", marginBottom: 4 },
  sincroEjercicio: { fontSize: 14, color: "#1A1A2E", lineHeight: 22, marginLeft: 4 },
  sincroBoxVacio: {
    backgroundColor: "#F9FAFB",
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderStyle: "dashed" as any,
  },
  sincroVacioTxt: { fontSize: 14, color: "#9CA3AF", textAlign: "center" },
  filtroBtnRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 4,
    borderBottomWidth: 1,
    borderBottomColor: "#e9ecef",
  },
  checkbox: {
    width: 26,
    height: 26,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: "#208AEF",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fff",
  },
  checkboxActivo: {
    backgroundColor: "#208AEF",
  },
  checkmark: { color: "#fff", fontWeight: "bold", fontSize: 16 },
  filtroTitulo: { fontSize: 15, fontWeight: "700", color: "#333" },
  filtroDesc: { fontSize: 12, color: "#888", marginTop: 1 },
  titulo: {
    fontSize: 22,
    fontWeight: "bold",
    marginBottom: 15,
    color: "#333",
    marginTop: 10,
  },
  cajaInfo: {
    backgroundColor: "#e8f4f8",
    padding: 15,
    borderRadius: 10,
    marginBottom: 25,
    borderWidth: 1,
    borderColor: "#b8daff",
  },
  infoTexto: { fontSize: 15, color: "#333", marginBottom: 5 },

  // ── Expediente expandido ──
  expSeccion: {
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  expSeccionHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 14,
  },
  expIcono: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: "#2B6CB0",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  expSeccionTitulo: { fontSize: 15, fontWeight: "700", color: "#1A202C" },
  expFila: {
    flexDirection: "row",
    justifyContent: "space-around",
    backgroundColor: "#F7FAFC",
    borderRadius: 10,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    marginBottom: 10,
  },
  expDato: { alignItems: "center", flex: 1 },
  expDatoNum: { fontSize: 18, fontWeight: "800", color: "#2B6CB0" },
  expDatoLbl: { fontSize: 11, color: "#718096", marginTop: 2 },
  expSep: { width: 1, height: 32, backgroundColor: "#E2E8F0" },
  expImcBadge: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderWidth: 1.5,
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 14,
    marginTop: 4,
  },
  expImcValor: { fontSize: 16, fontWeight: "800" },
  expImcEtiqueta: { fontSize: 13, fontWeight: "500" },
  expCondRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#F0F4F8",
  },
  expCondLabel: { fontSize: 14, color: "#4A5568" },
  expCondBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
  },
  expCondVal: { fontSize: 13, fontWeight: "700" },
  expSubLbl: {
    fontSize: 12,
    fontWeight: "600",
    color: "#718096",
    marginBottom: 4,
  },
  expTextoLibre: {
    fontSize: 14,
    color: "#2D3748",
    backgroundColor: "#F7FAFC",
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    lineHeight: 20,
  },
  cajaAlerta: {
    backgroundColor: "#fff3cd",
    padding: 15,
    borderRadius: 10,
    marginBottom: 25,
    borderWidth: 1,
    borderColor: "#ffeeba",
  },
  textoAlerta: {
    fontSize: 15,
    color: "#856404",
    fontWeight: "bold",
    textAlign: "center",
  },
  tarjetaMed: {
    backgroundColor: "#f9f9f9",
    padding: 15,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#e0e0e0",
    marginBottom: 16,
  },
  encabezadoMed: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  tituloMed: { fontSize: 16, fontWeight: "bold", color: "#208AEF" },
  btnEliminar: {
    backgroundColor: "#fdecea",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#f5c6c6",
  },
  textoEliminar: { fontSize: 13, color: "#c62828", fontWeight: "600" },
  lbl: { fontSize: 14, fontWeight: "bold", color: "#444", marginBottom: 6 },
  input: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 8,
    padding: 12,
    fontSize: 15,
    marginBottom: 14,
  },
  filaHorizontal: { flexDirection: "row", alignItems: "flex-start" },
  selectorDuracion: { flexDirection: "row", marginBottom: 14 },
  btnTipo: {
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: "#ccc",
    backgroundColor: "#fff",
    marginLeft: 4,
    borderRadius: 8,
  },
  btnTipoActivo: { backgroundColor: "#208AEF", borderColor: "#208AEF" },
  txtTipo: { fontSize: 13, color: "#555" },
  txtTipoActivo: { color: "#fff", fontWeight: "bold" },
  btnAgregar: {
    borderWidth: 1.5,
    borderColor: "#208AEF",
    borderStyle: "dashed",
    borderRadius: 10,
    padding: 15,
    alignItems: "center",
    marginBottom: 20,
  },
  textoAgregar: { color: "#208AEF", fontWeight: "bold", fontSize: 15 },
  cajaFormulario: {
    backgroundColor: "#f9f9f9",
    padding: 15,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#eee",
    marginBottom: 20,
  },
  btnEnviar: {
    backgroundColor: "#28a745",
    padding: 18,
    alignItems: "center",
    borderRadius: 10,
    marginBottom: 40,
  },
});
