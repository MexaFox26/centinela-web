/**
 * ============================================================================
 * CENTINELA AI - Patrón Front Controller (Enrutador Central)
 * Archivo: controladores/FrontController.js
 * ============================================================================
 * Centraliza la resolución de rutas mediante el parámetro GET `?ruta=...`,
 * redirigiendo a la vista correspondiente o a la página personalizada `404.html`
 * cuando se solicita una ruta inexistente (100% compatible con GitHub Pages).
 */

export class FrontController {
    /**
     * Tabla oficial de rutas permitidas en la aplicación.
     * Cualquier valor de `?ruta=` fuera de este mapa dispara 404.html.
     */
    static RUTAS = Object.freeze({
        inicio: 'index.html',
        home: 'index.html',
        cotizar: 'cotizar.html',
        pago: 'pago.html',
        admin: 'admin.html',
        '404': '404.html'
    });

    /**
     * Construye una URL relativa para una ruta válida conservando parámetros extra.
     * @param {string} ruta
     * @param {Record<string, string>} [parametros={}]
     * @returns {string}
     */
    static construirUrl(ruta, parametros = {}) {
        const clave = String(ruta || 'inicio').trim().toLowerCase();
        const destino = FrontController.RUTAS[clave] || FrontController.RUTAS['404'];
        const qs = new URLSearchParams();

        if (!FrontController.RUTAS[clave]) {
            qs.set('ruta', ruta);
        }

        Object.entries(parametros).forEach(([k, v]) => {
            if (v !== undefined && v !== null && String(v).trim() !== '') {
                qs.set(k, String(v));
            }
        });

        const query = qs.toString();
        return query ? `${destino}?${query}` : destino;
    }

    /**
     * Evalúa el parámetro `?ruta=` de la URL actual y despacha la navegación.
     * @param {string} paginaActual - Nombre de archivo actual (ej. 'index.html').
     * @returns {boolean} Retorna `true` si se realizó una redirección.
     */
    static despachar(paginaActual = 'index.html') {
        const params = new URLSearchParams(window.location.search);
        const rutaSolicitada = params.get('ruta');

        // Si no se envió ?ruta=, la página actual continúa cargando normalmente
        if (rutaSolicitada === null) {
            return false;
        }

        const claveNormalizada = rutaSolicitada.trim().toLowerCase();

        // Ruta vacía (?ruta=) -> se trata como inicio
        if (claveNormalizada === '') {
            return false;
        }

        const destino = FrontController.RUTAS[claveNormalizada];

        // Ruta inexistente -> redirigir a la página personalizada 404.html
        if (!destino) {
            if (paginaActual !== '404.html') {
                const qs404 = new URLSearchParams({ ruta: rutaSolicitada });
                window.location.replace(`404.html?${qs404.toString()}`);
                return true;
            }
            return false;
        }

        // Si el destino es otra vista HTML distinta a la actual, redirigimos preservando el resto de parámetros GET
        if (destino !== paginaActual) {
            params.delete('ruta');
            const restoQuery = params.toString();
            const hash = window.location.hash || '';
            const nuevaUrl = `${destino}${restoQuery ? `?${restoQuery}` : ''}${hash}`;
            window.location.replace(nuevaUrl);
            return true;
        }

        return false;
    }
}
