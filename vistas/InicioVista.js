/**
 * ============================================================================
 * CENTINELA AI - Vista de la Página de Inicio (MVC - Capa Vista)
 * Archivo: vistas/InicioVista.js
 * ============================================================================
 * Responsable únicamente de renderizar elementos dinámicos en `index.html`,
 * aplicando escape anti-XSS con `e()` en todos los datos provenientes de la BD.
 */

import { e } from '../utils/seguridad.js';

export class InicioVista {
    /**
     * Renderiza las tarjetas de planes de negocio dentro de `#pricing-wrapper`.
     * @param {Array<object>} planes
     */
    static renderizarPlanes(planes) {
        const wrapper = document.getElementById('pricing-wrapper');
        if (!wrapper || !Array.isArray(planes) || !planes.length) return;

        wrapper.innerHTML = planes
            .map((plan) => {
                const precioFormateado = Number(plan.precio_mxn).toLocaleString('es-MX', {
                    minimumFractionDigits: 0,
                    maximumFractionDigits: 2
                });

                const caracteristicas = Array.isArray(plan.caracteristicas)
                    ? plan.caracteristicas
                    : [];

                const listaHtml = caracteristicas
                    .map((texto, indice) => {
                        const icono = plan.destacado && indice === 0 ? 'fa-plus-circle' : 'fa-check';
                        return `<li><i class="fas ${icono}"></i> ${e(texto)}</li>`;
                    })
                    .join('');

                return `
                    <div class="text-box glass-box p-card${plan.destacado ? ' pro' : ''}">
                        ${plan.badge ? `<div class="badge">${e(plan.badge)}</div>` : ''}
                        <h3>${e(plan.nombre)}</h3>
                        <p class="p-desc">${e(plan.subtitulo)}</p>
                        <div class="p-price">$${e(precioFormateado)}<span>MXN</span></div>
                        <ul class="p-features">${listaHtml}</ul>
                        <a href="index.html?ruta=pago&plan=${encodeURIComponent(plan.slug)}" class="p-btn">Adquirir Plan</a>
                    </div>
                `;
            })
            .join('');
    }
}
