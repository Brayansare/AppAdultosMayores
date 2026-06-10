import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

// ─────────────────────────────────────────
// Datos
// ─────────────────────────────────────────
interface Enfermedad {
  nombre: string;
  icono: any;
  color: string;
  categoria: string;
  descripcion: string;
  sintomas: string[];
  cuandoIrAlMedico: string[];
  prevencion: string[];
}

const ENFERMEDADES: Enfermedad[] = [
  {
    nombre: "Diabetes Tipo 2",
    icono: "water-outline",
    color: "#E53E3E",
    categoria: "Metabólica",
    descripcion:
      "Condición en la que el cuerpo no produce suficiente insulina o no la usa correctamente, causando niveles altos de azúcar en sangre. Es muy común en personas mayores de 60 años.",
    sintomas: [
      "Sed excesiva y boca seca",
      "Orinar con mucha frecuencia",
      "Cansancio sin razón aparente",
      "Visión borrosa",
      "Heridas que tardan en sanar",
      "Hormigueo en manos o pies",
    ],
    cuandoIrAlMedico: [
      "Nivel de azúcar mayor a 250 mg/dL",
      "Herida infectada que no sana en una semana",
      "Pérdida repentina de visión",
      "Mareo intenso o confusión",
    ],
    prevencion: [
      "Reducir azúcares y harinas refinadas",
      "Caminar al menos 30 minutos al día",
      "Mantener un peso saludable",
      "Revisión de glucosa cada 6 meses",
    ],
  },
  {
    nombre: "Hipertensión",
    icono: "heart-outline",
    color: "#C53030",
    categoria: "Cardiovascular",
    descripcion:
      "Presión arterial elevada de forma crónica. Conocida como 'el asesino silencioso' porque generalmente no tiene síntomas obvios pero daña el corazón, riñones y cerebro con el tiempo.",
    sintomas: [
      "Dolor de cabeza frecuente (zona nuca)",
      "Zumbido en los oídos",
      "Sensación de calor en la cara",
      "Mareos al levantarse rápido",
      "Sangrado nasal espontáneo",
      "Visión con 'puntos' o destellos",
    ],
    cuandoIrAlMedico: [
      "Presión mayor a 180/110 mmHg",
      "Dolor de pecho o falta de aire",
      "Debilidad súbita en un lado del cuerpo",
      "Dificultad para hablar de repente",
    ],
    prevencion: [
      "Reducir sal en la comida",
      "Evitar el tabaco y alcohol",
      "Tomar los medicamentos a la misma hora diario",
      "Medir la presión en casa regularmente",
    ],
  },
  {
    nombre: "Artritis y Artrosis",
    icono: "body-outline",
    color: "#D69E2E",
    categoria: "Músculo-esquelética",
    descripcion:
      "Degeneración del cartílago que protege las articulaciones, causando dolor, rigidez e inflamación. Afecta principalmente rodillas, caderas, manos y columna vertebral.",
    sintomas: [
      "Dolor en articulaciones al moverse",
      "Rigidez matutina (dura más de 30 min)",
      "Inflamación o calor en la zona",
      "Crujidos al mover la articulación",
      "Dificultad para subir escaleras",
      "Deformación visible en dedos",
    ],
    cuandoIrAlMedico: [
      "Dolor que impide dormir o caminar",
      "Inflamación severa repentina",
      "Fiebre junto con dolor articular",
      "Pérdida de movimiento en la articulación",
    ],
    prevencion: [
      "Ejercicio suave: natación, yoga, caminata",
      "Mantener peso saludable (menos carga en rodillas)",
      "Evitar posiciones que fuercen articulaciones",
      "Aplicar calor o frío según el tipo de dolor",
    ],
  },
  {
    nombre: "Osteoporosis",
    icono: "fitness-outline",
    color: "#805AD5",
    categoria: "Ósea",
    descripcion:
      "Los huesos pierden densidad y se vuelven frágiles, aumentando el riesgo de fracturas ante caídas leves. Muy común en mujeres después de la menopausia.",
    sintomas: [
      "Pérdida de estatura con el tiempo",
      "Postura encorvada (joroba)",
      "Dolor de espalda crónico",
      "Fractura por caída leve o sin causa aparente",
      "Encías que retroceden",
    ],
    cuandoIrAlMedico: [
      "Fractura después de una caída simple",
      "Dolor de espalda repentino e intenso",
      "Pérdida notable de estatura en poco tiempo",
    ],
    prevencion: [
      "Consumir calcio: lácteos, sardinas, brócoli",
      "Tomar sol 15 min al día (vitamina D)",
      "Ejercicios de resistencia con peso",
      "Evitar tabaco y alcohol",
      "Densitometría ósea después de los 60",
    ],
  },
  {
    nombre: "Insuficiencia Cardíaca",
    icono: "pulse-outline",
    color: "#E53E3E",
    categoria: "Cardiovascular",
    descripcion:
      "El corazón no bombea sangre con suficiente fuerza para cubrir las necesidades del cuerpo. No significa que el corazón se detenga, sino que trabaja de forma ineficiente.",
    sintomas: [
      "Falta de aire al hacer esfuerzo mínimo",
      "Hinchazón en pies, tobillos y piernas",
      "Cansancio extremo sin razón",
      "Tos seca persistente (especialmente de noche)",
      "Necesidad de orinar mucho de noche",
      "Latidos rápidos o irregulares",
    ],
    cuandoIrAlMedico: [
      "Falta de aire en reposo o acostado",
      "Dolor o presión en el pecho",
      "Desmayo o pérdida de conciencia",
      "Hinchazón que aumenta rápidamente",
    ],
    prevencion: [
      "Controlar presión y diabetes",
      "Dieta baja en sal y grasas",
      "No fumar ni beber alcohol",
      "Tomar medicamentos sin omitir dosis",
    ],
  },
  {
    nombre: "Enfermedad Renal Crónica",
    icono: "water-outline",
    color: "#2B6CB0",
    categoria: "Renal",
    descripcion:
      "Los riñones pierden gradualmente su capacidad de filtrar desechos y líquidos del cuerpo. Es silenciosa en sus etapas tempranas y muy relacionada con diabetes e hipertensión no controladas.",
    sintomas: [
      "Orina espumosa o con sangre",
      "Hinchazón en cara, manos y pies",
      "Cansancio y falta de concentración",
      "Picazón generalizada en la piel",
      "Náuseas y pérdida de apetito",
      "Calambres musculares frecuentes",
    ],
    cuandoIrAlMedico: [
      "Sangre visible en la orina",
      "Hinchazón que no cede",
      "Orina muy oscura o sin orinar en 12 horas",
      "Confusión o dificultad para pensar",
    ],
    prevencion: [
      "Controlar glucosa y presión arterial",
      "Tomar suficiente agua al día",
      "Evitar antiinflamatorios sin receta",
      "Examen de orina anual después de los 60",
    ],
  },
  {
    nombre: "Depresión en Adultos Mayores",
    icono: "sad-outline",
    color: "#4A5568",
    categoria: "Salud Mental",
    descripcion:
      "Trastorno del estado de ánimo frecuentemente subdiagnosticado en personas mayores. No es 'normal' sentirse triste siempre; la depresión tiene tratamiento efectivo a cualquier edad.",
    sintomas: [
      "Tristeza persistente por más de 2 semanas",
      "Pérdida de interés en actividades que antes disfrutaba",
      "Cambios en el sueño (dormir mucho o poco)",
      "Pérdida o aumento de apetito",
      "Sensación de inutilidad o culpa excesiva",
      "Pensamientos de hacerse daño",
    ],
    cuandoIrAlMedico: [
      "Cualquier pensamiento de hacerse daño",
      "No poder levantarse de la cama varios días",
      "Abandono total del cuidado personal",
      "Aislamiento completo de familia y amigos",
    ],
    prevencion: [
      "Mantener actividad social y rutinas",
      "Ejercicio físico regular",
      "Hablar con alguien de confianza",
      "No aislarse ante problemas de salud",
    ],
  },
  {
    nombre: "Demencia y Alzheimer",
    icono: "brain-outline",
    color: "#6B46C1",
    categoria: "Neurológica",
    descripcion:
      "Deterioro progresivo de la memoria y otras funciones mentales. El Alzheimer es la causa más común de demencia. No tiene cura, pero un diagnóstico temprano mejora mucho la calidad de vida.",
    sintomas: [
      "Olvidos frecuentes de eventos recientes",
      "Perderse en lugares conocidos",
      "Dificultad para encontrar palabras",
      "Cambios bruscos de personalidad o humor",
      "Dificultad para realizar tareas cotidianas",
      "Dejar cosas en lugares inusuales",
    ],
    cuandoIrAlMedico: [
      "Olvidos que interfieren con la vida diaria",
      "Episodios de desorientación severa",
      "Comportamientos agresivos nuevos",
      "No reconocer a familiares cercanos",
    ],
    prevencion: [
      "Mantener la mente activa: leer, jugar, aprender",
      "Control de presión y colesterol",
      "Dormir bien (el sueño limpia el cerebro)",
      "Actividad física regular",
      "Vida social activa",
    ],
  },
];

const CATEGORIAS = ["Todas", "Cardiovascular", "Metabólica", "Ósea", "Músculo-esquelética", "Renal", "Neurológica", "Salud Mental"];

// ─────────────────────────────────────────
// Componente tarjeta expandible
// ─────────────────────────────────────────
function TarjetaEnfermedad({ e }: { e: Enfermedad }) {
  const [abierta, setAbierta] = useState(false);

  return (
    <View style={[styles.tarjeta, { borderLeftColor: e.color }]}>
      <TouchableOpacity
        onPress={() => setAbierta(!abierta)}
        activeOpacity={0.8}
        style={styles.tarjetaHeader}
      >
        <View style={[styles.tarjetaIcono, { backgroundColor: e.color + "20" }]}>
          <Ionicons name={e.icono} size={26} color={e.color} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.tarjetaNombre}>{e.nombre}</Text>
          <View style={[styles.categoriaBadge, { backgroundColor: e.color + "18" }]}>
            <Text style={[styles.categoriaTxt, { color: e.color }]}>{e.categoria}</Text>
          </View>
        </View>
        <Ionicons
          name={abierta ? "chevron-up" : "chevron-down"}
          size={22}
          color="#A0AEC0"
        />
      </TouchableOpacity>

      {abierta && (
        <View style={styles.tarjetaBody}>
          <Text style={styles.descripcion}>{e.descripcion}</Text>

          {/* Síntomas */}
          <View style={styles.bloque}>
            <View style={styles.bloqueHeader}>
              <Ionicons name="list-outline" size={16} color="#D69E2E" />
              <Text style={[styles.bloqueTitulo, { color: "#D69E2E" }]}>Síntomas frecuentes</Text>
            </View>
            {e.sintomas.map((s, i) => (
              <View key={i} style={styles.itemFila}>
                <View style={[styles.punto, { backgroundColor: "#D69E2E" }]} />
                <Text style={styles.itemTxt}>{s}</Text>
              </View>
            ))}
          </View>

          {/* Cuándo ir al médico */}
          <View style={styles.bloque}>
            <View style={styles.bloqueHeader}>
              <Ionicons name="alert-circle-outline" size={16} color="#E53E3E" />
              <Text style={[styles.bloqueTitulo, { color: "#E53E3E" }]}>¿Cuándo ir al médico?</Text>
            </View>
            {e.cuandoIrAlMedico.map((s, i) => (
              <View key={i} style={styles.itemFila}>
                <View style={[styles.punto, { backgroundColor: "#E53E3E" }]} />
                <Text style={styles.itemTxt}>{s}</Text>
              </View>
            ))}
          </View>

          {/* Prevención */}
          <View style={[styles.bloque, styles.bloqueVerde]}>
            <View style={styles.bloqueHeader}>
              <Ionicons name="shield-checkmark-outline" size={16} color="#38A169" />
              <Text style={[styles.bloqueTitulo, { color: "#38A169" }]}>Prevención y cuidado</Text>
            </View>
            {e.prevencion.map((s, i) => (
              <View key={i} style={styles.itemFila}>
                <View style={[styles.punto, { backgroundColor: "#38A169" }]} />
                <Text style={styles.itemTxt}>{s}</Text>
              </View>
            ))}
          </View>
        </View>
      )}
    </View>
  );
}

// ─────────────────────────────────────────
// Pantalla principal
// ─────────────────────────────────────────
export default function EnfermedadesScreen() {
  const router = useRouter();
  const [categoriaActiva, setCategoriaActiva] = useState("Todas");

  const filtradas =
    categoriaActiva === "Todas"
      ? ENFERMEDADES
      : ENFERMEDADES.filter((e) => e.categoria === categoriaActiva);

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.btnBack}>
          <Ionicons name="arrow-back" size={22} color="#2B6CB0" />
        </TouchableOpacity>
        <View style={styles.headerIcono}>
          <Ionicons name="medkit" size={32} color="#fff" />
        </View>
        <Text style={styles.headerTitulo}>Salud del Adulto Mayor</Text>
        <Text style={styles.headerSub}>
          Información clara y confiable sobre las enfermedades más frecuentes
        </Text>
      </View>

      {/* Aviso médico */}
      <View style={styles.aviso}>
        <Ionicons name="information-circle-outline" size={18} color="#2B6CB0" />
        <Text style={styles.avisoTxt}>
          Esta información es educativa. Ante cualquier síntoma, consulta siempre a tu médico.
        </Text>
      </View>

      {/* Filtros por categoría */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filtrosScroll}
        contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}
      >
        {CATEGORIAS.map((cat) => (
          <TouchableOpacity
            key={cat}
            onPress={() => setCategoriaActiva(cat)}
            style={[
              styles.filtroChip,
              categoriaActiva === cat && styles.filtroChipActivo,
            ]}
          >
            <Text
              style={[
                styles.filtroTxt,
                categoriaActiva === cat && styles.filtroTxtActivo,
              ]}
            >
              {cat}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Contador */}
      <Text style={styles.contador}>
        {filtradas.length} {filtradas.length === 1 ? "enfermedad" : "enfermedades"}
      </Text>

      {/* Lista */}
      <View style={styles.lista}>
        {filtradas.map((e) => (
          <TarjetaEnfermedad key={e.nombre} e={e} />
        ))}
      </View>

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
    backgroundColor: "#2B6CB0",
    paddingTop: 60,
    paddingBottom: 28,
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
  headerIcono: {
    width: 68,
    height: 68,
    borderRadius: 34,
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
    marginTop: 6,
    textAlign: "center",
    lineHeight: 18,
  },

  // Aviso
  aviso: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: "#EBF8FF",
    borderWidth: 1,
    borderColor: "#BEE3F8",
    borderRadius: 12,
    marginHorizontal: 16,
    marginTop: 16,
    padding: 12,
    gap: 8,
  },
  avisoTxt: { fontSize: 13, color: "#2B6CB0", flex: 1, lineHeight: 18 },

  // Filtros
  filtrosScroll: { marginTop: 16 },
  filtroChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "#EDF2F7",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  filtroChipActivo: { backgroundColor: "#2B6CB0", borderColor: "#2B6CB0" },
  filtroTxt: { fontSize: 13, color: "#4A5568", fontWeight: "500" },
  filtroTxtActivo: { color: "#fff", fontWeight: "700" },

  contador: {
    fontSize: 13,
    color: "#A0AEC0",
    marginHorizontal: 16,
    marginTop: 14,
    marginBottom: 4,
  },

  // Lista
  lista: { paddingHorizontal: 16, marginTop: 8 },

  // Tarjeta
  tarjeta: {
    backgroundColor: "#fff",
    borderRadius: 16,
    marginBottom: 12,
    borderLeftWidth: 5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
    overflow: "hidden",
  },
  tarjetaHeader: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    gap: 12,
  },
  tarjetaIcono: {
    width: 50,
    height: 50,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  tarjetaNombre: { fontSize: 16, fontWeight: "700", color: "#1A202C", marginBottom: 4 },
  categoriaBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  categoriaTxt: { fontSize: 11, fontWeight: "600" },

  // Body expandido
  tarjetaBody: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    borderTopWidth: 1,
    borderTopColor: "#F0F4F8",
  },
  descripcion: {
    fontSize: 14,
    color: "#4A5568",
    lineHeight: 22,
    marginTop: 12,
    marginBottom: 12,
  },

  // Bloques internos
  bloque: {
    backgroundColor: "#FFFBEB",
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#FEEBC8",
  },
  bloqueVerde: {
    backgroundColor: "#F0FFF4",
    borderColor: "#C6F6D5",
  },
  bloqueHeader: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 10 },
  bloqueTitulo: { fontSize: 13, fontWeight: "700" },
  itemFila: { flexDirection: "row", alignItems: "flex-start", marginBottom: 6, gap: 8 },
  punto: { width: 7, height: 7, borderRadius: 4, marginTop: 6, flexShrink: 0 },
  itemTxt: { fontSize: 13, color: "#2D3748", flex: 1, lineHeight: 20 },
});
