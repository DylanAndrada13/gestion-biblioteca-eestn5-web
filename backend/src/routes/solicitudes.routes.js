/* ==========================================================================
   solicitudes.routes.js - Solicitudes de registro  (/api/solicitudes)
   El alumno las envía por /api/auth/registro; acá las responde la administración.
   ========================================================================== */

import express from "express";
import { getSolicitudes, postAceptar, deleteSolicitud } from "../controllers/solicitudes.controllers.js";
import { verificarAdmin } from "../middlewares/auth.middleware.js";
import { validarID } from "../middlewares/validaciones.middleware.js";

const router = express.Router();

router.use(verificarAdmin);                                   // todas piden sesión de administrador

router.get("/", getSolicitudes);                              // pendientes
router.post("/:id/aceptar", validarID, postAceptar);          // crea el usuario
router.delete("/:id", validarID, deleteSolicitud);            // rechaza

export default router;
