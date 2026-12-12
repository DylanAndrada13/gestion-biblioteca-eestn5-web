/* ==========================================================================
   MÓDULO: catalogo.js - Catálogo para alumnos y docentes (catalogo.html) · Grupo 6
   - Libros ...... GET /api/libros            (una sola carga)
   - Categorías .. GET /api/libros/categorias (chips de género)
   El buscador filtra EN VIVO sobre la lista ya cargada (HOF .filter):
   título o autor + género + autor + "solo disponibles" (filtros combinados).
   Cada tarjeta abre la ficha del libro (libro.html?id=...), donde se reserva.
   ========================================================================== */

import { listarLibros, obtenerCategorias, obtenerPerfilAlumno } from "./api.js";
import { escapar } from "./ui.js";
import { crearTarjetaLibroHTML } from "./libros-ui.js";

// 🎯 1. Nodos del DOM
const $ = (selector) => document.querySelector(selector);
const formularioFiltros = $("#formularioFiltros");
const grilla = $("#grillaLibros");
const chips = $("#chipsCategorias");

// 🧠 2. Estado
const POR_TANDA = 24;          // no se dibuja todo el catálogo de una
let libros = [];
let cantidadVisible = POR_TANDA;

// Texto sin tildes ni mayúsculas: "Física" encuentra "fisica"
const normalizar = (texto) => String(texto ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

// Filtros que llegan en la dirección: catalogo.html?categoria=3 (desde la ficha del libro)
const parametros = new URLSearchParams(location.search);

// 🎨 3. Funciones de UI
function mostrarLibros() {
    const { texto, autor, categoria, disponibles } = Object.fromEntries(new FormData(formularioFiltros));
    const buscado = normalizar(texto);

    const filtrados = libros.filter((l) =>
        normalizar(`${l.titulo} ${l.autores}`).includes(buscado)
        && (!autor || l.autores === autor)
        && (categoria === "0" || l.categoria_id === Number(categoria))
        && (!disponibles || l.stock_reservable > 0));

    grilla.innerHTML = filtrados.length
        ? filtrados.slice(0, cantidadVisible).map(crearTarjetaLibroHTML).join("")
        : `<div class="estado-vacio"><strong>Sin resultados</strong>Probá con otro título, autor o género.</div>`;

    const disponiblesAhora = filtrados.filter((l) => l.stock_reservable > 0).length;
    $("#textoResultado").textContent = filtrados.length
        ? `${filtrados.length} ${filtrados.length === 1 ? "libro" : "libros"}, ${disponiblesAhora} para reservar ahora`
        : "";
    $("#textoMostrados").textContent = filtrados.length > cantidadVisible
        ? `Mostrando ${cantidadVisible} de ${filtrados.length}`
        : "";
    $("#botonMas").hidden = filtrados.length <= cantidadVisible;
}

// Chips de género (radios): "Todos" ya está en el HTML
function llenarCategorias(categorias) {
    chips.insertAdjacentHTML("beforeend", categorias.map(({ id, nombre }) => `
        <label class="chip"><input type="radio" name="categoria" value="${id}"><span>${escapar(nombre)}</span></label>`).join(""));

    const pedida = chips.querySelector(`input[value="${Number(parametros.get("categoria"))}"]`);
    if (pedida) {
        pedida.checked = true;
        pedida.closest(".chip").scrollIntoView({ inline: "center", block: "nearest" });
    }
}

// Opciones del filtro por autor, a partir de los libros cargados
function llenarAutores() {
    const autores = [...new Set(libros.map((l) => l.autores).filter(Boolean))].sort((a, b) => a.localeCompare(b, "es"));
    $("#filtroAutor").insertAdjacentHTML("beforeend",
        autores.map((autor) => `<option value="${escapar(autor)}">${escapar(autor)}</option>`).join(""));
}

// 🌐 4. Carga de datos
async function avisarSiNoPuedeReservar() {
    try {
        const { payload } = await obtenerPerfilAlumno();
        if (payload && !payload.puede_pedir) {
            $("#bannerSancion").hidden = false;
            $("#bannerTitulo").textContent = `Tu cuenta está ${String(payload.condicion || "suspendida")}`;
            window.lucide?.createIcons();
        }
    } catch {
        // Sin perfil de alumno (por ejemplo, un docente): no se muestra el aviso
    }
}

async function cargarCatalogo() {
    try {
        const [catalogo, categorias] = await Promise.all([listarLibros(), obtenerCategorias()]);
        libros = catalogo.payload;
        llenarCategorias(categorias.payload);
        llenarAutores();
        mostrarLibros();
    } catch (error) {
        grilla.innerHTML = `<div class="estado-vacio"><strong>No se pudo cargar el catálogo</strong>${escapar(error.status ? error.message : "Revisá tu conexión a internet y volvé a intentar.")}</div>`;
    }
}

// 🖱️ 5. Eventos
formularioFiltros.addEventListener("input", () => {            // en vivo, sin botón "Buscar"
    cantidadVisible = POR_TANDA;
    mostrarLibros();
});
formularioFiltros.addEventListener("submit", (evento) => evento.preventDefault());

$("#botonMas").addEventListener("click", () => {
    cantidadVisible += POR_TANDA;
    mostrarLibros();
});

// 🚀 6. Inicialización
cargarCatalogo();
avisarSiNoPuedeReservar();
