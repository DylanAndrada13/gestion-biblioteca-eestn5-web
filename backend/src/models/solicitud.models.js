/* ==========================================================================
   solicitud.models.js - Solicitudes de registro de alumnos
   El alumno pide la cuenta; la administración la acepta o la rechaza.
   ========================================================================== */

import connection, { conTransaccion } from "../database/db.js";
import { noExiste, conflicto } from "./errores.models.js";

export const getCursoPorNombre = async (nombre) => {
    const [rows] = await connection.query("SELECT id FROM cursos WHERE nombre = ?", [nombre]);
    return rows[0];
};

// ¿El DNI o el correo ya son de una cuenta o de otra solicitud?
export const buscarDatosEnUso = async (dni, correo) => {
    const sql = `SELECT dni, correo, 'cuenta' AS origen FROM usuarios WHERE dni = ? OR correo = ?
                 UNION ALL
                 SELECT dni, correo, 'solicitud' AS origen FROM solicitudes_registro WHERE dni = ? OR correo = ?`;
    const [rows] = await connection.query(sql, [dni, correo, dni, correo]);
    return rows;
};

export const crearSolicitud = async ({ dni, nombre_completo, curso_id, correo, telefono, direccion, password_hash }) => {
    const sql = `INSERT INTO solicitudes_registro (dni, nombre_completo, curso_id, correo, telefono, direccion, password_hash)
                 VALUES (?, ?, ?, ?, ?, ?, ?)`;
    const [resultado] = await connection.query(sql,
        [dni, nombre_completo, curso_id, correo, telefono, direccion, password_hash]);
    return resultado.insertId;
};

// Las más viejas primero (NUNCA se manda el password_hash)
export const listarSolicitudes = async () => {
    const sql = `SELECT s.id, s.dni, s.nombre_completo, c.nombre AS curso, s.correo, s.telefono, s.direccion, s.fecha_solicitud
                 FROM solicitudes_registro s JOIN cursos c ON c.id = s.curso_id
                 ORDER BY s.fecha_solicitud, s.id`;
    const [rows] = await connection.query(sql);
    return rows;
};

// Para avisar en el login que la cuenta todavía está esperando
export const getSolicitudPorDni = async (dni) => {
    const [rows] = await connection.query("SELECT password_hash FROM solicitudes_registro WHERE dni = ?", [dni]);
    return rows[0];
};

// Aceptar = crear el usuario (rol alumno) y borrar la solicitud: las dos cosas o ninguna
export const aceptarSolicitud = (id) => conTransaccion(async (conexion) => {
    const [[solicitud]] = await conexion.query("SELECT * FROM solicitudes_registro WHERE id = ? FOR UPDATE", [id]);
    if (!solicitud) throw noExiste("Esa solicitud ya no existe (quizás ya se respondió).");

    const { dni, nombre_completo, curso_id, correo, telefono, direccion, password_hash } = solicitud;
    const [repetidos] = await conexion.query("SELECT id FROM usuarios WHERE dni = ? OR correo = ?", [dni, correo]);
    if (repetidos.length > 0) throw conflicto("Ya hay un usuario con ese DNI o correo. Rechazá la solicitud.");

    await conexion.query(
        `INSERT INTO usuarios (dni, nombre_completo, curso_id, correo, telefono, direccion, password_hash, rol_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, (SELECT id FROM roles WHERE nombre = 'alumno'))`,
        [dni, nombre_completo, curso_id, correo, telefono, direccion, password_hash]);
    await conexion.query("DELETE FROM solicitudes_registro WHERE id = ?", [id]);
    return nombre_completo;
});

// Rechazar = borrar la solicitud (el alumno puede volver a pedirla)
export const borrarSolicitud = async (id) => {
    const [resultado] = await connection.query("DELETE FROM solicitudes_registro WHERE id = ?", [id]);
    return resultado.affectedRows;
};
