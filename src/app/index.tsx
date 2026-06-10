import { useRouter } from "expo-router";
import { useState } from "react";
import {
  Alert,
  Button,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

// Importamos la configuración y las funciones de Firebase
import { signInWithEmailAndPassword } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "../../firebaseConfig";

export default function LoginScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const router = useRouter();

  const manejarLogin = async () => {
    // 1. .trim() corta cualquier espacio invisible que el teclado haya metido al final
    const emailLimpio = email.trim();

    if (!emailLimpio || !password) {
      Alert.alert("Error", "Por favor ingresa tu correo y contraseña.");
      return;
    }

    try {
      console.log("👀 PASO 1: Intentando entrar con el correo:", emailLimpio);

      const credenciales = await signInWithEmailAndPassword(
        auth,
        emailLimpio,
        password,
      );
      const usuario = credenciales.user;

      console.log(
        "✅ PASO 2: Contraseña correcta. UID de Firebase:",
        usuario.uid,
      );

      // 2. Ir a buscar qué rol tiene en la base de datos (Firestore)
      const docRef = doc(db, "usuarios", usuario.uid);
      const docSnap = await getDoc(docRef);

      console.log("🔍 PASO 3: Búsqueda en la base de datos terminada.");

      if (docSnap.exists()) {
        const datosUsuario = docSnap.data();
        const rol = datosUsuario.rol;

        console.log("⭐ PASO 4: Rol encontrado:", rol);

        if (rol === "Paciente") {
          console.log("🚀 PASO 5: Navegando a la pantalla del paciente...");
          router.replace("/paciente");
        } else if (rol === "Familiar") {
          console.log("🚀 PASO 5: Navegando a la pantalla del familiar...");
          router.replace("/familiar" as any);
        } else {
          console.log("🚀 PASO 5: Navegando a la pantalla del especialista...");
          router.replace("/especialista" as any);
        }
      } else {
        console.log("❌ ERROR: El usuario existe pero no tiene rol guardado.");
        Alert.alert("Error", "No se encontraron los datos de este usuario.");
      }
    } catch (error: any) {
      // Aquí forzamos que la terminal nos grite el error real
      console.log("🚨 ¡ERROR DETECTADO EN EL CATCH! Código:", error.code);

      if (error.code === "auth/invalid-credential") {
        Alert.alert(
          "Error",
          "Revisa bien: o el correo o la contraseña no coinciden.",
        );
      } else if (error.code === "auth/too-many-requests") {
        Alert.alert(
          "Bloqueo de seguridad",
          "Demasiados intentos fallidos. Deja descansar la app 2 minutos.",
        );
      } else {
        Alert.alert(
          "Error técnico",
          "Hubo un problema al iniciar sesión. Revisa tu conexión.",
        );
      }
    }
  };

  return (
    <View style={styles.container}>
      {/* Logo / ícono superior */}
      <View style={styles.logoWrap}>
        <Text style={styles.logoEmoji}>🏥</Text>
      </View>

      <Text style={styles.titulo}>Bienvenido</Text>
      <Text style={styles.subtitulo}>Ingresa tus datos para continuar</Text>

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

      <Text style={styles.lbl}>Contraseña</Text>
      <TextInput
        style={styles.input}
        placeholder="Tu contraseña"
        placeholderTextColor="#9AA5B4"
        secureTextEntry
        onChangeText={setPassword}
        value={password}
      />

      <TouchableOpacity style={styles.btnEntrar} onPress={manejarLogin} activeOpacity={0.8}>
        <Text style={styles.btnEntrarTxt}>ENTRAR</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.btnRegistro} onPress={() => router.push("/registro-test")}>
        <Text style={styles.btnRegistroTxt}>¿No tienes cuenta? Regístrate aquí</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    backgroundColor: "#F0F4F8",
    paddingHorizontal: 28,
    paddingVertical: 40,
  },
  logoWrap: {
    alignItems: "center",
    marginBottom: 20,
  },
  logoEmoji: {
    fontSize: 72,
  },
  titulo: {
    fontSize: 34,
    fontWeight: "900",
    textAlign: "center",
    color: "#1A1A2E",
    marginBottom: 8,
  },
  subtitulo: {
    fontSize: 20,
    textAlign: "center",
    color: "#4A4A6A",
    marginBottom: 36,
    lineHeight: 28,
  },
  lbl: {
    fontSize: 18,
    fontWeight: "700",
    color: "#1A1A2E",
    marginBottom: 8,
  },
  input: {
    backgroundColor: "#FFFFFF",
    borderWidth: 2,
    borderColor: "#CBD5E0",
    borderRadius: 16,
    paddingHorizontal: 20,
    paddingVertical: 18,
    fontSize: 20,
    color: "#1A1A2E",
    marginBottom: 24,
  },
  btnEntrar: {
    backgroundColor: "#1565C0",
    borderRadius: 16,
    paddingVertical: 22,
    alignItems: "center",
    marginTop: 8,
    marginBottom: 16,
    elevation: 3,
    shadowColor: "#1565C0",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  btnEntrarTxt: {
    color: "#FFFFFF",
    fontSize: 22,
    fontWeight: "900",
    letterSpacing: 1,
  },
  btnRegistro: {
    paddingVertical: 16,
    alignItems: "center",
  },
  btnRegistroTxt: {
    color: "#1565C0",
    fontSize: 18,
    fontWeight: "600",
    textDecorationLine: "underline",
  },
});