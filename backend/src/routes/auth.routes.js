/* ==========================================================================
   auth.routes.js - Rutas de autenticación  (/api/auth)
   ========================================================================== */

import express from "express";
import { postLogin, getPerfil } from "../controllers/auth.controllers.js";
import { verificarSesion } from "../middlewares/auth.middleware.js";
import { validarLogin } from "../middlewares/validaciones.middleware.js";
import { limitarIntentos, limitarSolicitudes } from "../middlewares/limiteIntentos.middleware.js";
import { getCursosRegistro, postRegistro } from "../controllers/solicitudes.controllers.js";
import { validarRegistro } from "../middlewares/formularios.middleware.js";

const router = express.Router();

router.post("/login", limitarIntentos, validarLogin, postLogin);   // POST /api/auth/login
router.get("/perfil", verificarSesion, getPerfil);                 // GET  /api/auth/perfil (cualquier rol)
router.get("/cursos", getCursosRegistro);                                   // GET  /api/auth/cursos (público)
router.post("/registro", limitarSolicitudes, validarRegistro, postRegistro); // POST /api/auth/registro (público)

export default router;
