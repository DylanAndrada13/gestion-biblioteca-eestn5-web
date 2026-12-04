/* ==========================================================================
   MÓDULO: registro.js - Solicitud de cuenta de un alumno (registro.html)
   POST /api/auth/registro → queda pendiente hasta que la acepta la administración.
   ========================================================================== */

import { obtenerCursosRegistro, solicitarRegistro } from "./api.js";
import { escapar, marcarCampos } from "./ui.js";

// 🎯 1. Nodos del DOM
const formulario = document.querySelector("#formularioRegistro");
const campoCurso = document.querySelector("#curso");
const boton      = document.querySelector("#botonRegistro");
const alerta     = document.querySelector("#alertaRegistro");
const enviado    = document.querySelector("#registroEnviado");

// 🎨 2. Funciones de UI
function mostrarError(mensaje) {
    document.querySelector("#textoAlerta").textContent = mensaje;
    alerta.hidden = false;
    alerta.scrollIntoView({ block: "nearest" });
}

const mensajeDe = (error) => (error.status ? error.message : "No hay conexión con el servidor. Probá de nuevo.");

// 🌐 3. Cursos para el desplegable (GET /api/auth/cursos)
async function cargarCursos() {
    try {
        const { payload } = await obtenerCursosRegistro();
        campoCurso.innerHTML = `<option value="">Elegí tu curso</option>`
            + payload.map((nombre) => `<option value="${escapar(nombre)}">${escapar(nombre)}</option>`).join("");
    } catch (error) {
        campoCurso.innerHTML = `<option value="">No se pudieron cargar</option>`;
        mostrarError(mensajeDe(error));
    }
}

// 🖱️ 4. Enviar la solicitud
formulario.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    alerta.hidden = true;
    marcarCampos(formulario);
    boton.disabled = true;

    try {
        const { mensaje } = await solicitarRegistro(Object.fromEntries(new FormData(formulario)));
        formulario.hidden = true;
        enviado.textContent = mensaje;
        enviado.hidden = false;
    } catch (error) {
        marcarCampos(formulario, error.campos);
        mostrarError(mensajeDe(error));
    } finally {
        boton.disabled = false;
    }
});

// 🚀 5. Inicialización
cargarCursos();
