import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { collection, getDocs, query, where } from "firebase/firestore";
import { useEffect, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    FlatList,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { db } from "../../firebaseConfig";

interface Paciente {
  id: string;
  email: string;
  edad?: number; // Usaremos esto para saber si llenó el perfil
}

export default function EspecialistaDashboard() {
  const [pacientes, setPacientes] = useState<Paciente[]>([]);
  const [cargando, setCargando] = useState(true);
  const router = useRouter();

  const obtenerPacientes = async () => {
    try {
      setCargando(true);
      const q = query(
        collection(db, "usuarios"),
        where("rol", "==", "Paciente"),
      );
      const querySnapshot = await getDocs(q);
      const lista: Paciente[] = [];
      querySnapshot.forEach((doc) => {
        lista.push({ id: doc.id, ...doc.data() } as Paciente);
      });
      setPacientes(lista);
    } catch (error) {
      Alert.alert("Error", "No se pudo cargar la lista.");
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    obtenerPacientes();
  }, []);

  if (cargando)
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#208AEF" />
      </View>
    );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.titulo}>Panel de Especialista</Text>
        <Text style={styles.subtitulo}>Pacientes registrados</Text>
      </View>

      <FlatList
        data={pacientes}
        keyExtractor={(item) => item.id}
        onRefresh={obtenerPacientes}
        refreshing={cargando}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.tarjetaPaciente}
            onPress={() => {
              router.push({
                pathname: "/detalle-paciente",
                params: { id: item.id },
              } as any);
            }}
          >
            <View style={styles.infoContainer}>
              <Ionicons name="person-circle" size={50} color="#666" />
              <View style={styles.textosPaciente}>
                <Text style={styles.emailText}>{item.email}</Text>
                {/* VALIDACIÓN DIRECTA POR EDAD */}
                {item.edad ? (
                  <Text style={styles.tagCompleto}>Expediente Lleno</Text>
                ) : (
                  <Text style={styles.tagIncompleto}>Sin Perfil Médico</Text>
                )}
              </View>
            </View>
            <Ionicons name="chevron-forward" size={24} color="#ccc" />
          </TouchableOpacity>
        )}
      />

      <TouchableOpacity
        style={styles.botonSalir}
        onPress={() => router.replace("/")}
      >
        <Text style={styles.textoSalir}>Cerrar Sesión</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff", padding: 20 },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  header: { marginTop: 40, marginBottom: 20 },
  titulo: { fontSize: 26, fontWeight: "bold" },
  subtitulo: { color: "#666" },
  tarjetaPaciente: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 15,
    backgroundColor: "#f8f9fa",
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#e9ecef",
  },
  infoContainer: { flexDirection: "row", alignItems: "center" },
  textosPaciente: { marginLeft: 12 },
  emailText: { fontSize: 16, fontWeight: "bold" },
  tagCompleto: { fontSize: 13, color: "#28a745", fontWeight: "600" },
  tagIncompleto: { fontSize: 13, color: "#dc3545", fontWeight: "600" },
  botonSalir: {
    marginTop: 15,
    padding: 15,
    borderWidth: 1,
    borderColor: "#dc3545",
    borderRadius: 10,
    alignItems: "center",
  },
  textoSalir: { color: "#dc3545", fontWeight: "bold" },
});
