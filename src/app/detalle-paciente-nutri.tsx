/**
 * detalle-paciente-nutri.tsx
 * Componente del NUTRIÓLOGO para asignar plan de alimentación.
 *
 * INTEGRACIÓN en detalle-paciente.tsx:
 * 1. import BuilderNutri, { PlanNutri, PLAN_NUTRI_VACIO } from "./detalle-paciente-nutri";
 * 2. const [planNutri, setPlanNutri] = useState<PlanNutri>(PLAN_NUTRI_VACIO);
 * 3. Al cargar: if (tipo === "Nutricion" && json.planNutri) setPlanNutri(json.planNutri);
 * 4. Al guardar: detallesJson.planNutri = planNutri;
 * 5. En el return reemplaza el TextInput de Nutricion por:
 *    {tipoEspecialidad === "Nutricion" && (
 *      <BuilderNutri plan={planNutri} onChange={setPlanNutri} />
 *    )}
 */

import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import {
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
export type DiaSemana = "Lunes" | "Martes" | "Miércoles" | "Jueves" | "Viernes" | "Sábado" | "Domingo";

export interface ComidaItem {
  descripcion: string;
  dias: DiaSemana[];
}

export interface PlanNutri {
  desayuno: ComidaItem;
  colacionManana: ComidaItem;
  almuerzo: ComidaItem;
  colacionTarde: ComidaItem;
  cena: ComidaItem;
  prohibidos: string;
  recomendados: string;
  metaAgua: number; // vasos al día
  notas: string;
}

export const PLAN_NUTRI_VACIO: PlanNutri = {
  desayuno:       { descripcion: "", dias: ["Lunes","Martes","Miércoles","Jueves","Viernes","Sábado","Domingo"] },
  colacionManana: { descripcion: "", dias: [] },
  almuerzo:       { descripcion: "", dias: ["Lunes","Martes","Miércoles","Jueves","Viernes","Sábado","Domingo"] },
  colacionTarde:  { descripcion: "", dias: [] },
  cena:           { descripcion: "", dias: ["Lunes","Martes","Miércoles","Jueves","Viernes","Sábado","Domingo"] },
  prohibidos: "",
  recomendados: "",
  metaAgua: 8,
  notas: "",
};

const DIAS: DiaSemana[] = ["Lunes","Martes","Miércoles","Jueves","Viernes","Sábado","Domingo"];
const DIAS_CORTO: Record<DiaSemana, string> = {
  Lunes:"Lun", Martes:"Mar", Miércoles:"Mié", Jueves:"Jue",
  Viernes:"Vie", Sábado:"Sáb", Domingo:"Dom",
};

const COMIDAS: { key: keyof Pick<PlanNutri,"desayuno"|"colacionManana"|"almuerzo"|"colacionTarde"|"cena">; label: string; icono: any; color: string; colorBg: string; placeholder: string }[] = [
  { key: "desayuno",       label: "Desayuno",         icono: "sunny-outline",       color: "#854F0B", colorBg: "#FAEEDA", placeholder: "Ej. Avena con fruta, vaso de leche descremada, una pieza de pan integral..." },
  { key: "colacionManana", label: "Colación mañana",  icono: "cafe-outline",        color: "#3B6D11", colorBg: "#EAF3DE", placeholder: "Ej. Una fruta de temporada o un puñado de nueces (opcional)..." },
  { key: "almuerzo",       label: "Almuerzo",          icono: "restaurant-outline",  color: "#0C447C", colorBg: "#E6F1FB", placeholder: "Ej. Sopa de verduras, pechuga a la plancha, ensalada con limón..." },
  { key: "colacionTarde",  label: "Colación tarde",   icono: "nutrition-outline",   color: "#3C3489", colorBg: "#EEEDFE", placeholder: "Ej. Yogur natural sin azúcar o jícama con limón (opcional)..." },
  { key: "cena",           label: "Cena",              icono: "moon-outline",        color: "#712B13", colorBg: "#FAECE7", placeholder: "Ej. Caldo de pollo con verduras, tortilla de huevo con espinacas..." },
];

// ──────────────────────────────────────────
// Subcomponente: selector de días
// ──────────────────────────────────────────
function SelectorDias({
  dias,
  onChange,
  colorActivo,
  colorBg,
}: {
  dias: DiaSemana[];
  onChange: (d: DiaSemana[]) => void;
  colorActivo: string;
  colorBg: string;
}) {
  const toggle = (dia: DiaSemana) => {
    if (dias.includes(dia)) onChange(dias.filter((d) => d !== dia));
    else onChange([...dias, dia]);
  };
  const todosActivos = dias.length === DIAS.length;
  return (
    <View>
      <View style={es.diasFila}>
        {DIAS.map((dia) => {
          const activo = dias.includes(dia);
          return (
            <TouchableOpacity
              key={dia}
              onPress={() => toggle(dia)}
              style={[
                es.diaPill,
                activo && { backgroundColor: colorBg, borderColor: colorActivo },
              ]}
            >
              <Text style={[es.diaTxt, activo && { color: colorActivo, fontWeight: "700" }]}>
                {DIAS_CORTO[dia]}
              </Text>
            </TouchableOpacity>
          );
        })}
        <TouchableOpacity
          onPress={() => onChange(todosActivos ? [] : [...DIAS])}
          style={[es.diaPill, { borderStyle: "dashed" }]}
        >
          <Text style={[es.diaTxt, { color: colorActivo }]}>
            {todosActivos ? "Ninguno" : "Todos"}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// ──────────────────────────────────────────
// Subcomponente: tarjeta de comida
// ──────────────────────────────────────────
function TarjetaComida({
  config,
  item,
  onChangeDesc,
  onChangeDias,
}: {
  config: typeof COMIDAS[0];
  item: ComidaItem;
  onChangeDesc: (v: string) => void;
  onChangeDias: (d: DiaSemana[]) => void;
}) {
  const [expandido, setExpandido] = useState(true);
  const tieneDatos = item.descripcion.trim().length > 0;

  return (
    <View style={es.tarjeta}>
      <TouchableOpacity
        style={es.tarjetaHeader}
        onPress={() => setExpandido(!expandido)}
        activeOpacity={0.8}
      >
        <View style={[es.iconoCirculo, { backgroundColor: config.colorBg }]}>
          <Ionicons name={config.icono} size={20} color={config.color} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={es.tarjetaTitulo}>{config.label}</Text>
          {!expandido && tieneDatos && (
            <Text style={es.tarjetaPreview} numberOfLines={1}>
              {item.descripcion}
            </Text>
          )}
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          {tieneDatos && (
            <View style={[es.badgeLleno, { backgroundColor: config.colorBg }]}>
              <Text style={[es.badgeLlenoTxt, { color: config.color }]}>✓</Text>
            </View>
          )}
          <Ionicons
            name={expandido ? "chevron-up-outline" : "chevron-down-outline"}
            size={20}
            color="#aaa"
          />
        </View>
      </TouchableOpacity>

      {expandido && (
        <View style={es.tarjetaBody}>
          <Text style={es.lbl}>¿Qué debe comer?</Text>
          <TextInput
            style={[es.input, { height: 100, textAlignVertical: "top" }]}
            multiline
            placeholder={config.placeholder}
            value={item.descripcion}
            onChangeText={onChangeDesc}
          />
          <Text style={es.lbl}>¿Qué días aplica?</Text>
          <SelectorDias
            dias={item.dias}
            onChange={onChangeDias}
            colorActivo={config.color}
            colorBg={config.colorBg}
          />
        </View>
      )}
    </View>
  );
}

// ──────────────────────────────────────────
// Componente principal: BuilderNutri
// ──────────────────────────────────────────
export default function BuilderNutri({
  plan,
  onChange,
}: {
  plan: PlanNutri;
  onChange: (p: PlanNutri) => void;
}) {
  const set = (campo: keyof PlanNutri, valor: any) =>
    onChange({ ...plan, [campo]: valor });

  const setComida = (key: keyof Pick<PlanNutri,"desayuno"|"colacionManana"|"almuerzo"|"colacionTarde"|"cena">, campo: keyof ComidaItem, valor: any) =>
    onChange({ ...plan, [key]: { ...(plan[key] as ComidaItem), [campo]: valor } });

  const comidasLlenas = COMIDAS.filter((c) => (plan[c.key] as ComidaItem).descripcion.trim()).length;

  return (
    <View>
      {/* Resumen */}
      <View style={es.resumen}>
        <Ionicons name="nutrition-outline" size={18} color="#3B6D11" />
        <Text style={es.resumenTxt}>
          {comidasLlenas === 0
            ? "Llena al menos una comida para crear el plan"
            : `${comidasLlenas} de ${COMIDAS.length} tiempos de comida configurados`}
        </Text>
      </View>

      {/* Tarjetas de comida */}
      {COMIDAS.map((config) => (
        <TarjetaComida
          key={config.key}
          config={config}
          item={plan[config.key] as ComidaItem}
          onChangeDesc={(v) => setComida(config.key, "descripcion", v)}
          onChangeDias={(d) => setComida(config.key, "dias", d)}
        />
      ))}

      {/* Alimentos prohibidos y recomendados */}
      <View style={es.tarjeta}>
        <View style={es.tarjetaHeader}>
          <View style={[es.iconoCirculo, { backgroundColor: "#FCEBEB" }]}>
            <Ionicons name="close-circle-outline" size={20} color="#A32D2D" />
          </View>
          <Text style={es.tarjetaTitulo}>Alimentos a evitar</Text>
        </View>
        <View style={es.tarjetaBody}>
          <TextInput
            style={[es.input, { height: 80, textAlignVertical: "top" }]}
            multiline
            placeholder="Ej. azúcar, frituras, embutidos, refrescos, sal en exceso..."
            value={plan.prohibidos}
            onChangeText={(v) => set("prohibidos", v)}
          />
        </View>
      </View>

      <View style={es.tarjeta}>
        <View style={es.tarjetaHeader}>
          <View style={[es.iconoCirculo, { backgroundColor: "#EAF3DE" }]}>
            <Ionicons name="checkmark-circle-outline" size={20} color="#3B6D11" />
          </View>
          <Text style={es.tarjetaTitulo}>Alimentos recomendados</Text>
        </View>
        <View style={es.tarjetaBody}>
          <TextInput
            style={[es.input, { height: 80, textAlignVertical: "top" }]}
            multiline
            placeholder="Ej. verduras de hoja verde, proteína magra, legumbres, frutas de bajo índice glucémico..."
            value={plan.recomendados}
            onChangeText={(v) => set("recomendados", v)}
          />
        </View>
      </View>

      {/* Meta de agua */}
      <View style={es.tarjeta}>
        <View style={es.tarjetaHeader}>
          <View style={[es.iconoCirculo, { backgroundColor: "#E6F1FB" }]}>
            <Ionicons name="water-outline" size={20} color="#185FA5" />
          </View>
          <Text style={es.tarjetaTitulo}>Meta de agua diaria</Text>
        </View>
        <View style={[es.tarjetaBody, { flexDirection: "row", alignItems: "center", gap: 16 }]}>
          <TouchableOpacity
            style={es.aguaBtn}
            onPress={() => set("metaAgua", Math.max(1, plan.metaAgua - 1))}
          >
            <Text style={es.aguaBtnTxt}>−</Text>
          </TouchableOpacity>
          <View style={{ alignItems: "center" }}>
            <Text style={es.aguaNum}>{plan.metaAgua}</Text>
            <Text style={es.aguaLbl}>vasos al día</Text>
          </View>
          <TouchableOpacity
            style={es.aguaBtn}
            onPress={() => set("metaAgua", Math.min(15, plan.metaAgua + 1))}
          >
            <Text style={es.aguaBtnTxt}>+</Text>
          </TouchableOpacity>
          <Text style={es.aguaEquiv}>≈ {(plan.metaAgua * 250 / 1000).toFixed(1)} litros</Text>
        </View>
      </View>

      {/* Notas adicionales */}
      <View style={es.tarjeta}>
        <View style={es.tarjetaHeader}>
          <View style={[es.iconoCirculo, { backgroundColor: "#EEEDFE" }]}>
            <Ionicons name="clipboard-outline" size={20} color="#3C3489" />
          </View>
          <Text style={es.tarjetaTitulo}>Notas adicionales</Text>
        </View>
        <View style={es.tarjetaBody}>
          <TextInput
            style={[es.input, { height: 100, textAlignVertical: "top" }]}
            multiline
            placeholder="Indicaciones especiales, horarios sugeridos, suplementos, observaciones..."
            value={plan.notas}
            onChangeText={(v) => set("notas", v)}
          />
        </View>
      </View>
    </View>
  );
}

// ──────────────────────────────────────────
// Estilos
// ──────────────────────────────────────────
const es = StyleSheet.create({
  resumen: {
    flexDirection: "row", alignItems: "center", gap: 8,
    backgroundColor: "#EAF3DE", padding: 12,
    borderRadius: 10, marginBottom: 16,
  },
  resumenTxt: { fontSize: 14, color: "#3B6D11", fontWeight: "600", flex: 1 },

  tarjeta: {
    backgroundColor: "#fff", borderRadius: 14,
    borderWidth: 1, borderColor: "#e8e8e8",
    marginBottom: 12, overflow: "hidden",
  },
  tarjetaHeader: {
    flexDirection: "row", alignItems: "center", gap: 12,
    padding: 14, borderBottomWidth: 0.5, borderBottomColor: "#eee",
  },
  iconoCirculo: {
    width: 38, height: 38, borderRadius: 19,
    alignItems: "center", justifyContent: "center",
  },
  tarjetaTitulo: { fontSize: 16, fontWeight: "700", color: "#222", flex: 1 },
  tarjetaPreview: { fontSize: 12, color: "#888", marginTop: 2 },
  badgeLleno: {
    width: 22, height: 22, borderRadius: 11,
    alignItems: "center", justifyContent: "center",
  },
  badgeLlenoTxt: { fontSize: 12, fontWeight: "700" },

  tarjetaBody: { padding: 14 },

  lbl: { fontSize: 13, fontWeight: "700", color: "#444", marginBottom: 8, marginTop: 4 },
  input: {
    backgroundColor: "#f8f8f8", borderWidth: 1, borderColor: "#ddd",
    borderRadius: 10, padding: 12, fontSize: 15, color: "#222", marginBottom: 12,
  },

  diasFila: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  diaPill: {
    paddingHorizontal: 12, paddingVertical: 7,
    borderRadius: 20, borderWidth: 1, borderColor: "#ddd",
    backgroundColor: "#f5f5f5",
  },
  diaTxt: { fontSize: 12, fontWeight: "600", color: "#888" },

  aguaBtn: {
    width: 44, height: 44, borderRadius: 22,
    borderWidth: 1, borderColor: "#ccc",
    alignItems: "center", justifyContent: "center",
    backgroundColor: "#f0f4f8",
  },
  aguaBtnTxt: { fontSize: 22, color: "#185FA5", fontWeight: "700" },
  aguaNum: { fontSize: 32, fontWeight: "900", color: "#185FA5" },
  aguaLbl: { fontSize: 12, color: "#888" },
  aguaEquiv: { fontSize: 14, color: "#555", marginLeft: 8 },
});
