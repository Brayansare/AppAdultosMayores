const express = require("express");
const app = express();
app.use(express.json());

// Estos son los códigos que definiste para cada rol.
// Puedes cambiarlos por los que tú quieras.
const CODIGOS_ESPECIALISTAS = {
  "DR-2026": "Doctor",
  "NUTRI-2026": "Nutriólogo",
  "FISIO-2026": "Terapeuta",
};

app.post("/api/registro", (req, res) => {
  const { email, password, rol, codigoEspecialista } = req.body;

  console.log("Intento de registro:", { email, rol, codigoEspecialista });

  // 1. Lógica para Especialistas
  if (rol !== "Paciente") {
    // Verificamos si el código enviado coincide con el rol seleccionado
    if (CODIGOS_ESPECIALISTAS[codigoEspecialista] !== rol) {
      return res
        .status(403)
        .json({
          error: "Código de especialista inválido o no corresponde al rol",
        });
    }
  }

  // 2. Si es Paciente (o pasó la validación del especialista), procedemos
  // AQUI VA TU LÓGICA DE GUARDAR EN LA BASE DE DATOS (MongoDB, MySQL, etc.)

  console.log(`Usuario ${email} registrado como ${rol} exitosamente.`);

  return res.status(200).json({ message: "Usuario registrado correctamente" });
});

app.listen(3000, "0.0.0.0", () => {
  console.log("Servidor corriendo en el puerto 3000");
});
