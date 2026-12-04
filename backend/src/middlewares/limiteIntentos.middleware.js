/* ==========================================================================
   limiteIntentos.middleware.js - Freno contra adivinar contraseñas
   Después de 5 logins fallidos, esa IP queda bloqueada 5 minutos.
   ========================================================================== */

const MAX_INTENTOS = 5;
const BLOQUEO_MS = 5 * 60 * 1000;
const intentos = new Map();   // ip → { cantidad, hasta }

// Freno a los envíos masivos del formulario de registro.
// El tope es amplio porque en la escuela muchos alumnos salen con la misma IP.
const MAX_SOLICITUDES = 40;
const VENTANA_MS = 10 * 60 * 1000;
const envios = new Map();   // ip → { cantidad, desde }

export const limitarSolicitudes = (req, res, next) => {
    const previo = envios.get(req.ip);
    const registro = previo && Date.now() - previo.desde < VENTANA_MS ? previo : { cantidad: 0, desde: Date.now() };

    if (registro.cantidad >= MAX_SOLICITUDES) {
        return res.status(429).json({ error: "Se enviaron demasiadas solicitudes. Esperá unos minutos y probá de nuevo." });
    }

    envios.set(req.ip, { ...registro, cantidad: registro.cantidad + 1 });
    next();
};

export const limitarIntentos = (req, res, next) => {

    const registro = intentos.get(req.ip);

    // 1. ¿Está bloqueada?
    if (registro?.hasta > Date.now()) {
        return res.status(429).json({ error: "Demasiados intentos fallidos. Esperá unos minutos y probá de nuevo." });
    }

    // 2. Cuando termina la respuesta: 401 suma un intento, 200 los borra
    res.on("finish", () => {
        if (res.statusCode === 200) return intentos.delete(req.ip);
        if (res.statusCode !== 401) return;

        const cantidad = registro && !registro.hasta ? registro.cantidad + 1 : 1;
        intentos.set(req.ip, { cantidad, hasta: cantidad >= MAX_INTENTOS ? Date.now() + BLOQUEO_MS : null });
    });

    next();
};
