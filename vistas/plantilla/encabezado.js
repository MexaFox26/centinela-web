/**
 * ============================================================================
 * CENTINELA AI - Plantilla reutilizable de Encabezado (Patrón Template)
 * Archivo: vistas/plantilla/encabezado.js
 * ============================================================================
 * Inyecta un único <header> con el menú de navegación en todas las páginas
 * (index.html, cotizar.html, pago.html, admin.html y 404.html), eliminando
 * la duplicación de código HTML.
 */

import { e } from '../../utils/seguridad.js';

/**
 * Renderiza el encabezado global en el contenedor indicado.
 * @param {object} opciones
 * @param {string} [opciones.contenedorId='app-header'] - ID del contenedor destino.
 * @param {string} [opciones.paginaActual='inicio'] - Ruta activa: inicio | cotizar | pago | admin | 404.
 */
export function renderizarEncabezado({
    contenedorId = 'app-header',
    paginaActual = 'inicio'
} = {}) {
    const contenedor = document.getElementById(contenedorId);
    if (!contenedor) return;

    // Si estamos en index.html usamos anclas locales (#seccion); en otras vistas apuntamos a index.html#seccion
    const prefijoAncla = paginaActual === 'inicio' ? '' : 'index.html';

    const enlaces = [
        { href: `${prefijoAncla}#inicio`, texto: 'Home', id: 'inicio' },
        { href: `${prefijoAncla}#impacto`, texto: 'Impacto', id: 'impacto' },
        { href: `${prefijoAncla}#tecnologia`, texto: 'Tecnología', id: 'tecnologia' },
        { href: `${prefijoAncla}#precios`, texto: 'Soluciones', id: 'precios' },
        { href: `${prefijoAncla}#equipo`, texto: 'Team', id: 'equipo' },
        { href: 'index.html?ruta=admin', texto: 'Admin', id: 'admin' }
    ];

    const itemsHtml = enlaces
        .map((item) => {
            const claseActiva = item.id === paginaActual ? ' class="nav-link-active"' : '';
            return `<li><a href="${e(item.href)}"${claseActiva}>${e(item.texto)}</a></li>`;
        })
        .join('');

    const ctaHtml =
        paginaActual === 'cotizar'
            ? `<a href="index.html?ruta=inicio" class="nav-cta">Volver al Inicio</a>`
            : `<a href="index.html?ruta=cotizar" class="nav-cta">Cotizar Ahora</a>`;

    contenedor.innerHTML = `
        <header class="site-header">
            <nav aria-label="Navegación principal">
                <div class="nav-container">
                    <a href="index.html?ruta=inicio" class="brand brand-link">CENTINEL<span>AI</span></a>
                    <ul class="nav-links">
                        ${itemsHtml}
                    </ul>
                    ${ctaHtml}
                </div>
            </nav>
        </header>
    `;
}
