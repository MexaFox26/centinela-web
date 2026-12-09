/**
 * ============================================================================
 * CENTINELA AI - Controlador de Cotización (MVC - Capa Controlador)
 * Archivo: controladores/CotizarController.js
 * ============================================================================
 * Coordina la vista `CotizarVista`, las validaciones del modelo `Validador`
 * y la persistencia en Supabase a través de `CotizacionDAO`.
 */

import { Conexion } from '../config/Conexion.js';
import { Validador } from '../modelos/Validador.js';
import { CotizacionDAO } from '../modelos/CotizacionDAO.js';
import { CotizarVista } from '../vistas/CotizarVista.js';
import { FrontController } from './FrontController.js';
import { renderizarEncabezado } from '../vistas/plantilla/encabezado.js';
import { renderizarPie } from '../vistas/plantilla/pie.js';
import { e, obtenerFechaHoyISO } from '../utils/seguridad.js';

export class CotizarController {
    static TELEFONO_DESTINO = '522204689180';

    /**
     * Inicializa la página de cotizaciones.
     */
    static iniciar() {
        // Despachar si llegó un ?ruta= hacia otra página
        if (FrontController.despachar('cotizar.html')) return;

        // Renderizar plantillas reutilizables
        renderizarEncabezado({ paginaActual: 'cotizar' });
        renderizarPie();

        // Sugerir fecha mínima visual (la validación real se ejecuta en JS con novalidate)
        const campoFecha = document.getElementById('fecha_visita');
        if (campoFecha && !campoFecha.value) {
            campoFecha.min = obtenerFechaHoyISO();
        }

        // Contador dinámico de caracteres para el mensaje
        const textarea = document.getElementById('mensaje');
        const contador = document.getElementById('mensaje-contador');
        if (textarea && contador) {
            const actualizarContador = () => {
                contador.textContent = `${textarea.value.length}/500 caracteres`;
            };
            textarea.addEventListener('input', actualizarContador);
            actualizarContador();
        }

        // Conectar evento submit del formulario
        const form = document.getElementById('quoteForm');
        if (form) {
            form.addEventListener('submit', (ev) => CotizarController.#manejarEnvio(ev));
        }
    }

    /**
     * Recolecta datos del formulario, valida con `Validador` y guarda con `CotizacionDAO`.
     * Si existen errores, conserva lo que escribió el usuario y muestra los errores por campo.
     * @param {SubmitEvent} event
     */
    static async #manejarEnvio(event) {
        event.preventDefault();
        CotizarVista.ocultarEstado();

        const resumenCaja = document.getElementById('quoteSummary');
        if (resumenCaja) resumenCaja.hidden = true;

        const datosCrudos = {
            nombre: document.getElementById('nombre')?.value || '',
            empresa: document.getElementById('empresa')?.value || '',
            correo: document.getElementById('correo')?.value || '',
            telefono: document.getElementById('telefono')?.value || '',
            plan: document.getElementById('plan')?.value || '',
            fecha_visita: document.getElementById('fecha_visita')?.value || '',
            hora_contacto: document.getElementById('hora_contacto')?.value || '',
            mensaje: document.getElementById('mensaje')?.value || ''
        };

        // 1. Validación estricta en JavaScript (con novalidate en el HTML)
        const { valido, errores, limpio } = Validador.validarCotizacion(datosCrudos);

        if (!valido) {
            CotizarVista.mostrarErrores(errores);
            CotizarVista.mostrarEstado(
                'error',
                '<i class="fas fa-circle-exclamation"></i> Revisa los campos marcados antes de enviar. Tus datos escritos se conservaron.'
            );
            return;
        }

        CotizarVista.limpiarErrores();
        CotizarVista.establecerCargando(true);

        // 2. Construir enlace seguro de WhatsApp
        const textoWhatsApp = [
            'Hola Centinela AI, solicito una cotización:',
            '',
            `*Nombre:* ${limpio.nombre}`,
            `*Empresa:* ${limpio.empresa}`,
            `*Correo:* ${limpio.correo}`,
            `*Teléfono:* ${limpio.telefono}`,
            `*Plan:* ${limpio.plan}`,
            `*Fecha tentativa:* ${limpio.fecha_visita}`,
            `*Horario preferido:* ${limpio.hora_contacto}`,
            limpio.mensaje ? `*Mensaje:* ${limpio.mensaje}` : null
        ]
            .filter(Boolean)
            .join('\n');

        const urlWhatsApp = `https://wa.me/${CotizarController.TELEFONO_DESTINO}?text=${encodeURIComponent(textoWhatsApp)}`;

        // 3. Persistir en Supabase exclusivamente mediante el DAO
        try {
            if (!Conexion.estaConfigurada()) {
                throw new Error('Conexión a Supabase no configurada en config/Conexion.js.');
            }

            await CotizacionDAO.insertar(limpio);

            CotizarVista.mostrarEstado(
                'success',
                '<i class="fas fa-check-circle"></i> ¡Solicitud registrada en la base de datos! Puedes continuar a WhatsApp abajo.'
            );
            CotizarVista.mostrarResumenExito(limpio, urlWhatsApp);

            // Limpiar formulario tras guardado exitoso
            document.getElementById('quoteForm')?.reset();
            const contador = document.getElementById('mensaje-contador');
            if (contador) contador.textContent = '0/500 caracteres';
        } catch (err) {
            console.error('Error al registrar cotización:', err);
            CotizarVista.mostrarEstado(
                'warning',
                `<i class="fas fa-exclamation-triangle"></i> No se pudo guardar en la base de datos (${e(err.message)}), pero puedes enviar tu mensaje por WhatsApp.`
            );
            CotizarVista.mostrarResumenExito(limpio, urlWhatsApp);
        } finally {
            CotizarVista.establecerCargando(false);
        }
    }
}

// Arranque automático cuando se carga desde cotizar.html
document.addEventListener('DOMContentLoaded', () => {
    CotizarController.iniciar();
});
