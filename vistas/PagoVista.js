/**
 * ============================================================================
 * CENTINELA AI - Vista de Pagos / Checkout (MVC - Capa Vista)
 * Archivo: vistas/PagoVista.js
 * ============================================================================
 * Encargada de renderizar el resumen del plan, errores por campo y la tarjeta
 * de confirmación final aplicando escape anti-XSS con `e()`.
 */

import { e, formatearMXN } from '../utils/seguridad.js';

export class PagoVista {
    static CAMPOS = [
        'razon_social',
        'rfc',
        'telefono',
        'correo',
        'fecha_instalacion',
        'card_num',
        'card_exp',
        'card_cvv'
    ];

    /**
     * Pinta el nombre y precio del plan seleccionado en el panel izquierdo.
     * @param {{ nombre: string, precio_mxn: number }} plan
     */
    static renderizarPlan(plan) {
        const nombreEl = document.getElementById('selected-plan-name');
        const precioEl = document.getElementById('selected-plan-price');

        if (nombreEl) nombreEl.textContent = plan.nombre;
        if (precioEl) {
            const monto = Number(plan.precio_mxn).toLocaleString('es-MX', {
                minimumFractionDigits: 0,
                maximumFractionDigits: 2
            });
            precioEl.innerHTML = `$${e(monto)} <span>MXN</span>`;
        }
    }

    /**
     * Limpia todos los mensajes de error bajo los campos.
     */
    static limpiarErrores() {
        PagoVista.CAMPOS.forEach((campo) => {
            const span = document.getElementById(`error-${campo}`);
            const input = document.getElementById(campo);
            if (span) span.textContent = '';
            if (input) input.classList.remove('input-invalido');
        });
    }

    /**
     * Muestra cada error de validación debajo de su campo conservando los valores escritos.
     * @param {Record<string, string>} errores
     */
    static mostrarErrores(errores) {
        PagoVista.limpiarErrores();
        let primero = null;

        Object.entries(errores).forEach(([campo, mensaje]) => {
            const span = document.getElementById(`error-${campo}`);
            const input = document.getElementById(campo);
            if (span) {
                span.innerHTML = `<i class="fas fa-circle-exclamation"></i> ${e(mensaje)}`;
            }
            if (input) {
                input.classList.add('input-invalido');
                if (!primero) primero = input;
            }
        });

        if (primero) primero.focus();
    }

    /**
     * Muestra un aviso general arriba del formulario.
     * @param {'success'|'warning'|'error'|'info'} tipo
     * @param {string} mensajeHtml
     */
    static mostrarEstado(tipo, mensajeHtml) {
        const box = document.getElementById('payment-status');
        if (!box) return;
        box.className = `form-status ${tipo}`;
        box.innerHTML = mensajeHtml;
        box.hidden = false;
    }

    static ocultarEstado() {
        const box = document.getElementById('payment-status');
        if (box) box.hidden = true;
    }

    /**
     * Muestra la tarjeta de orden confirmada con todos los valores escapados con `e()`.
     * @param {object} pedido
     * @param {string} fechaInstalacion
     */
    static mostrarConfirmacion(pedido, fechaInstalacion) {
        const form = document.getElementById('payment-form');
        const box = document.getElementById('order-confirmation');
        const details = document.getElementById('confirmation-details');
        const waBtn = document.getElementById('confirmation-wa-btn');

        if (form) form.hidden = true;
        if (details) {
            details.innerHTML = `
                <p><strong>Folio:</strong> <span class="mono">${e(pedido.folio)}</span></p>
                <p><strong>Razón Social:</strong> <span>${e(pedido.razon_social)}</span></p>
                <p><strong>RFC:</strong> <span class="mono">${e(pedido.rfc)}</span></p>
                <p><strong>Correo:</strong> <span>${e(pedido.correo)}</span></p>
                <p><strong>Fecha de instalación:</strong> <span>${e(fechaInstalacion)}</span></p>
                <p><strong>Plan:</strong> <span>${e(pedido.plan_nombre)}</span></p>
                <p><strong>Total:</strong> <span>${e(formatearMXN(pedido.monto_mxn))}</span></p>
                <p><strong>Tarjeta terminación:</strong> <span class="mono">•••• ${e(pedido.ultimos_4_digitos)}</span></p>
                <p><strong>Estado:</strong> <span class="estado-badge estado-pendiente">Pendiente</span></p>
            `;
        }

        if (waBtn) {
            const textoWa = [
                'Hola Centinela AI, acabo de registrar mi orden de adquisición:',
                '',
                `*Folio:* ${pedido.folio}`,
                `*Razón Social:* ${pedido.razon_social}`,
                `*RFC:* ${pedido.rfc}`,
                `*Plan:* ${pedido.plan_nombre}`,
                `*Fecha deseada de instalación:* ${fechaInstalacion}`,
                `*Total:* ${formatearMXN(pedido.monto_mxn)}`
            ].join('\n');

            waBtn.href = `https://wa.me/522204689180?text=${encodeURIComponent(textoWa)}`;
        }

        if (box) box.hidden = false;
    }

    static establecerCargando(cargando) {
        const btn = document.getElementById('payment-submit-btn');
        if (!btn) return;
        btn.disabled = cargando;
        btn.innerHTML = cargando
            ? '<i class="fas fa-spinner fa-spin"></i> PROCESANDO ORDEN...'
            : 'CONFIRMAR TRANSACCIÓN <i class="fas fa-arrow-right"></i>';
    }
}
