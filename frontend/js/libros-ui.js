/* ==========================================================================
   MÓDULO: libros-ui.js - Plantillas HTML del catálogo · Grupo 6
   Las usa catalogo.html (alumnos y docentes).
   ========================================================================== */

import { escapar } from "./ui.js";

/* --- Estado del libro según su stock → [texto, clase de color] (texto + color, nunca solo color) --- */
export function estadoLibro({ ejemplares_totales, ejemplares_disponibles, stock_reservable }) {
    if (ejemplares_totales === 0) return ["Sin ejemplares", "gris"];
    if (stock_reservable > 0) return ["Disponible", "verde"];
    if (ejemplares_disponibles > 0) return ["Reservado", "ambar"];   // está en el estante, pero ya lo separó alguien
    return ["Prestado", "azul"];
}

/* --- Opciones de las categorías para todos los <select data-categorias> de la página --- */
export function llenarCategorias(categorias) {
    const opciones = categorias.map(({ id, nombre }) => `<option value="${id}">${escapar(nombre)}</option>`).join("");
    document.querySelectorAll("[data-categorias]").forEach((select) => {
        select.querySelectorAll("option:not(:first-child)").forEach((opcion) => opcion.remove());
        select.insertAdjacentHTML("beforeend", opciones);
    });
}

/* --- Fila de la tabla del administrador (las acciones van con data-accion + data-id: delegación) --- */
export function crearFilaLibroHTML(libro) {
    const [texto, clase] = estadoLibro(libro);
    const reservados = libro.cantidad_reservada > 0 ? `<small>${libro.cantidad_reservada} reservado/s</small>` : "";
    const portada = libro.portada_url ? `<img src="${escapar(libro.portada_url)}" alt="" loading="lazy">` : `<i data-lucide="book"></i>`;

    return `
        <tr>
            <td>
                <div class="libro-identidad">
                    <div class="libro-portada">${portada}</div>
                    <div><strong>${escapar(libro.titulo)}</strong><small>${escapar(libro.autores ?? "Sin autor")}</small></div>
                </div>
            </td>
            <td>${escapar(libro.isbn ?? "—")}</td>
            <td>${escapar(libro.categoria)}</td>
            <td>${libro.anio ?? "—"}</td>
            <td><span class="stock-libro">${libro.ejemplares_disponibles} / ${libro.ejemplares_totales}</span>${reservados}</td>
            <td><span class="etiqueta ${clase}">${texto}</span></td>
            <td>
                <div class="acciones-fila">
                    <button type="button" class="boton-icono" data-accion="editar" data-id="${libro.id}" title="Editar libro" aria-label="Editar ${escapar(libro.titulo)}"><i data-lucide="pencil"></i></button>
                    <button type="button" class="boton-icono" data-accion="stock" data-id="${libro.id}" title="Actualizar stock" aria-label="Actualizar stock de ${escapar(libro.titulo)}"><i data-lucide="layers"></i></button>
                    <button type="button" class="boton-icono peligro" data-accion="baja" data-id="${libro.id}" title="Dar de baja" aria-label="Dar de baja ${escapar(libro.titulo)}"><i data-lucide="trash-2"></i></button>
                </div>
            </td>
        </tr>`;
}

// Color de la tapa dibujada: siempre el mismo para el mismo libro
const TONOS = 6;
export const claseTono = (libro) => `tono-${libro.id % TONOS}`;

/* --- Tapa del libro: dibujada con título y autor; la foto (si hay) va encima --- */
export function crearTapaHTML(libro, { carga = "lazy" } = {}) {
    const portada = libro.portada_url
        ? `<img src="${escapar(libro.portada_url)}" alt="" loading="${carga}" referrerpolicy="no-referrer" onerror="this.remove()">`
        : "";
    return `
        <div class="tapa ${claseTono(libro)}" aria-hidden="true">
            <strong>${escapar(libro.titulo)}</strong>
            <span>${escapar(libro.autores ?? "Sin autor")}</span>
            ${portada}
        </div>`;
}

/* --- Tarjeta del catálogo: toda la tarjeta lleva a la ficha del libro (libro.html?id=) --- */
export function crearTarjetaLibroHTML(libro) {
    const [texto, clase] = estadoLibro(libro);
    const autores = escapar(libro.autores ?? "Sin autor");

    return `
        <a class="libro-tarjeta" href="libro.html?id=${libro.id}" aria-label="${escapar(libro.titulo)}, de ${autores}. ${texto}">
            ${crearTapaHTML(libro)}
            <div>
                <h3>${escapar(libro.titulo)}</h3>
                <p>${autores}</p>
                <span class="disponibilidad ${clase}">${texto}</span>
            </div>
        </a>`;
}
