/* ==========================================================================
   MÓDULO: tema.js - Modo claro / oscuro (script común en el <head>)
   Va antes de los estilos para que la página aparezca con el tema elegido.
   El claro se activa con la clase "modo-claro" en <html>.
   - Panel del administrador: oscuro por defecto.
   - App BiblioKennedy: <html data-tema-defecto="claro"> → claro por defecto.
   ========================================================================== */

const TEMA_KEY = "biblioteca_tema";
const raiz = document.documentElement;

// 1. Aplicar el tema guardado ya mismo (o el de la página si nunca se eligió)
const guardado = localStorage.getItem(TEMA_KEY);
raiz.classList.toggle("modo-claro", (guardado ?? raiz.dataset.temaDefecto) === "claro");

// 2. Los switches dicen si están activos (lectores de pantalla).
//    data-cambiar-tema="oscuro" → el switch está prendido en modo oscuro.
function actualizarSwitches() {
    const claro = raiz.classList.contains("modo-claro");
    document.querySelectorAll("[data-cambiar-tema]").forEach((boton) => {
        boton.setAttribute("aria-checked", boton.dataset.cambiarTema === "oscuro" ? !claro : claro);
    });
}

// 3. Delegación: clic en cualquier switch de Apariencia → alterna el tema y lo guarda
document.addEventListener("click", (evento) => {
    if (!evento.target.closest("[data-cambiar-tema]")) return;

    const claro = raiz.classList.toggle("modo-claro");
    localStorage.setItem(TEMA_KEY, claro ? "claro" : "oscuro");
    actualizarSwitches();
});

document.addEventListener("DOMContentLoaded", actualizarSwitches);
