/* ==========================================================================
   MÓDULO: solicitudes.js - Aceptar o rechazar registros (usuarios.html)
   GET /api/solicitudes · POST /api/solicitudes/:id/aceptar · DELETE /api/solicitudes/:id
   ========================================================================== */

import { listarSolicitudes, aceptarSolicitud, rechazarSolicitud } from "./api.js";
import { escapar, fechaCorta, mostrarAviso, crearFilaMensajeHTML } from "./ui.js";

// 🎯 1. Nodos del DOM
const panel  = document.querySelector("#panelSolicitudes");
const cuerpo = document.querySelector("#cuerpoSolicitudes");

// 🎨 2. Plantilla de una fila
const crearFilaHTML = ({ id, nombre_completo, correo, dni, curso, telefono, direccion, fecha_solicitud }) => `
    <tr>
        <td><div class="usuario-identidad"><div><strong>${escapar(nombre_completo)}</strong><small>${escapar(correo)}</small></div></div></td>
        <td>${escapar(dni)}</td>
        <td>${escapar(curso)}</td>
        <td>${escapar(telefono)}</td>
        <td>${escapar(direccion)}</td>
        <td>${fechaCorta(fecha_solicitud)}</td>
        <td>
            <div class="acciones-solicitud">
                <button type="button" class="boton-principal" data-aceptar="${id}">Aceptar</button>
                <button type="button" class="boton-secundario" data-rechazar="${id}" data-nombre="${escapar(nombre_completo)}">Rechazar</button>
            </div>
        </td>
    </tr>`;

// 🌐 3. Carga de datos
async function cargarSolicitudes() {
    try {
        const { payload } = await listarSolicitudes();
        panel.hidden = payload.length === 0;
        cuerpo.innerHTML = payload.map(crearFilaHTML).join("");
    } catch (error) {
        panel.hidden = false;
        cuerpo.innerHTML = crearFilaMensajeHTML(error.status ? error.message : "No hay conexión con el servidor.", 7);
    }
}

// 🖱️ 4. Aceptar / rechazar (delegación en la tabla)
cuerpo.addEventListener("click", async (evento) => {
    const boton = evento.target.closest("[data-aceptar], [data-rechazar]");
    if (!boton) return;

    const { aceptar, rechazar, nombre } = boton.dataset;
    if (rechazar && !window.confirm(`¿Rechazar la solicitud de ${nombre}?`)) return;
    boton.disabled = true;

    try {
        const { mensaje } = await (aceptar ? aceptarSolicitud(aceptar) : rechazarSolicitud(rechazar));
        mostrarAviso(mensaje);
        if (aceptar) document.dispatchEvent(new Event("usuarios-actualizados"));   // recarga la tabla de usuarios
    } catch (error) {
        mostrarAviso(error.message, true);
    }

    cargarSolicitudes();
});

// 🚀 5. Inicialización
cargarSolicitudes();
