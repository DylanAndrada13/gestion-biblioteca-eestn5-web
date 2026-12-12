/* ==========================================================================
   MÓDULO: libro.js - Ficha de un libro (libro.html?id=...) · Grupo 6
   - Libro ............ GET /api/libros/:id   (datos, stock y descripción)
   - Relacionados ..... GET /api/libros       (mismo género)
   - ¿Puede reservar? . GET /api/mis-pedidos/perfil
   - Reservar ......... POST /api/mis-pedidos
   Si el libro no tiene descripción cargada, se busca una en Google Books
   (o en Open Library si Google no responde)
   por ISBN (solo se envía el ISBN, ningún dato del alumno).
   ========================================================================== */

import { obtenerLibro, listarLibros, obtenerPerfilAlumno, solicitarReserva } from "./api.js";
import { escapar, mostrarAviso, activarCierreDialogos } from "./ui.js";
import { estadoLibro, crearTapaHTML, claseTono, crearTarjetaLibroHTML } from "./libros-ui.js";

// 🎯 1. Nodos del DOM
const $ = (selector) => document.querySelector(selector);
const botonReservar = $("#botonReservar");
const dialogo = $("#dialogoReserva");
const formulario = $("#formularioReserva");
const campoFecha = $("#reservaFecha");
const botonConfirmar = $("#btnConfirmarReserva");
const descripcion = $("#fichaDescripcion");
const botonLeerMas = $("#botonLeerMas");

// 🧠 2. Estado
const id = Number(new URLSearchParams(location.search).get("id"));
let libro = null;
let puedePedir = true;
let extra = {};                 // datos de Google Books: páginas, idioma, descripción

const IDIOMAS = { es: "Español", en: "Inglés", pt: "Portugués", fr: "Francés", it: "Italiano", de: "Alemán" };

const fechaISO = (fecha) => fecha.toISOString().slice(0, 10);
const enDias = (dias) => { const f = new Date(); f.setDate(f.getDate() + dias); return f; };
const normalizar = (texto) => String(texto ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();


// 🎨 3. Funciones de UI
function mostrarEncabezado() {
    const [texto, clase] = estadoLibro(libro);

    document.title = `${libro.titulo} · BiblioKennedy`;
    document.querySelector('meta[name="description"]')
        ?.setAttribute("content", `${libro.titulo}, de ${libro.autores ?? "autor desconocido"}. Género: ${libro.categoria}. Reservalo en BiblioKennedy.`);

    $("#fichaTapa").innerHTML = crearTapaHTML(libro, { carga: "eager" });
    $("#fichaFondo").className = `ficha-fondo ${claseTono(libro)}`;
    $("#fichaFondo").innerHTML = libro.portada_url ? `<img src="${escapar(libro.portada_url)}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">` : "";

    $("#fichaCategoria").textContent = libro.categoria;
    $("#tituloLibro").textContent = libro.titulo;
    $("#fichaAutor").textContent = libro.autores ?? "Autor desconocido";
    $("#fichaEstado").innerHTML = `<span class="etiqueta ${clase}">${texto}</span>`;

    const hayStock = libro.stock_reservable > 0;
    botonReservar.disabled = !hayStock || !puedePedir;
    botonReservar.querySelector("span").textContent = !puedePedir ? "Tu cuenta no puede reservar"
        : hayStock ? "Reservar" : "Sin ejemplares para reservar";

    $("#fichaStock").textContent = hayStock
        ? `${libro.stock_reservable} de ${libro.ejemplares_totales} ${libro.ejemplares_totales === 1 ? "ejemplar disponible" : "ejemplares disponibles"}`
        : libro.ejemplares_totales ? "Volvé a fijarte en unos días: los préstamos se devuelven seguido." : "La biblioteca todavía no tiene ejemplares de este libro.";
}

function mostrarDescripcion() {
    const texto = libro.descripcion?.trim() || extra.descripcion;
    descripcion.textContent = texto || "Este libro todavía no tiene una descripción. Podés consultarlo en el mostrador de la biblioteca.";
    descripcion.classList.add("recortada");

    // "Leer más" solo si el texto quedó cortado
    requestAnimationFrame(() => {
        botonLeerMas.hidden = descripcion.scrollHeight <= descripcion.clientHeight + 2;
    });

    const fuente = $("#fuenteDescripcion");
    fuente.hidden = !(!libro.descripcion?.trim() && extra.descripcion);
    fuente.textContent = "Descripción de una base de libros pública; puede no coincidir con la edición de la biblioteca.";
}

function mostrarDatos() {
    const datos = [
        ["tag", "Género", libro.categoria],
        ["pen-line", "Autor", libro.autores],
        ["building-2", "Editorial", libro.editorial ?? extra.editorial],
        ["calendar", "Año", libro.anio ?? extra.anio],
        ["file-text", "Páginas", extra.paginas],
        ["languages", "Idioma", extra.idioma],
        ["barcode", "ISBN", libro.isbn]
    ].filter(([, , valor]) => valor);

    $("#fichaDatos").innerHTML = datos.map(([icono, etiqueta, valor]) => `
        <div><i data-lucide="${icono}" aria-hidden="true"></i><dt>${etiqueta}</dt><dd>${escapar(valor)}</dd></div>`).join("");
}

function mostrarEjemplares() {
    const { ejemplares_totales: total, stock_reservable: libres, ejemplares_disponibles: enEstante } = libro;
    const apartados = Math.max(enEstante - libres, 0);
    const prestados = Math.max(total - enEstante, 0);
    const ancho = (n) => (total ? (n / total) * 100 : 0);

    $("#fichaEjemplares").innerHTML = total ? `
        <p><b>${total}</b> ${total === 1 ? "ejemplar" : "ejemplares"} en la biblioteca</p>
        <div class="barra-ejemplares" role="img" aria-label="${libres} para reservar, ${apartados} reservados, ${prestados} prestados">
            <span style="width:${ancho(libres)}%"></span><span style="width:${ancho(apartados)}%"></span><span style="width:${ancho(prestados)}%"></span>
        </div>
        <div class="leyenda-ejemplares">
            <span class="disponibilidad verde"><b>${libres}</b>&nbsp;para reservar</span>
            <span class="disponibilidad ambar"><b>${apartados}</b>&nbsp;reservados</span>
            <span class="disponibilidad azul"><b>${prestados}</b>&nbsp;prestados</span>
        </div>`
        : `<p>La biblioteca todavía no tiene ejemplares de este libro.</p>`;
}

function mostrarRelacionados(catalogo) {
    const mismos = catalogo.filter((l) => l.categoria_id === libro.categoria_id && l.id !== libro.id)
        .sort((a, b) => b.stock_reservable - a.stock_reservable)
        .slice(0, 12);

    $("#seccionRelacionados").hidden = mismos.length === 0;
    $("#tituloRelacionados").textContent = `Más de ${libro.categoria}`;
    $("#verGenero").href = `catalogo.html?categoria=${libro.categoria_id}`;
    $("#fichaRelacionados").innerHTML = mismos.map(crearTarjetaLibroHTML).join("");
}

function mostrarTodo() {
    mostrarEncabezado();
    mostrarDescripcion();
    mostrarDatos();
    mostrarEjemplares();
    window.lucide?.createIcons();
}

function mostrarError(titulo, texto) {
    $("#ficha").innerHTML = `
        <div class="app-contenido">
            <div class="estado-vacio">
                <strong>${escapar(titulo)}</strong>${escapar(texto)}
                <p style="margin-top:18px"><a class="boton boton-principal" href="catalogo.html">Ir al catálogo</a></p>
            </div>
        </div>`;
}


// 🌐 4. Carga de datos

// Datos extra de Google Books y, si no responde, de Open Library.
// Si los dos fallan, la ficha se muestra igual con lo que tiene la biblioteca.
async function buscarEnGoogleBooks(isbn) {
    const consulta = isbn
        ? `isbn:${isbn}`
        : libro.autores ? `intitle:${libro.titulo} inauthor:${libro.autores.split(",")[0]}` : null;
    if (!consulta) return null;

    const respuesta = await fetch(`https://www.googleapis.com/books/v1/volumes?maxResults=3&q=${encodeURIComponent(consulta)}`,
        { signal: AbortSignal.timeout(6000) });
    if (!respuesta.ok) return null;
    const { items = [] } = await respuesta.json();

    // Sin ISBN, solo se acepta un resultado con el mismo título
    const info = items.map((item) => item.volumeInfo)
        .find((v) => isbn || normalizar(v.title) === normalizar(libro.titulo));
    if (!info) return null;

    return {
        descripcion: info.description,
        paginas: info.pageCount ? `${info.pageCount}` : null,
        idioma: IDIOMAS[info.language] ?? null,
        editorial: info.publisher,
        anio: info.publishedDate?.slice(0, 4)
    };
}

// Open Library: páginas, idioma y (a veces) descripción de la obra
async function buscarEnOpenLibrary(isbn) {
    const filtros = isbn ? `isbn=${isbn}` : `title=${encodeURIComponent(libro.titulo)}&author=${encodeURIComponent(libro.autores ?? "")}`;
    const respuesta = await fetch(`https://openlibrary.org/search.json?${filtros}&limit=1&fields=key,title,number_of_pages_median,language`,
        { signal: AbortSignal.timeout(6000) });
    if (!respuesta.ok) return null;
    const [obra] = (await respuesta.json()).docs ?? [];
    if (!obra || (!isbn && normalizar(obra.title) !== normalizar(libro.titulo))) return null;

    const detalle = await fetch(`https://openlibrary.org${obra.key}.json`, { signal: AbortSignal.timeout(6000) })
        .then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
    const idioma = obra.language?.includes("spa") ? "Español" : null;

    return {
        descripcion: typeof detalle.description === "string" ? detalle.description : detalle.description?.value,
        paginas: obra.number_of_pages_median ? `${obra.number_of_pages_median}` : null,
        idioma
    };
}

async function buscarDatosExtra() {
    const isbn = String(libro.isbn ?? "").replace(/[^0-9Xx]/g, "");
    for (const buscar of [buscarEnGoogleBooks, buscarEnOpenLibrary]) {
        try {
            const datos = await buscar(isbn);
            if (datos) {
                extra = datos;
                return;
            }
        } catch {
            // Sin internet o sin respuesta: se prueba con la siguiente fuente
        }
    }
}

async function revisarPerfil() {
    try {
        const { payload } = await obtenerPerfilAlumno();
        puedePedir = payload?.puede_pedir !== false;
        if (!puedePedir) {
            $("#bannerSancion").hidden = false;
            $("#bannerTitulo").textContent = `Tu cuenta está ${String(payload.condicion || "suspendida")}`;
        }
    } catch {
        puedePedir = true;   // docentes u otros perfiles: decide el backend al reservar
    }
}

async function cargarLibro() {
    if (!id) return mostrarError("No encontramos ese libro", "El enlace está incompleto.");

    try {
        const [respuesta] = await Promise.all([obtenerLibro(id), revisarPerfil()]);
        libro = respuesta.payload;
        mostrarTodo();

        // Lo que no es imprescindible se carga después, sin frenar la ficha
        await buscarDatosExtra();
        mostrarDescripcion();
        mostrarDatos();
        window.lucide?.createIcons();

        const catalogo = await listarLibros();
        mostrarRelacionados(catalogo.payload);
    } catch (error) {
        if (error.status === 404) return mostrarError("No encontramos ese libro", "Puede que lo hayan dado de baja del catálogo.");
        if (!libro) mostrarError("No se pudo cargar el libro", error.status ? error.message : "Revisá tu conexión a internet y volvé a intentar.");
    }
}


// 🖱️ 5. Eventos
botonLeerMas.addEventListener("click", () => {
    const recortada = descripcion.classList.toggle("recortada");
    botonLeerMas.textContent = recortada ? "Leer más" : "Leer menos";
});

// Volver: si venís del catálogo, vuelve con tu búsqueda tal como estaba
$("#botonVolver").addEventListener("click", (evento) => {
    if (document.referrer.startsWith(location.origin) && history.length > 1) {
        evento.preventDefault();
        history.back();
    }
});

botonReservar.addEventListener("click", () => {
    $("#hojaLibro").innerHTML = `${crearTapaHTML(libro)}
        <div><strong>${escapar(libro.titulo)}</strong><small>${escapar(libro.autores ?? "")}</small></div>`;
    campoFecha.min = fechaISO(enDias(0));
    campoFecha.value = fechaISO(enDias(7));
    dialogo.showModal();
    window.lucide?.createIcons();
});

// Al cerrar la hoja, el foco vuelve al botón que la abrió
dialogo.addEventListener("close", () => botonReservar.focus());

// Tocar el fondo oscuro también cierra la hoja
dialogo.addEventListener("click", (evento) => {
    if (evento.target === dialogo) dialogo.close();
});

formulario.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    if (!campoFecha.value) return mostrarAviso("Elegí la fecha de devolución.", true);

    botonConfirmar.disabled = true;
    botonConfirmar.textContent = "Reservando…";
    try {
        const respuesta = await solicitarReserva({ libroId: libro.id, cantidad: 1, fechaDevolucion: campoFecha.value });
        dialogo.close();
        mostrarAviso(respuesta.mensaje || "Libro reservado. Retiralo en el mostrador.");

        libro = { ...libro, ...(await obtenerLibro(libro.id)).payload };
        mostrarTodo();
    } catch (error) {
        mostrarAviso(error.message || "No se pudo reservar el libro.", true);
    } finally {
        botonConfirmar.disabled = false;
        botonConfirmar.textContent = "Confirmar reserva";
    }
});


// 🚀 6. Inicialización
activarCierreDialogos();
cargarLibro();
