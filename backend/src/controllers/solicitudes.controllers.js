/* ==========================================================================
   solicitudes.controllers.js - Registro de alumnos con aprobación
   ========================================================================== */

import bcrypt from "bcryptjs";
import { getCursos } from "../models/curso.models.js";
import {
    getCursoPorNombre, buscarDatosEnUso, crearSolicitud, listarSolicitudes, aceptarSolicitud, borrarSolicitud
} from "../models/solicitud.models.js";
import { error500, responder409, responderError } from "./respuestas.js";

const YA_EN_USO = { cuenta: "ya tiene una cuenta", solicitud: "ya tiene una solicitud pendiente" };

/* --- GET /api/auth/cursos   (público: para elegir el curso en el formulario de registro) --- */
export const getCursosRegistro = async (req, res) => {
    try {
        return res.json({ payload: (await getCursos()).map(({ nombre }) => nombre) });
    } catch (error) {
        return error500(res, error, "No se pudieron cargar los cursos");
    }
};

/* --- POST /api/auth/registro   Body: { nombre_completo, dni, curso, correo, telefono, direccion, clave } --- */
export const postRegistro = async (req, res) => {
    try {
        const { clave, curso, ...datos } = req.body;

        // 1. El curso tiene que ser uno de los que ya existen
        const encontrado = await getCursoPorNombre(curso);
        if (!encontrado) {
            const mensaje = "Elegí un curso de la lista.";
            return res.status(400).json({ error: mensaje, campos: { curso: mensaje } });
        }

        // 2. Ni cuenta ni solicitud con ese DNI o correo
        const campos = {};
        (await buscarDatosEnUso(datos.dni, datos.correo)).forEach((otro) => {
            if (otro.dni === datos.dni) campos.dni = `Ese DNI ${YA_EN_USO[otro.origen]}.`;
            if (otro.correo === datos.correo) campos.correo = `Ese correo ${YA_EN_USO[otro.origen]}.`;
        });
        if (Object.keys(campos).length > 0) return responder409(res, campos);

        // 3. Guardar la solicitud con la contraseña como hash bcrypt
        await crearSolicitud({ ...datos, curso_id: encontrado.id, password_hash: await bcrypt.hash(clave, 10) });

        return res.status(201).json({ mensaje: "Solicitud enviada. Vas a poder ingresar cuando la biblioteca la acepte." });
    } catch (error) {
        // Dos envíos al mismo tiempo: el índice UNIQUE frena el segundo
        if (error.code === "ER_DUP_ENTRY") return res.status(409).json({ error: "Ya hay una solicitud con ese DNI o correo." });
        return error500(res, error, "No se pudo enviar la solicitud");
    }
};

/* --- GET /api/solicitudes --- */
export const getSolicitudes = async (req, res) => {
    try {
        return res.json({ payload: await listarSolicitudes() });
    } catch (error) {
        return error500(res, error, "No se pudieron cargar las solicitudes");
    }
};

/* --- POST /api/solicitudes/:id/aceptar --- */
export const postAceptar = async (req, res) => {
    try {
        const nombre = await aceptarSolicitud(req.id);
        return res.status(201).json({ mensaje: `${nombre} ya puede ingresar.` });
    } catch (error) {
        return responderError(res, error, "No se pudo aceptar la solicitud");
    }
};

/* --- DELETE /api/solicitudes/:id --- */
export const deleteSolicitud = async (req, res) => {
    try {
        if (await borrarSolicitud(req.id) === 0) return res.status(404).json({ error: "Esa solicitud ya no existe." });
        return res.json({ mensaje: "Solicitud rechazada." });
    } catch (error) {
        return error500(res, error, "No se pudo rechazar la solicitud");
    }
};
