/**
 * ============================================================================
 * CENTINELA AI - Vista de Cotización (MVC - Capa Vista)
 * Archivo: vistas/CotizarVista.js
 * ============================================================================
 * Maneja exclusivamente el renderizado de mensajes de estado, errores debajo
 * de cada campo (`<span class="error">`) y resumen escapado contra XSS con `e()`.
 */

import { e } from '../utils/seguridad.js';

export class CotizarVista {
    static CAMPOS = [
        'nombre',
        'empresa',
        'correo',
        'telefono',
        'plan',
        'fecha_visita',
        'hora_contacto',
        'mensaje'
    ];

    /**
     * Limpia todos los mensajes de error e indicadores visuales del formulario.
     */
    static limpiarErrores() {
        CotizarVista.CAMPOS.forEach((campo) => {
            const span = document.getElementById(`error-${campo}`);
            const input = document.getElementById(campo);
            if (span) span.textContent = '';
            if (input) input.classList.remove('input-invalido');
        });
    }

    /**
     * Muestra el mensaje de error debajo de cada campo inválido conservando lo escrito.
     * @param {Record<string, string>} errores
     */
    static mostrarErrores(errores) {
        CotizarVista.limpiarErrores();
        let primerCampoInvalido = null;

        Object.entries(errores).forEach(([campo, mensaje]) => {
            const span = document.getElementById(`error-${campo}`);
            const input = document.getElementById(campo);
            if (span) {
                span.innerHTML = `<i class="fas fa-circle-exclamation"></i> ${e(mensaje)}`;
            }
            if (input) {
                input.classList.add('input-invalido');
                if (!primerCampoInvalido) primerCampoInvalido = input;
            }
        });

        if (primerCampoInvalido) {
            primerCampoInvalido.focus();
        }
    }

    /**
     * Muestra un banner de estado superior en la tarjeta de cotización.
     * @param {'success'|'warning'|'error'|'info'} tipo
     * @param {string} mensajeHtml - Texto ya escapado o seguro.
     */
    static mostrarEstado(tipo, mensajeHtml) {
        const box = document.getElementById('formStatus');
        if (!box) return;
        box.className = `form-status ${tipo}`;
        box.innerHTML = mensajeHtml;
        box.hidden = false;
    }

    /**
     * Oculta el banner de estado.
     */
    static ocultarEstado() {
        const box = document.getElementById('formStatus');
        if (box) box.hidden = true;
    }

    /**
     * Renderiza un resumen de la cotización registrada escapando todos los campos
     * con `e()` para demostrar la protección activa contra XSS.
     * @param {object} datos
     * @param {string} urlWhatsApp
     */
    static mostrarResumenExito(datos, urlWhatsApp) {
        const caja = document.getElementById('quoteSummary');
        if (!caja) return;

        caja.innerHTML = `
            <div class="confirmation-details" style="margin-bottom: 18px;">
                <p><strong>Nombre:</strong> <span>${e(datos.nombre)}</span></p>
                <p><strong>Empresa:</strong> <span>${e(datos.empresa)}</span></p>
                <p><strong>Correo:</strong> <span>${e(datos.correo)}</span></p>
                <p><strong>Teléfono:</strong> <span>${e(datos.telefono)}</span></p>
                <p><strong>Plan:</strong> <span>${e(datos.plan)}</span></p>
                <p><strong>Fecha / Hora:</strong> <span>${e(datos.fecha_visita)} a las ${e(datos.hora_contacto)}</span></p>
                ${datos.mensaje ? `<p><strong>Mensaje:</strong> <span>${e(datos.mensaje)}</span></p>` : ''}
            </div>
            <a href="${e(urlWhatsApp)}" target="_blank" rel="noopener noreferrer" class="p-btn quote-submit">
                ABRIR EN WHATSAPP <i class="fab fa-whatsapp"></i>
            </a>
        `;
        caja.hidden = false;
    }

    /**
     * Cambia el estado de carga del botón de envío.
     * @param {boolean} cargando
     */
    static establecerCargando(cargando) {
        const btn = document.getElementById('quoteSubmitBtn');
        if (!btn) return;
        btn.disabled = cargando;
        btn.innerHTML = cargando
            ? '<i class="fas fa-spinner fa-spin"></i> REGISTRANDO...'
            : 'ENVIAR SOLICITUD <i class="fab fa-whatsapp"></i>';
    }
}
