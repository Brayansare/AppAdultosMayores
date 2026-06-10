import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { useEffect, useRef, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    Animated,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { auth, db } from "../../firebaseConfig";

type Opcion = "Sí" | "No";

interface PerfilData {
  edad: string;
  peso: string;
  altura: string;
  tipoSangre: string;
  diabetes: Opcion;
  hipertension: Opcion;
  cardiaco: Opcion;
  dolorArticular: Opcion;
  asma: Opcion;
  tiroides: Opcion;
  fuma: Opcion;
  alcohol: Opcion;
  ejercicio: string;
  alergias: string;
  medicamentosActuales: string;
  antecedentesFamiliares: string;
}

const PERFIL_VACIO: PerfilData = {
  edad: "",
  peso: "",
  altura: "",
  tipoSangre: "",
  diabetes: "No",
  hipertension: "No",
  cardiaco: "No",
  dolorArticular: "No",
  asma: "No",
  tiroides: "No",
  fuma: "No",
  alcohol: "No",
  ejercicio: "Nunca",
  alergias: "",
  medicamentosActuales: "",
  antecedentesFamiliares: "",
};

const TIPOS_SANGRE = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
const FRECUENCIA_EJERCICIO = ["Nunca", "1-2/sem", "3-5/sem", "Diario"];

function SeccionHeader({
  icono,
  titulo,
  subtitulo,
}: {
  icono: any;
  titulo: string;
  subtitulo: string;
}) {
  return (
    <View style={styles.seccionHeader}>
      <View style={styles.seccionIcono}>
        <Ionicons name={icono} size={20} color="#fff" />
      </View>
      <View>
        <Text style={styles.seccionTitulo}>{titulo}</Text>
        <Text style={styles.seccionSub}>{subtitulo}</Text>
      </View>
    </View>
  );
}

function ToggleSiNo({
  label,
  valor,
  onChange,
  colorActivo = "#E53E3E",
}: {
  label: string;
  valor: Opcion;
  onChange: (v: Opcion) => void;
  colorActivo?: string;
}) {
  return (
    <View style={styles.toggleRow}>
      <Text style={styles.toggleLabel}>{label}</Text>
      <View style={styles.toggleBtns}>
        {(["Sí", "No"] as Opcion[]).map((op) => {
          const activo = valor === op;
          const bg = activo
            ? op === "Sí"
              ? colorActivo
              : "#38A169"
            : "#F0F4F8";
          return (
            <TouchableOpacity
              key={op}
              onPress={() => onChange(op)}
              style={[
                styles.toggleBtn,
                { backgroundColor: bg },
                activo && styles.toggleBtnActivo,
              ]}
            >
              <Text
                style={[
                  styles.toggleTxt,
                  activo && { color: "#fff", fontWeight: "700" },
                ]}
              >
                {op}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

function ChipSelector({
  opciones,
  valor,
  onChange,
}: {
  opciones: string[];
  valor: string;
  onChange: (v: string) => void;
}) {
  return (
    <View style={styles.chipRow}>
      {opciones.map((op) => (
        <TouchableOpacity
          key={op}
          onPress={() => onChange(op)}
          style={[styles.chip, valor === op && styles.chipActivo]}
        >
          <Text style={[styles.chipTxt, valor === op && styles.chipTxtActivo]}>
            {op}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

function calcularIMC(
  peso: string,
  altura: string,
): { valor: string; etiqueta: string; color: string } | null {
  const p = parseFloat(peso);
  const a = parseFloat(altura) / 100;
  if (!p || !a || a <= 0) return null;
  const imc = p / (a * a);
  let etiqueta = "";
  let color = "";
  if (imc < 18.5) {
    etiqueta = "Bajo peso";
    color = "#3182CE";
  } else if (imc < 25) {
    etiqueta = "Normal";
    color = "#38A169";
  } else if (imc < 30) {
    etiqueta = "Sobrepeso";
    color = "#D69E2E";
  } else {
    etiqueta = "Obesidad";
    color = "#E53E3E";
  }
  return { valor: imc.toFixed(1), etiqueta, color };
}

export default function PerfilMedicoScreen() {
  const router = useRouter();
  const [perfil, setPerfil] = useState<PerfilData>(PERFIL_VACIO);
  const [cargando, setCargando] = useState(false);
  const [cargandoDatos, setCargandoDatos] = useState(true);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  const set = (campo: keyof PerfilData, valor: any) =>
    setPerfil((prev) => ({ ...prev, [campo]: valor }));

  useEffect(() => {
    const cargar = async () => {
      const user = auth.currentUser;
      if (!user) return;
      try {
        const snap = await getDoc(doc(db, "usuarios", user.uid));
        if (snap.exists()) {
          const d = snap.data();
          setPerfil({
            edad: d.edad?.toString() ?? "",
            peso: d.peso?.toString() ?? "",
            altura: d.altura?.toString() ?? "",
            tipoSangre: d.tipoSangre ?? "",
            diabetes: d.diabetes ?? "No",
            hipertension: d.hipertension ?? "No",
            cardiaco: d.cardiaco ?? "No",
            dolorArticular: d.dolorArticular ?? "No",
            asma: d.asma ?? "No",
            tiroides: d.tiroides ?? "No",
            fuma: d.fuma ?? "No",
            alcohol: d.alcohol ?? "No",
            ejercicio: d.ejercicio ?? "Nunca",
            alergias: d.alergias ?? "",
            medicamentosActuales: d.medicamentosActuales ?? "",
            antecedentesFamiliares: d.antecedentesFamiliares ?? "",
          });
        }
      } catch (e) {
        console.error(e);
      } finally {
        setCargandoDatos(false);
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }).start();
      }
    };
    cargar();
  }, []);

  const guardar = async () => {
    if (!perfil.edad || !perfil.peso) {
      Alert.alert("Aviso", "Al menos la edad y el peso son obligatorios.");
      return;
    }
    const user = auth.currentUser;
    if (!user) return;
    setCargando(true);
    try {
      await setDoc(
        doc(db, "usuarios", user.uid),
        {
          edad: parseInt(perfil.edad),
          peso: parseFloat(perfil.peso),
          altura: parseFloat(perfil.altura) || null,
          tipoSangre: perfil.tipoSangre,
          diabetes: perfil.diabetes,
          hipertension: perfil.hipertension,
          cardiaco: perfil.cardiaco,
          dolorArticular: perfil.dolorArticular,
          asma: perfil.asma,
          tiroides: perfil.tiroides,
          fuma: perfil.fuma,
          alcohol: perfil.alcohol,
          ejercicio: perfil.ejercicio,
          alergias: perfil.alergias,
          medicamentosActuales: perfil.medicamentosActuales,
          antecedentesFamiliares: perfil.antecedentesFamiliares,
        },
        { merge: true },
      );
      Alert.alert(
        "✅ Guardado",
        "Tu expediente ha sido actualizado correctamente.",
      );
      router.back();
    } catch (e) {
      Alert.alert("Error", "No se pudo guardar la información.");
    } finally {
      setCargando(false);
    }
  };

  if (cargandoDatos) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: "#F0F4F8",
        }}
      >
        <ActivityIndicator size="large" color="#1565C0" />
        <Text style={{ marginTop: 12, color: "#666", fontSize: 16 }}>
          Cargando tu expediente...
        </Text>
      </View>
    );
  }

  const imc = calcularIMC(perfil.peso, perfil.altura);

  return (
    <Animated.View style={[styles.container, { opacity: fadeAnim }]}>
      {/* Header */}
      <View style={styles.header}>
        <Ionicons name="medical" size={36} color="#fff" />
        <Text style={styles.headerTitulo}>Mi Expediente</Text>
        <Text style={styles.headerSub}>Mantén tu información actualizada</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Sección 1: Datos personales */}
        <View style={styles.seccion}>
          <SeccionHeader
            icono="person-outline"
            titulo="Datos Personales"
            subtitulo="Información básica de salud"
          />

          <View style={{ flexDirection: "row", gap: 12 }}>
            <View style={{ flex: 1 }}>
              <Text style={styles.lbl}>Edad</Text>
              <TextInput
                style={styles.input}
                keyboardType="numeric"
                value={perfil.edad}
                onChangeText={(v) => set("edad", v)}
                placeholder="Ej. 70"
                placeholderTextColor="#A0AEC0"
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.lbl}>Peso (kg)</Text>
              <TextInput
                style={styles.input}
                keyboardType="numeric"
                value={perfil.peso}
                onChangeText={(v) => set("peso", v)}
                placeholder="Ej. 68"
                placeholderTextColor="#A0AEC0"
              />
            </View>
          </View>

          <View style={{ flexDirection: "row", gap: 12 }}>
            <View style={{ flex: 1 }}>
              <Text style={styles.lbl}>Altura (cm)</Text>
              <TextInput
                style={styles.input}
                keyboardType="numeric"
                value={perfil.altura}
                onChangeText={(v) => set("altura", v)}
                placeholder="Ej. 165"
                placeholderTextColor="#A0AEC0"
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.lbl}>Tipo de sangre</Text>
              <ChipSelector
                opciones={TIPOS_SANGRE}
                valor={perfil.tipoSangre}
                onChange={(v) => set("tipoSangre", v)}
              />
            </View>
          </View>

          {imc && (
            <View style={styles.imcRow}>
              <View style={styles.imcItem}>
                <Text style={[styles.imcValor, { color: imc.color }]}>
                  {imc.valor}
                </Text>
                <Text style={styles.imcLabel}>IMC</Text>
              </View>
              <View style={styles.imcItem}>
                <Text style={[styles.imcValor, { color: imc.color }]}>
                  {imc.etiqueta}
                </Text>
                <Text style={styles.imcLabel}>Clasificación</Text>
              </View>
            </View>
          )}
        </View>

        {/* Sección 2: Condiciones */}
        <View style={styles.seccion}>
          <SeccionHeader
            icono="fitness-outline"
            titulo="Condiciones Médicas"
            subtitulo="Padecimientos diagnosticados"
          />
          <ToggleSiNo
            label="Diabetes"
            valor={perfil.diabetes}
            onChange={(v) => set("diabetes", v)}
          />
          <ToggleSiNo
            label="Hipertensión"
            valor={perfil.hipertension}
            onChange={(v) => set("hipertension", v)}
          />
          <ToggleSiNo
            label="Problemas cardíacos"
            valor={perfil.cardiaco}
            onChange={(v) => set("cardiaco", v)}
          />
          <ToggleSiNo
            label="Dolor articular / artritis"
            valor={perfil.dolorArticular}
            onChange={(v) => set("dolorArticular", v)}
          />
          <ToggleSiNo
            label="Asma / problemas respiratorios"
            valor={perfil.asma}
            onChange={(v) => set("asma", v)}
          />
          <ToggleSiNo
            label="Problemas de tiroides"
            valor={perfil.tiroides}
            onChange={(v) => set("tiroides", v)}
          />
        </View>

        {/* Sección 3: Hábitos */}
        <View style={styles.seccion}>
          <SeccionHeader
            icono="leaf-outline"
            titulo="Hábitos de Vida"
            subtitulo="Estilo de vida cotidiano"
          />
          <ToggleSiNo
            label="¿Fumas?"
            valor={perfil.fuma}
            onChange={(v) => set("fuma", v)}
          />
          <ToggleSiNo
            label="¿Consumes alcohol?"
            valor={perfil.alcohol}
            onChange={(v) => set("alcohol", v)}
          />
          <Text style={[styles.lbl, { marginTop: 12, marginBottom: 8 }]}>
            Frecuencia de ejercicio
          </Text>
          <ChipSelector
            opciones={FRECUENCIA_EJERCICIO}
            valor={perfil.ejercicio}
            onChange={(v) => set("ejercicio", v)}
          />
        </View>

        {/* Sección 4: Alergias */}
        <View style={styles.seccion}>
          <SeccionHeader
            icono="alert-circle-outline"
            titulo="Alergias y Medicamentos"
            subtitulo="Información crítica para tu atención"
          />
          <Text style={styles.lbl}>Alergias conocidas</Text>
          <TextInput
            style={[styles.input, styles.inputMulti]}
            value={perfil.alergias}
            onChangeText={(v) => set("alergias", v)}
            placeholder="Ej: penicilina, mariscos, látex..."
            placeholderTextColor="#A0AEC0"
            multiline
            numberOfLines={3}
          />
          <Text style={[styles.lbl, { marginTop: 10 }]}>
            Medicamentos actuales
          </Text>
          <TextInput
            style={[styles.input, styles.inputMulti]}
            value={perfil.medicamentosActuales}
            onChangeText={(v) => set("medicamentosActuales", v)}
            placeholder="Ej: metformina 500mg, enalapril..."
            placeholderTextColor="#A0AEC0"
            multiline
            numberOfLines={3}
          />
        </View>

        {/* Sección 5: Antecedentes */}
        <View style={styles.seccion}>
          <SeccionHeader
            icono="people-outline"
            titulo="Antecedentes Familiares"
            subtitulo="Enfermedades hereditarias o relevantes"
          />
          <TextInput
            style={[styles.input, styles.inputMulti]}
            value={perfil.antecedentesFamiliares}
            onChangeText={(v) => set("antecedentesFamiliares", v)}
            placeholder="Ej: diabetes en padre, cáncer de mama en abuela..."
            placeholderTextColor="#A0AEC0"
            multiline
            numberOfLines={4}
          />
        </View>

        {/* Botón guardar */}
        <TouchableOpacity
          style={[styles.btnGuardar, cargando && { opacity: 0.7 }]}
          onPress={guardar}
          disabled={cargando}
          activeOpacity={0.85}
        >
          {cargando ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Ionicons name="save-outline" size={20} color="#fff" />
              <Text style={styles.btnGuardarTxt}>Guardar Expediente</Text>
            </>
          )}
        </TouchableOpacity>

        <View style={{ height: 40 }} />
      </ScrollView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F0F4F8" },

  header: {
    backgroundColor: "#1565C0",
    paddingTop: 56,
    paddingBottom: 28,
    paddingHorizontal: 24,
    alignItems: "center",
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  headerTitulo: {
    fontSize: 28,
    fontWeight: "900",
    color: "#fff",
    marginBottom: 4,
  },
  headerSub: {
    fontSize: 17,
    color: "rgba(255,255,255,0.85)",
    marginTop: 4,
    textAlign: "center",
  },

  scrollContent: { padding: 20, paddingBottom: 50 },

  seccion: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
    borderWidth: 2,
    borderColor: "#E3F0FF",
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 6,
  },
  seccionHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 18,
    paddingBottom: 14,
    borderBottomWidth: 2,
    borderBottomColor: "#E3F0FF",
  },
  seccionIcono: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 14,
    backgroundColor: "#1565C0",
  },
  seccionTitulo: { fontSize: 22, fontWeight: "900", color: "#1A1A2E" },
  seccionSub: { fontSize: 15, color: "#4A4A6A", marginTop: 3 },

  lbl: {
    fontSize: 18,
    fontWeight: "700",
    color: "#1A1A2E",
    marginBottom: 10,
    marginTop: 6,
  },
  input: {
    backgroundColor: "#F0F4F8",
    borderWidth: 2,
    borderColor: "#CBD5E0",
    borderRadius: 14,
    paddingHorizontal: 18,
    paddingVertical: 16,
    fontSize: 20,
    color: "#1A1A2E",
    marginBottom: 16,
  },
  inputMulti: { height: 90, textAlignVertical: "top", paddingTop: 14 },

  imcRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    backgroundColor: "#F0F4F8",
    borderRadius: 16,
    paddingVertical: 18,
    marginBottom: 16,
    borderWidth: 2,
    borderColor: "#E3F0FF",
  },
  imcItem: { alignItems: "center" },
  imcValor: { fontSize: 26, fontWeight: "900" },
  imcLabel: { fontSize: 14, color: "#4A4A6A", marginTop: 4 },
  imcHint: {
    fontSize: 14,
    color: "#4A4A6A",
    textAlign: "center",
    marginBottom: 10,
  },

  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#E3F0FF",
  },
  toggleLabel: { fontSize: 20, color: "#1A1A2E", flex: 1, paddingRight: 10 },
  toggleBtns: { flexDirection: "row", gap: 10 },
  toggleBtn: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: "#CBD5E0",
    backgroundColor: "#F0F4F8",
    minWidth: 60,
    alignItems: "center",
  },
  toggleBtnActivo: { backgroundColor: "#1565C0", borderColor: "#1565C0" },
  toggleTxt: { fontSize: 17, color: "#4A4A6A", fontWeight: "700" },

  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 10,
  },
  chip: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: "#CBD5E0",
    backgroundColor: "#F0F4F8",
  },
  chipActivo: { backgroundColor: "#1565C0", borderColor: "#1565C0" },
  chipTxt: { fontSize: 17, color: "#4A4A6A", fontWeight: "600" },
  chipTxtActivo: { color: "#FFFFFF", fontWeight: "700" },

  btnGuardar: {
    backgroundColor: "#1565C0",
    borderRadius: 18,
    paddingVertical: 22,
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "center",
    gap: 10,
    marginTop: 10,
    marginBottom: 20,
    elevation: 3,
    shadowColor: "#1565C0",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  btnGuardarTxt: {
    color: "#FFFFFF",
    fontWeight: "900",
    fontSize: 22,
    letterSpacing: 0.5,
  },
});
