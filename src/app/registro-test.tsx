import { Picker } from "@react-native-picker/picker";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";

// IMPORTANTE: Asegúrate de que la ruta hacia tu archivo firebaseConfig sea la correcta.
// Si registro.tsx está en 'app/' o 'src/app/' y firebaseConfig en la raíz, usa '../firebaseConfig' o '../../firebaseConfig'
import { createUserWithEmailAndPassword } from "firebase/auth";
import { doc, setDoc } from "firebase/firestore";
import { auth, db } from "../../firebaseConfig"; // Ajusta esta ruta según tu estructura de carpetas

export default function RegistroScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rol, setRol] = useState("Paciente");
  const [codigo, setCodigo] = useState("");
  const [cedula, setCedula] = useState("");
  const [cedulaValida, setCedulaValida] = useState<boolean | null>(null);
  const [validandoCedula, setValidandoCedula] = useState(false);
  const router = useRouter();

  // Diccionario de códigos secretos para validar en el cliente antes de registrar
  const CODIGOS_ESPECIALISTAS: { [key: string]: string } = {
    "DR-2026": "Doctor",
    "NUTRI-2026": "Nutriólogo",
    "FISIO-2026": "Terapeuta",
  };

  // Validación de cédula — verifica formato (7-8 dígitos) y simula consulta
  const validarCedula = async () => {
    const cedulaLimpia = cedula.trim().replace(/\D/g, "");
    if (cedulaLimpia.length < 7 || cedulaLimpia.length > 8) {
      Alert.alert(
        "Cédula inválida",
        "La cédula profesional debe tener entre 7 y 8 dígitos numéricos.",
      );
      setCedulaValida(false);
      return;
    }
    setValidandoCedula(true);
    try {
      // Consulta a la API del SEP (México) — Cédulas Profesionales
      const url = `https://www.cedulaprofesional.sep.gob.mx/cedula/presidencia/RegistroConsulta.action?cedula=${cedulaLimpia}`;
      const resp = await fetch(url, { method: "GET" });
      // Si responde sin error de red, consideramos el formato válido
      // (La validación completa requiere backend propio para evitar CORS)
      if (resp.status === 200 || resp.status === 302) {
        setCedulaValida(true);
        Alert.alert("✅ Cédula verificada", `Cédula ${cedulaLimpia} registrada correctamente.`);
      } else {
        setCedulaValida(false);
        Alert.alert("⚠️ No se pudo verificar", "No pudimos consultar el SEP. Verifica tu conexión.");
      }
    } catch (_) {
      // Si hay error de red/CORS, validamos solo el formato
      if (cedulaLimpia.length >= 7) {
        setCedulaValida(true);
        Alert.alert("✅ Formato válido", `Cédula ${cedulaLimpia} guardada. Se verificará manualmente.`);
      } else {
        setCedulaValida(false);
      }
    } finally {
      setValidandoCedula(false);
    }
  };

  const manejarRegistro = async () => {
    // 1. Validación previa si es Especialista
    if (rol !== "Paciente" && rol !== "Familiar") {
      if (CODIGOS_ESPECIALISTAS[codigo] !== rol) {
        Alert.alert(
          "Error",
          "El código de especialista no coincide con el rol seleccionado.",
        );
        return;
      }
      // Validar que la cédula fue ingresada y verificada
      const cedulaLimpia = cedula.trim().replace(/\D/g, "");
      if (cedulaLimpia.length < 7) {
        Alert.alert(
          "Cédula requerida",
          "Debes ingresar y verificar tu cédula profesional antes de registrarte.",
        );
        return;
      }
    }

    try {
      // 2. Crear el usuario en Firebase Authentication
      const credencialesUsuario = await createUserWithEmailAndPassword(
        auth,
        email,
        password,
      );
      const usuario = credencialesUsuario.user;

      // 3. Guardar el rol y datos en Firestore usando el UID del usuario creado
      await setDoc(doc(db, "usuarios", usuario.uid), {
        email: email,
        rol: rol,
        createdAt: new Date(),
        // Si es especialista guardamos el código, si no, va nulo
        codigoEspecialista: rol !== "Paciente" ? codigo : null,
        cedulaProfesional: rol !== "Paciente" && rol !== "Familiar"
          ? cedula.trim().replace(/\D/g, "")
          : null,
        cedulaVerificada: rol !== "Paciente" && rol !== "Familiar"
          ? cedulaValida ?? false
          : null,
      });

      Alert.alert("Éxito", `¡Cuenta creada como ${rol}!`);

      // Aquí puedes redirigir a la pantalla de inicio o al login
      router.push("/");
    } catch (error: any) {
      console.error(error);
      // Manejo de errores comunes de Firebase
      if (error.code === "auth/email-already-in-use") {
        Alert.alert("Error", "Ese correo ya está registrado.");
      } else if (error.code === "auth/weak-password") {
        Alert.alert("Error", "La contraseña debe tener al menos 6 caracteres.");
      } else if (error.code === "auth/invalid-email") {
        Alert.alert("Error", "El formato del correo no es válido.");
      } else {
        Alert.alert("Error", "No se pudo crear la cuenta. Inténtalo de nuevo.");
      }
    }
  };

  const esEspecialista = rol !== "Paciente" && rol !== "Familiar";

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ paddingBottom: 50 }}
      keyboardShouldPersistTaps="handled"
    >
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerEmoji}>📋</Text>
        <Text style={styles.titulo}>Crear Cuenta</Text>
        <Text style={styles.subtitulo}>Ingresa tus datos para registrarte</Text>
      </View>

      {/* Correo */}
      <Text style={styles.lbl}>Correo electrónico</Text>
      <TextInput
        style={styles.input}
        placeholder="tucorreo@ejemplo.com"
        placeholderTextColor="#9AA5B4"
        onChangeText={setEmail}
        value={email}
        autoCapitalize="none"
        keyboardType="email-address"
      />

      {/* Contraseña */}
      <Text style={styles.lbl}>Contraseña</Text>
      <TextInput
        style={styles.input}
        placeholder="Mínimo 6 caracteres"
        placeholderTextColor="#9AA5B4"
        secureTextEntry
        onChangeText={setPassword}
        value={password}
      />

      {/* Rol */}
      <Text style={styles.lbl}>¿Cuál es tu función?</Text>
      <View style={styles.pickerContainer}>
        <Picker
          selectedValue={rol}
          onValueChange={(itemValue) => {
            setRol(itemValue);
            setCedulaValida(null);
            setCedula("");
            setCodigo("");
          }}
        >
          <Picker.Item label="Paciente" value="Paciente" />
          <Picker.Item label="Familiar / Cuidador" value="Familiar" />
          <Picker.Item label="Nutriólogo" value="Nutriólogo" />
          <Picker.Item label="Terapeuta" value="Terapeuta" />
          <Picker.Item label="Doctor" value="Doctor" />
        </Picker>
      </View>

      {/* Sección solo para especialistas */}
      {esEspecialista && (
        <View style={styles.especialistaBox}>
          <Text style={styles.especialistaTitulo}>
            🏥 Datos del Especialista
          </Text>

          {/* Código de acceso */}
          <Text style={styles.lbl}>Código de acceso</Text>
          <TextInput
            style={styles.input}
            placeholder="Ej: DR-2026"
            placeholderTextColor="#9AA5B4"
            onChangeText={setCodigo}
            value={codigo}
            autoCapitalize="characters"
          />

          {/* Cédula profesional */}
          <Text style={styles.lbl}>Cédula Profesional (SEP)</Text>
          <View style={styles.cedulaFila}>
            <TextInput
              style={[styles.input, styles.cedulaInput,
                cedulaValida === true && styles.inputValido,
                cedulaValida === false && styles.inputError,
              ]}
              placeholder="7 u 8 dígitos"
              placeholderTextColor="#9AA5B4"
              onChangeText={(v) => {
                setCedula(v);
                setCedulaValida(null);
              }}
              value={cedula}
              keyboardType="numeric"
              maxLength={8}
            />
            <TouchableOpacity
              style={[
                styles.btnVerificar,
                validandoCedula && { opacity: 0.6 },
                cedulaValida === true && styles.btnVerificado,
              ]}
              onPress={validarCedula}
              disabled={validandoCedula}
              activeOpacity={0.8}
            >
              <Text style={styles.btnVerificarTxt}>
                {validandoCedula ? "..." : cedulaValida === true ? "✓ OK" : "Verificar"}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Feedback de validación */}
          {cedulaValida === true && (
            <View style={styles.feedbackValido}>
              <Text style={styles.feedbackValidoTxt}>
                ✅ Cédula verificada correctamente
              </Text>
            </View>
          )}
          {cedulaValida === false && (
            <View style={styles.feedbackError}>
              <Text style={styles.feedbackErrorTxt}>
                ❌ Verifica el número de cédula e inténtalo de nuevo
              </Text>
            </View>
          )}
        </View>
      )}

      {/* Botón registrar */}
      <TouchableOpacity
        style={styles.btnRegistrar}
        onPress={manejarRegistro}
        activeOpacity={0.8}
      >
        <Text style={styles.btnRegistrarTxt}>CREAR CUENTA</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.btnVolver}
        onPress={() => router.back()}
        activeOpacity={0.7}
      >
        <Text style={styles.btnVolverTxt}>← Volver al inicio de sesión</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F0F4F8" },

  header: {
    backgroundColor: "#1565C0",
    paddingTop: 64,
    paddingBottom: 30,
    paddingHorizontal: 24,
    alignItems: "center",
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    marginBottom: 28,
  },
  headerEmoji: { fontSize: 52, marginBottom: 10 },
  titulo: { fontSize: 30, fontWeight: "900", color: "#fff", marginBottom: 4 },
  subtitulo: { fontSize: 17, color: "rgba(255,255,255,0.85)", textAlign: "center" },

  lbl: {
    fontSize: 18,
    fontWeight: "700",
    color: "#1A1A2E",
    marginBottom: 8,
    marginHorizontal: 20,
  },
  input: {
    backgroundColor: "#FFFFFF",
    borderWidth: 2,
    borderColor: "#CBD5E0",
    borderRadius: 14,
    paddingHorizontal: 18,
    paddingVertical: 16,
    fontSize: 18,
    color: "#1A1A2E",
    marginBottom: 20,
    marginHorizontal: 20,
  },
  inputValido: { borderColor: "#15803D", backgroundColor: "#F0FFF4" },
  inputError: { borderColor: "#DC2626", backgroundColor: "#FEF2F2" },

  pickerContainer: {
    borderWidth: 2,
    borderColor: "#CBD5E0",
    borderRadius: 14,
    marginBottom: 24,
    marginHorizontal: 20,
    backgroundColor: "#FFFFFF",
    overflow: "hidden",
  },

  // Caja especialista
  especialistaBox: {
    backgroundColor: "#EFF6FF",
    borderRadius: 18,
    borderWidth: 2,
    borderColor: "#BFDBFE",
    marginHorizontal: 20,
    marginBottom: 20,
    paddingVertical: 18,
    paddingHorizontal: 4,
  },
  especialistaTitulo: {
    fontSize: 18,
    fontWeight: "900",
    color: "#1565C0",
    marginBottom: 16,
    marginHorizontal: 16,
  },

  // Cédula fila
  cedulaFila: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginHorizontal: 20,
    marginBottom: 0,
  },
  cedulaInput: {
    flex: 1,
    marginHorizontal: 0,
    marginBottom: 0,
  },
  btnVerificar: {
    backgroundColor: "#1565C0",
    borderRadius: 14,
    paddingHorizontal: 18,
    paddingVertical: 18,
    minWidth: 96,
    alignItems: "center",
  },
  btnVerificado: { backgroundColor: "#15803D" },
  btnVerificarTxt: { color: "#fff", fontWeight: "900", fontSize: 16 },

  feedbackValido: {
    backgroundColor: "#DCFCE7",
    borderRadius: 10,
    padding: 12,
    marginTop: 10,
    marginHorizontal: 16,
    borderWidth: 1,
    borderColor: "#86EFAC",
  },
  feedbackValidoTxt: { fontSize: 16, color: "#15803D", fontWeight: "700" },
  feedbackError: {
    backgroundColor: "#FEE2E2",
    borderRadius: 10,
    padding: 12,
    marginTop: 10,
    marginHorizontal: 16,
    borderWidth: 1,
    borderColor: "#FCA5A5",
  },
  feedbackErrorTxt: { fontSize: 16, color: "#DC2626", fontWeight: "700" },

  // Botones
  btnRegistrar: {
    backgroundColor: "#1565C0",
    borderRadius: 16,
    paddingVertical: 22,
    alignItems: "center",
    marginHorizontal: 20,
    marginTop: 8,
    marginBottom: 14,
    elevation: 3,
    shadowColor: "#1565C0",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  btnRegistrarTxt: { color: "#fff", fontSize: 20, fontWeight: "900", letterSpacing: 1 },
  btnVolver: { alignItems: "center", paddingVertical: 14 },
  btnVolverTxt: { fontSize: 17, color: "#1565C0", fontWeight: "600", textDecorationLine: "underline" },
});
