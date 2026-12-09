/**
 * ============================================================================
 * CENTINELA AI - Utilidades de Seguridad (Anti-XSS) y Formateo
 * Archivo: utils/seguridad.js
 * ============================================================================
 * Contiene la función `e(texto)` para escapar caracteres peligrosos de HTML
 * antes de renderizar cualquier dato ingresado por usuarios en el DOM.
 */

const MAPA_ESCAPE_HTML = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
};

/**
 * Escapa caracteres HTML especiales (<, >, ", ', &) para prevenir ataques XSS.
 * Ejemplo: e("<script>alert('hola')</script>")
 * Devuelve: "&lt;script&gt;alert(&#39;hola&#39;)&lt;/script&gt;"
 *
 * @param {*} texto - Valor proveniente de usuario o base de datos.
 * @returns {string} Cadena segura para insertar en HTML o atributos.
 */
export function e(texto) {
    if (texto === null || texto === undefined) return '';
    return String(texto).replace(/[&<>"']/g, (caracter) => MAPA_ESCAPE_HTML[caracter]);
}

/**
 * Formatea una fecha ISO a formato legible en español de México.
 * @param {string|null|undefined} iso
 * @returns {string}
 */
export function formatearFechaHora(iso) {
    if (!iso) return '—';
    const fecha = new Date(iso);
    if (Number.isNaN(fecha.getTime())) return '—';
    return fecha.toLocaleString('es-MX', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

/**
 * Formatea un número como moneda mexicana (MXN).
 * @param {number|string} monto
 * @returns {string}
 */
export function formatearMXN(monto) {
    return (
        '$' +
        Number(monto || 0).toLocaleString('es-MX', {
            minimumFractionDigits: 0,
            maximumFractionDigits: 2
        }) +
        ' MXN'
    );
}

/**
 * Genera un folio único de orden con formato CNT-YYYYMMDD-XXXXX.
 * @returns {string}
 */
export function generarFolioPedido() {
    const ahora = new Date();
    const yyyy = ahora.getFullYear();
    const mm = String(ahora.getMonth() + 1).padStart(2, '0');
    const dd = String(ahora.getDate()).padStart(2, '0');
    const aleatorio = Math.floor(10000 + Math.random() * 90000);
    return `CNT-${yyyy}${mm}${dd}-${aleatorio}`;
}

/**
 * Obtiene la fecha local actual en formato YYYY-MM-DD (sin desfase UTC).
 * @returns {string}
 */
export function obtenerFechaHoyISO() {
    const hoy = new Date();
    const yyyy = hoy.getFullYear();
    const mm = String(hoy.getMonth() + 1).padStart(2, '0');
    const dd = String(hoy.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
}
