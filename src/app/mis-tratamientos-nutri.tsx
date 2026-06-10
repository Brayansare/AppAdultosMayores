/**
 * mis-tratamientos-nutri.tsx
 * Pantalla del PACIENTE — Plan de Nutrición.
 * Diseño para adultos mayores: letras grandes, colores claros, fácil de leer.
 *
 * INTEGRACIÓN en mis-tratamientos.tsx:
 * 1. import MisTratamientosNutriScreen from "./mis-tratamientos-nutri";
 * 2. En el return, donde renderizas Nutricion:
 *    {filtro === "Nutricion" ? <MisTratamientosNutriScreen /> : null}
 */

import { Ionicons } from "@expo/vector-icons";
import { doc, getDoc } from "firebase/firestore";
import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, StyleSheet, Text, View } from "react-native";
import { auth, db } from "../../firebaseConfig";

// ──────────────────────────────────────────
// Tipos (iguales que en el builder)
// ──────────────────────────────────────────
type DiaSemana =
  | "Lunes"
  | "Martes"
  | "Miércoles"
  | "Jueves"
  | "Viernes"
  | "Sábado"
  | "Domingo";

interface ComidaItem {
  descripcion: string;
  dias: DiaSemana[];
}

interface PlanNutri {
  desayuno: ComidaItem;
  colacionManana: ComidaItem;
  almuerzo: ComidaItem;
  colacionTarde: ComidaItem;
  cena: ComidaItem;
  prohibidos: string;
  recomendados: string;
  metaAgua: number;
  notas: string;
}

// ──────────────────────────────────────────
// Helpers
// ──────────────────────────────────────────
function getDiaHoy(): DiaSemana {
  const mapa: Record<number, DiaSemana> = {
    0: "Domingo",
    1: "Lunes",
    2: "Martes",
    3: "Miércoles",
    4: "Jueves",
    5: "Viernes",
    6: "Sábado",
  };
  return mapa[new Date().getDay()];
}

function formatearDias(dias: DiaSemana[]): string {
  if (dias.length === 0) return "Ningún día";
  if (dias.length === 7) return "Todos los días";
  const semana: DiaSemana[] = [
    "Lunes",
    "Martes",
    "Miércoles",
    "Jueves",
    "Viernes",
  ];
  const finde: DiaSemana[] = ["Sábado", "Domingo"];
  const esSemana = semana.every((d) => dias.includes(d)) && dias.length === 5;
  const esFinde = finde.every((d) => dias.includes(d)) && dias.length === 2;
  if (esSemana) return "Lunes a viernes";
  if (esFinde) return "Fines de semana";
  const cortos: Record<DiaSemana, string> = {
    Lunes: "Lun",
    Martes: "Mar",
    Miércoles: "Mié",
    Jueves: "Jue",
    Viernes: "Vie",
    Sábado: "Sáb",
    Domingo: "Dom",
  };
  return dias.map((d) => cortos[d]).join(", ");
}

const CONFIG_COMIDAS = [
  {
    key: "desayuno" as keyof PlanNutri,
    label: "Desayuno",
    icono: "sunny-outline" as any,
    color: "#854F0B",
    colorBg: "#FAEEDA",
    colorBorde: "#EF9F27",
  },
  {
    key: "colacionManana" as keyof PlanNutri,
    label: "Colación mañana",
    icono: "cafe-outline" as any,
    color: "#3B6D11",
    colorBg: "#EAF3DE",
    colorBorde: "#97C459",
  },
  {
    key: "almuerzo" as keyof PlanNutri,
    label: "Almuerzo",
    icono: "restaurant-outline" as any,
    color: "#0C447C",
    colorBg: "#E6F1FB",
    colorBorde: "#85B7EB",
  },
  {
    key: "colacionTarde" as keyof PlanNutri,
    label: "Colación tarde",
    icono: "nutrition-outline" as any,
    color: "#3C3489",
    colorBg: "#EEEDFE",
    colorBorde: "#AFA9EC",
  },
  {
    key: "cena" as keyof PlanNutri,
    label: "Cena",
    icono: "moon-outline" as any,
    color: "#712B13",
    colorBg: "#FAECE7",
    colorBorde: "#F0997B",
  },
];

// ──────────────────────────────────────────
// Componente: tarjeta de comida del paciente
// ──────────────────────────────────────────
function TarjetaComidaPaciente({
  config,
  item,
  esHoy,
}: {
  config: (typeof CONFIG_COMIDAS)[0];
  item: ComidaItem;
  esHoy: boolean;
}) {
  if (!item.descripcion.trim()) return null;

  return (
    <View
      style={[
        es.comidaCard,
        { borderTopColor: config.colorBorde, borderTopWidth: 5 },
      ]}
    >
      <View style={es.comidaHeader}>
        <View style={[es.iconoCirculo, { backgroundColor: config.colorBg }]}>
          <Ionicons name={config.icono} size={22} color={config.color} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={es.comidaTitulo}>{config.label}</Text>
          <View style={[es.diasBadge, { backgroundColor: config.colorBg }]}>
            <Text style={[es.diasBadgeTxt, { color: config.color }]}>
              {formatearDias(item.dias)}
            </Text>
          </View>
        </View>
        {esHoy && item.dias.includes(getDiaHoy()) && (
          <View style={es.badgeHoy}>
            <Text style={es.badgeHoyTxt}>Hoy</Text>
          </View>
        )}
      </View>
      <Text style={es.comidaTxt}>{item.descripcion}</Text>
    </View>
  );
}

// ──────────────────────────────────────────
// Pantalla principal
// ──────────────────────────────────────────
export default function MisTratamientosNutriScreen() {
  const [plan, setPlan] = useState<PlanNutri | null>(null);
  const [cargando, setCargando] = useState(true);
  const diaHoy = getDiaHoy();

  useEffect(() => {
    const cargar = async () => {
      const user = auth.currentUser;
      if (!user) return;
      try {
        const idUnico = `${user.uid}_Nutricion`;
        const snap = await getDoc(doc(db, "asignaciones", idUnico));
        if (snap.exists()) {
          const json = JSON.parse(snap.data().detalles);
          // Solo cargamos el formato nuevo (planNutri); los datos viejos se ignoran
          console.log("DATOS FIRESTORE:", JSON.stringify(json));
          if (json.planNutri) setPlan(json.planNutri as PlanNutri);
        }
      } catch (e) {
        Alert.alert("Error", "No se pudo cargar tu plan de nutrición.");
      } finally {
        setCargando(false);
      }
    };
    cargar();
  }, []);

  // Comidas de hoy
  const comidasDeHoy = plan
    ? CONFIG_COMIDAS.filter((c) => {
        const item = plan[c.key] as ComidaItem;
        return item.descripcion.trim() && item.dias.includes(diaHoy);
      })
    : [];

  // ── Cargando ──
  if (cargando) {
    return (
      <View style={{ paddingVertical: 40, alignItems: "center" }}>
        <ActivityIndicator size="large" color="#639922" />
        <Text style={{ marginTop: 12, color: "#666", fontSize: 16 }}>
          Cargando tu plan...
        </Text>
      </View>
    );
  }

  // ── Sin plan asignado ──
  if (!plan) {
    return (
      <View style={es.sinPlan}>
        <Ionicons name="nutrition-outline" size={50} color="#C0DD97" />
        <Text style={es.sinPlanTxt}>
          Tu nutriólogo aún no ha asignado un plan.
        </Text>
      </View>
    );
  }

  // ── Plan disponible ──
  return (
    <View>
      {/* Encabezado */}
      <View style={es.header}>
        <Text style={es.headerSub}>Mi plan de alimentación</Text>
        <Text style={es.headerTitulo}>¡Hoy es {diaHoy}!</Text>
      </View>

      {/* Resumen de hoy */}
      {comidasDeHoy.length > 0 && (
        <View style={es.resumenHoy}>
          <Ionicons name="calendar-outline" size={18} color="#3B6D11" />
          <Text style={es.resumenHoyTxt}>
            Tienes {comidasDeHoy.length} tiempo
            {comidasDeHoy.length > 1 ? "s" : ""} de comida hoy
          </Text>
        </View>
      )}

      {/* Meta de agua */}
      <View style={es.aguaCard}>
        <Ionicons name="water-outline" size={28} color="#185FA5" />
        <View style={{ flex: 1 }}>
          <Text style={es.aguaTitulo}>Meta de agua diaria</Text>
          <Text style={es.aguaSub}>Recuerda hidratarte durante el día</Text>
        </View>
        <View style={es.aguaNumWrap}>
          <Text style={es.aguaNum}>{plan.metaAgua}</Text>
          <Text style={es.aguaLbl}>vasos</Text>
        </View>
      </View>

      {/* Todas las comidas */}
      <Text style={es.seccionTitulo}>Tu plan completo</Text>
      {CONFIG_COMIDAS.map((config) => (
        <TarjetaComidaPaciente
          key={config.key}
          config={config}
          item={plan[config.key] as ComidaItem}
          esHoy={true}
        />
      ))}

      {/* Alimentos a evitar */}
      {plan.prohibidos ? (
        <View style={es.prohibidosCard}>
          <View style={es.prohibidosHeader}>
            <Ionicons name="close-circle-outline" size={22} color="#A32D2D" />
            <Text style={es.prohibidosTitulo}>Alimentos que debes evitar</Text>
          </View>
          <Text style={es.prohibidosTxt}>{plan.prohibidos}</Text>
        </View>
      ) : null}

      {/* Alimentos recomendados */}
      {plan.recomendados ? (
        <View style={es.recomendadosCard}>
          <View style={es.prohibidosHeader}>
            <Ionicons
              name="checkmark-circle-outline"
              size={22}
              color="#3B6D11"
            />
            <Text style={[es.prohibidosTitulo, { color: "#3B6D11" }]}>
              Alimentos recomendados
            </Text>
          </View>
          <Text style={[es.prohibidosTxt, { color: "#27500A" }]}>
            {plan.recomendados}
          </Text>
        </View>
      ) : null}

      {/* Notas del nutriólogo */}
      {plan.notas ? (
        <View style={es.notasCard}>
          <View style={es.prohibidosHeader}>
            <Ionicons name="clipboard-outline" size={22} color="#3C3489" />
            <Text style={[es.prohibidosTitulo, { color: "#3C3489" }]}>
              Notas de tu nutriólogo
            </Text>
          </View>
          <Text style={[es.prohibidosTxt, { color: "#26215C" }]}>
            {plan.notas}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

// ──────────────────────────────────────────
// Estilos
// ──────────────────────────────────────────
const es = StyleSheet.create({
  header: { marginBottom: 16 },
  headerSub: { fontSize: 14, color: "#888", marginBottom: 2 },
  headerTitulo: { fontSize: 28, fontWeight: "bold", color: "#222" },

  resumenHoy: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#EAF3DE",
    padding: 12,
    borderRadius: 10,
    marginBottom: 16,
  },
  resumenHoyTxt: { fontSize: 14, color: "#3B6D11", fontWeight: "600" },

  aguaCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: "#E6F1FB",
    borderRadius: 14,
    padding: 16,
    marginBottom: 20,
  },
  aguaTitulo: { fontSize: 16, fontWeight: "700", color: "#0C447C" },
  aguaSub: { fontSize: 13, color: "#185FA5", marginTop: 2 },
  aguaNumWrap: { alignItems: "center" },
  aguaNum: { fontSize: 32, fontWeight: "900", color: "#0C447C" },
  aguaLbl: { fontSize: 12, color: "#185FA5" },

  seccionTitulo: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 14,
  },

  comidaCard: {
    backgroundColor: "#fff",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#e8e8e8",
    padding: 16,
    marginBottom: 14,
    elevation: 2,
  },
  comidaHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 12,
  },
  iconoCirculo: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: "center",
    justifyContent: "center",
  },
  comidaTitulo: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#222",
    marginBottom: 4,
  },
  diasBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 20,
  },
  diasBadgeTxt: { fontSize: 12, fontWeight: "600" },
  badgeHoy: {
    backgroundColor: "#3B6D11",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  badgeHoyTxt: { color: "#fff", fontSize: 12, fontWeight: "700" },
  comidaTxt: { fontSize: 17, color: "#333", lineHeight: 26 },

  prohibidosCard: {
    backgroundColor: "#FCEBEB",
    borderRadius: 14,
    padding: 16,
    marginBottom: 14,
  },
  recomendadosCard: {
    backgroundColor: "#EAF3DE",
    borderRadius: 14,
    padding: 16,
    marginBottom: 14,
  },
  notasCard: {
    backgroundColor: "#EEEDFE",
    borderRadius: 14,
    padding: 16,
    marginBottom: 14,
  },
  prohibidosHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 8,
  },
  prohibidosTitulo: { fontSize: 15, fontWeight: "700", color: "#A32D2D" },
  prohibidosTxt: { fontSize: 16, color: "#791F1F", lineHeight: 24 },

  sinPlan: { alignItems: "center", padding: 40, marginTop: 40 },
  sinPlanTxt: {
    fontSize: 18,
    color: "#888",
    textAlign: "center",
    marginTop: 16,
    lineHeight: 26,
  },
});
