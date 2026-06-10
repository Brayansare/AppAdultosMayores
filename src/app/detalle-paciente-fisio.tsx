/**
 * detalle-paciente.tsx — SECCIÓN FISIO
 *
 * Reemplaza SOLO la sección de Terapia Fisio en tu detalle-paciente.tsx existente.
 * Pega el tipo, el catálogo, el componente BuilderFisio y úsalo donde antes
 * estaba el TextInput grande de instrucciones.
 *
 * ──────────────────────────────────────────────────────
 * INSTRUCCIONES DE INTEGRACIÓN
 * ──────────────────────────────────────────────────────
 * 1. Agrega los tipos e interfaces de abajo al inicio del archivo.
 * 2. Reemplaza el bloque:
 *       {(tipoEspecialidad === "Terapia Fisio") && ( ... TextInput grande ... )}
 *    por:
 *       {tipoEspecialidad === "Terapia Fisio" && (
 *         <BuilderFisio rutina={rutinaFisio} onChange={setRutinaFisio} />
 *       )}
 * 3. Agrega el estado:
 *       const [rutinaFisio, setRutinaFisio] = useState<RutinaFisio>(RUTINA_VACIA);
 * 4. En guardarPlan(), para Fisio guarda:
 *       detallesJson.rutina = rutinaFisio;
 * 5. Al cargar, si tipo === "Terapia Fisio":
 *       if (json.rutina) setRutinaFisio(json.rutina);
 */

import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

// ──────────────────────────────────────────
// Tipos
// ──────────────────────────────────────────
export interface Ejercicio {
  nombre: string;
  duracion: string;   // Ej: "10 min"
  series: string;     // Ej: "3"
  categoria: string;  // Ej: "Movilidad"
  descripcion: string;
}

export type DiaSemana =
  | "Lunes"
  | "Martes"
  | "Miércoles"
  | "Jueves"
  | "Viernes"
  | "Sábado"
  | "Domingo";

export type RutinaFisio = Record<DiaSemana, Ejercicio[]>;

const DIAS: DiaSemana[] = [
  "Lunes","Martes","Miércoles","Jueves","Viernes","Sábado","Domingo",
];

const DIAS_CORTO: Record<DiaSemana, string> = {
  Lunes: "Lun", Martes: "Mar", Miércoles: "Mié", Jueves: "Jue",
  Viernes: "Vie", Sábado: "Sáb", Domingo: "Dom",
};

export const RUTINA_VACIA: RutinaFisio = {
  Lunes: [], Martes: [], Miércoles: [], Jueves: [],
  Viernes: [], Sábado: [], Domingo: [],
};

const EJERCICIO_VACIO: Ejercicio = {
  nombre: "", duracion: "", series: "", categoria: "Movilidad", descripcion: "",
};

// Catálogo de ejercicios para adultos mayores
const CATALOGO: Ejercicio[] = [
  {
    nombre: "Respiración profunda",
    duracion: "5 min", series: "1", categoria: "Relajación",
    descripcion: "Inhalar por la nariz 4 segundos, sostener 2, exhalar por la boca 6 segundos. Repetir sentado cómodamente.",
  },
  {
    nombre: "Estiramiento de cuello",
    duracion: "8 min", series: "3", categoria: "Movilidad",
    descripcion: "Inclinar suavemente la cabeza hacia cada lado y sostener 5 segundos. Sin forzar el movimiento.",
  },
  {
    nombre: "Rotación de hombros",
    duracion: "5 min", series: "2", categoria: "Movilidad",
    descripcion: "Rotar los hombros hacia adelante 10 veces y hacia atrás 10 veces. Sentado o de pie.",
  },
  {
    nombre: "Flexión de rodilla sentado",
    duracion: "10 min", series: "3", categoria: "Fuerza",
    descripcion: "Levantar una pierna extendida desde la silla, sostener 3 segundos y bajar. Alternar piernas.",
  },
  {
    nombre: "Marcha en el lugar",
    duracion: "5 min", series: "2", categoria: "Equilibrio",
    descripcion: "Levantar rodillas alternadamente al ritmo cómodo. Apoyarse en una silla si es necesario.",
  },
  {
    nombre: "Apertura de manos",
    duracion: "5 min", series: "3", categoria: "Movilidad",
    descripcion: "Abrir y cerrar los dedos lentamente. Rotar las muñecas en ambas direcciones. Ideal para artritis.",
  },
  {
    nombre: "Elevación de talones",
    duracion: "8 min", series: "3", categoria: "Equilibrio",
    descripcion: "De pie con apoyo en silla, elevar los talones y bajar lentamente. Fortalece pantorrillas y mejora equilibrio.",
  },
  {
    nombre: "Estiramiento de espalda",
    duracion: "10 min", series: "2", categoria: "Flexibilidad",
    descripcion: "Sentado, inclinar el torso suavemente hacia un lado y el otro. Sin rebotes. Mantener 5 segundos cada lado.",
  },
];

const COLORES_CATEGORIA: Record<string, { bg: string; txt: string }> = {
  Movilidad:    { bg: "#E6F1FB", txt: "#0C447C" },
  Fuerza:       { bg: "#FCEBEB", txt: "#A32D2D" },
  Equilibrio:   { bg: "#FAEEDA", txt: "#633806" },
  Flexibilidad: { bg: "#EEEDFE", txt: "#3C3489" },
  Relajación:   { bg: "#EAF3DE", txt: "#27500A" },
};

// ──────────────────────────────────────────
// Subcomponente: tarjeta de ejercicio en lista del día
// ──────────────────────────────────────────
function TarjetaEjercicio({
  ejercicio,
  onEliminar,
}: {
  ejercicio: Ejercicio;
  onEliminar: () => void;
}) {
  const color = COLORES_CATEGORIA[ejercicio.categoria] ?? { bg: "#F1EFE8", txt: "#444441" };
  return (
    <View style={estilos.ejCard}>
      <View style={estilos.ejHeader}>
        <Text style={estilos.ejNombre}>{ejercicio.nombre}</Text>
        <TouchableOpacity onPress={onEliminar} style={estilos.btnQuitar}>
          <Text style={estilos.txtQuitar}>✕</Text>
        </TouchableOpacity>
      </View>
      <View style={estilos.chips}>
        {ejercicio.duracion ? (
          <View style={[estilos.chip, { backgroundColor: "#EAF3DE" }]}>
            <Text style={[estilos.chipTxt, { color: "#27500A" }]}>
              {ejercicio.duracion}
            </Text>
          </View>
        ) : null}
        {ejercicio.series ? (
          <View style={[estilos.chip, { backgroundColor: "#FAEEDA" }]}>
            <Text style={[estilos.chipTxt, { color: "#633806" }]}>
              {ejercicio.series} series
            </Text>
          </View>
        ) : null}
        {ejercicio.categoria ? (
          <View style={[estilos.chip, { backgroundColor: color.bg }]}>
            <Text style={[estilos.chipTxt, { color: color.txt }]}>
              {ejercicio.categoria}
            </Text>
          </View>
        ) : null}
      </View>
      {ejercicio.descripcion ? (
        <Text style={estilos.ejDesc}>{ejercicio.descripcion}</Text>
      ) : null}
    </View>
  );
}

// ──────────────────────────────────────────
// Componente principal: BuilderFisio
// ──────────────────────────────────────────
export default function BuilderFisio({
  rutina,
  onChange,
}: {
  rutina: RutinaFisio;
  onChange: (r: RutinaFisio) => void;
}) {
  const [diaActivo, setDiaActivo] = useState<DiaSemana>("Lunes");
  const [mostrarCatalogo, setMostrarCatalogo] = useState(false);
  const [mostrarFormManual, setMostrarFormManual] = useState(false);
  const [nuevoEj, setNuevoEj] = useState<Ejercicio>({ ...EJERCICIO_VACIO });

  const ejerciciosDelDia = rutina[diaActivo];

  const agregarDesde = (ej: Ejercicio) => {
    const nueva = { ...rutina, [diaActivo]: [...ejerciciosDelDia, { ...ej }] };
    onChange(nueva);
  };

  const eliminarEjercicio = (idx: number) => {
    const lista = ejerciciosDelDia.filter((_, i) => i !== idx);
    onChange({ ...rutina, [diaActivo]: lista });
  };

  const guardarManual = () => {
    if (!nuevoEj.nombre.trim()) {
      Alert.alert("Aviso", "El ejercicio necesita un nombre.");
      return;
    }
    agregarDesde(nuevoEj);
    setNuevoEj({ ...EJERCICIO_VACIO });
    setMostrarFormManual(false);
  };

  const totalEjercicios = DIAS.reduce(
    (acc, d) => acc + rutina[d].length, 0
  );

  return (
    <View>
      {/* Resumen semana */}
      <View style={estilos.resumenSemana}>
        <Ionicons name="calendar-outline" size={18} color="#3B6D11" />
        <Text style={estilos.resumenTxt}>
          {totalEjercicios} ejercicio{totalEjercicios !== 1 ? "s" : ""} programados esta semana
        </Text>
      </View>

      {/* Selector de días */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={estilos.diasScroll}
        contentContainerStyle={{ gap: 8, paddingRight: 8 }}
      >
        {DIAS.map((dia) => {
          const tiene = rutina[dia].length > 0;
          const activo = dia === diaActivo;
          return (
            <TouchableOpacity
              key={dia}
              onPress={() => setDiaActivo(dia)}
              style={[
                estilos.diaPill,
                activo && estilos.diaPillActivo,
                !activo && tiene && estilos.diaPillTiene,
              ]}
            >
              <Text
                style={[
                  estilos.diaTxt,
                  activo && estilos.diaTxtActivo,
                  !activo && tiene && { color: "#3B6D11" },
                ]}
              >
                {DIAS_CORTO[dia]}
              </Text>
              {tiene && !activo && (
                <View style={estilos.puntito} />
              )}
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Header del día */}
      <View style={estilos.diaHeader}>
        <Text style={estilos.diaNombreGrande}>{diaActivo}</Text>
        <Text style={estilos.diaConteo}>
          {ejerciciosDelDia.length === 0
            ? "Sin ejercicios"
            : `${ejerciciosDelDia.length} ejercicio${ejerciciosDelDia.length > 1 ? "s" : ""}`}
        </Text>
      </View>

      {/* Lista de ejercicios del día */}
      {ejerciciosDelDia.length === 0 ? (
        <View style={estilos.diaVacio}>
          <Ionicons name="sunny-outline" size={32} color="#B4B2A9" />
          <Text style={estilos.diaVacioTxt}>Día de descanso</Text>
          <Text style={estilos.diaVacioSub}>
            Agrega ejercicios del catálogo o escribe uno manual
          </Text>
        </View>
      ) : (
        ejerciciosDelDia.map((ej, idx) => (
          <TarjetaEjercicio
            key={idx}
            ejercicio={ej}
            onEliminar={() => eliminarEjercicio(idx)}
          />
        ))
      )}

      {/* Botones de agregar */}
      <View style={estilos.botonesAgregar}>
        <TouchableOpacity
          style={estilos.btnCatalogo}
          onPress={() => {
            setMostrarCatalogo(!mostrarCatalogo);
            setMostrarFormManual(false);
          }}
        >
          <Ionicons name="list-outline" size={18} color="#185FA5" />
          <Text style={estilos.btnCatalogoTxt}>Del catálogo</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={estilos.btnManual}
          onPress={() => {
            setMostrarFormManual(!mostrarFormManual);
            setMostrarCatalogo(false);
          }}
        >
          <Ionicons name="create-outline" size={18} color="#3B6D11" />
          <Text style={estilos.btnManualTxt}>Manual</Text>
        </TouchableOpacity>
      </View>

      {/* Catálogo rápido */}
      {mostrarCatalogo && (
        <View style={estilos.catalogo}>
          <Text style={estilos.catalogoTitulo}>
            Toca un ejercicio para agregarlo al {diaActivo}:
          </Text>
          {CATALOGO.map((ej, idx) => {
            const color = COLORES_CATEGORIA[ej.categoria] ?? { bg: "#F1EFE8", txt: "#444441" };
            return (
              <TouchableOpacity
                key={idx}
                style={estilos.catItem}
                onPress={() => {
                  agregarDesde(ej);
                  Alert.alert("✅ Agregado", `${ej.nombre} añadido al ${diaActivo}.`);
                }}
              >
                <View style={{ flex: 1 }}>
                  <Text style={estilos.catNombre}>{ej.nombre}</Text>
                  <Text style={estilos.catSub}>
                    {ej.duracion} · {ej.series} series
                  </Text>
                </View>
                <View style={[estilos.chip, { backgroundColor: color.bg }]}>
                  <Text style={[estilos.chipTxt, { color: color.txt }]}>
                    {ej.categoria}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      {/* Formulario manual */}
      {mostrarFormManual && (
        <View style={estilos.formManual}>
          <Text style={estilos.formTitulo}>Nuevo ejercicio para el {diaActivo}</Text>

          <Text style={estilos.lbl}>Nombre del ejercicio *</Text>
          <TextInput
            style={estilos.input}
            placeholder="Ej. Estiramiento de cadera"
            value={nuevoEj.nombre}
            onChangeText={(v) => setNuevoEj((p) => ({ ...p, nombre: v }))}
          />

          <View style={{ flexDirection: "row", gap: 10 }}>
            <View style={{ flex: 1 }}>
              <Text style={estilos.lbl}>Duración</Text>
              <TextInput
                style={estilos.input}
                placeholder="Ej. 10 min"
                value={nuevoEj.duracion}
                onChangeText={(v) => setNuevoEj((p) => ({ ...p, duracion: v }))}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={estilos.lbl}>Series / repeticiones</Text>
              <TextInput
                style={estilos.input}
                placeholder="Ej. 3"
                keyboardType="numeric"
                value={nuevoEj.series}
                onChangeText={(v) => setNuevoEj((p) => ({ ...p, series: v }))}
              />
            </View>
          </View>

          <Text style={estilos.lbl}>Categoría</Text>
          <View style={estilos.categorias}>
            {Object.keys(COLORES_CATEGORIA).map((cat) => {
              const activo = nuevoEj.categoria === cat;
              const color = COLORES_CATEGORIA[cat];
              return (
                <TouchableOpacity
                  key={cat}
                  onPress={() => setNuevoEj((p) => ({ ...p, categoria: cat }))}
                  style={[
                    estilos.catPill,
                    activo && { backgroundColor: color.bg, borderColor: color.txt },
                  ]}
                >
                  <Text
                    style={[
                      estilos.catPillTxt,
                      activo && { color: color.txt, fontWeight: "bold" },
                    ]}
                  >
                    {cat}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={estilos.lbl}>Descripción / cómo hacerlo</Text>
          <TextInput
            style={[estilos.input, { height: 100, textAlignVertical: "top" }]}
            multiline
            placeholder="Explica cómo realizar el ejercicio paso a paso..."
            value={nuevoEj.descripcion}
            onChangeText={(v) => setNuevoEj((p) => ({ ...p, descripcion: v }))}
          />

          <View style={{ flexDirection: "row", gap: 10 }}>
            <TouchableOpacity
              style={[estilos.btnFormAccion, { borderColor: "#ccc" }]}
              onPress={() => {
                setMostrarFormManual(false);
                setNuevoEj({ ...EJERCICIO_VACIO });
              }}
            >
              <Text style={{ color: "#888", fontWeight: "bold" }}>Cancelar</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[estilos.btnFormAccion, { backgroundColor: "#3B6D11", borderColor: "#3B6D11", flex: 2 }]}
              onPress={guardarManual}
            >
              <Text style={{ color: "#fff", fontWeight: "bold" }}>
                + Agregar al {diaActivo}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
}

// ──────────────────────────────────────────
// Estilos
// ──────────────────────────────────────────
const estilos = StyleSheet.create({
  resumenSemana: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#EAF3DE",
    padding: 12,
    borderRadius: 10,
    marginBottom: 16,
  },
  resumenTxt: { fontSize: 14, color: "#3B6D11", fontWeight: "600" },

  diasScroll: { marginBottom: 16 },
  diaPill: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#ccc",
    backgroundColor: "#fff",
    alignItems: "center",
    minWidth: 52,
  },
  diaPillActivo: { backgroundColor: "#3B6D11", borderColor: "#3B6D11" },
  diaPillTiene: { borderColor: "#639922" },
  diaTxt: { fontSize: 13, fontWeight: "600", color: "#666" },
  diaTxtActivo: { color: "#fff" },
  puntito: {
    width: 5, height: 5, borderRadius: 3,
    backgroundColor: "#639922", marginTop: 3,
  },

  diaHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  diaNombreGrande: { fontSize: 20, fontWeight: "bold", color: "#222" },
  diaConteo: { fontSize: 13, color: "#888" },

  diaVacio: {
    alignItems: "center",
    padding: 30,
    backgroundColor: "#f9f9f9",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#eee",
    marginBottom: 16,
  },
  diaVacioTxt: { fontSize: 16, color: "#aaa", marginTop: 10, fontWeight: "600" },
  diaVacioSub: { fontSize: 13, color: "#bbb", textAlign: "center", marginTop: 4 },

  ejCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#e8e8e8",
    padding: 14,
    marginBottom: 10,
  },
  ejHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  ejNombre: { fontSize: 15, fontWeight: "bold", color: "#222", flex: 1 },
  btnQuitar: {
    backgroundColor: "#FCEBEB",
    borderRadius: 20,
    width: 28, height: 28,
    alignItems: "center", justifyContent: "center",
  },
  txtQuitar: { color: "#A32D2D", fontSize: 13, fontWeight: "bold" },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginBottom: 8 },
  chip: {
    paddingHorizontal: 10, paddingVertical: 4,
    borderRadius: 20,
  },
  chipTxt: { fontSize: 12, fontWeight: "600" },
  ejDesc: { fontSize: 13, color: "#666", lineHeight: 18 },

  botonesAgregar: { flexDirection: "row", gap: 10, marginBottom: 14 },
  btnCatalogo: {
    flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 6, padding: 13,
    borderWidth: 1, borderColor: "#185FA5",
    borderRadius: 10, backgroundColor: "#E6F1FB",
  },
  btnCatalogoTxt: { color: "#185FA5", fontWeight: "bold", fontSize: 14 },
  btnManual: {
    flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 6, padding: 13,
    borderWidth: 1, borderColor: "#639922",
    borderRadius: 10, backgroundColor: "#EAF3DE",
  },
  btnManualTxt: { color: "#3B6D11", fontWeight: "bold", fontSize: 14 },

  catalogo: {
    backgroundColor: "#f9f9f9",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#eee",
    padding: 14,
    marginBottom: 14,
  },
  catalogoTitulo: { fontSize: 13, color: "#666", marginBottom: 10, fontWeight: "600" },
  catItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 12,
    borderBottomWidth: 0.5,
    borderBottomColor: "#eee",
  },
  catNombre: { fontSize: 14, fontWeight: "600", color: "#333" },
  catSub: { fontSize: 12, color: "#888", marginTop: 2 },

  formManual: {
    backgroundColor: "#f9f9f9",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#ddd",
    padding: 16,
    marginBottom: 14,
  },
  formTitulo: { fontSize: 15, fontWeight: "bold", color: "#3B6D11", marginBottom: 14 },
  lbl: { fontSize: 13, fontWeight: "bold", color: "#444", marginBottom: 6 },
  input: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 8,
    padding: 12,
    fontSize: 15,
    marginBottom: 14,
  },
  categorias: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 14 },
  catPill: {
    paddingHorizontal: 14, paddingVertical: 8,
    borderRadius: 20, borderWidth: 1, borderColor: "#ccc",
    backgroundColor: "#fff",
  },
  catPillTxt: { fontSize: 13, color: "#555" },
  btnFormAccion: {
    flex: 1, padding: 14, borderRadius: 10,
    borderWidth: 1, alignItems: "center",
  },
});
