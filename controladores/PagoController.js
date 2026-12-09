/**
 * ============================================================================
 * CENTINELA AI - Controlador de Pagos / Checkout (MVC - Capa Controlador)
 * Archivo: controladores/PagoController.js
 * ============================================================================
 * Coordina la lectura del plan desde `PlanDAO`, la validación en JavaScript con
 * `Validador` y el guardado seguro de la orden mediante `PagoDAO`.
 */

import { Conexion } from '../config/Conexion.js';
import { PlanDAO } from '../modelos/PlanDAO.js';
import { PagoDAO } from '../modelos/PagoDAO.js';
import { Validador } from '../modelos/Validador.js';
import { PagoVista } from '../vistas/PagoVista.js';
import { FrontController } from './FrontController.js';
import { renderizarEncabezado } from '../vistas/plantilla/encabezado.js';
import { renderizarPie } from '../vistas/plantilla/pie.js';
import { e, obtenerFechaHoyISO } from '../utils/seguridad.js';

const PLANES_RESPALDO = {
    Vigilante: { slug: 'Vigilante', nombre: 'Paquete Vigilante', precio_mxn: 19000 },
    Comando: { slug: 'Comando', nombre: 'Paquete Comando', precio_mxn: 23799 }
};

export class PagoController {
    static #planActivo = PLANES_RESPALDO.Vigilante;

    /**
     * Inicializa la vista de checkout.
     */
    static async iniciar() {
        if (FrontController.despachar('pago.html')) return;

        // Renderizar plantillas globales reutilizables
        renderizarEncabezado({ paginaActual: 'pago' });
        renderizarPie();

        // Determinar plan desde parámetro GET `?plan=`
        const params = new URLSearchParams(window.location.search);
        const planParam = params.get('plan') === 'Comando' ? 'Comando' : 'Vigilante';
        PagoController.#planActivo = PLANES_RESPALDO[planParam];
        PagoVista.renderizarPlan(PagoController.#planActivo);

        // Fecha mínima orientativa para la instalación
        const fechaEl = document.getElementById('fecha_instalacion');
        if (fechaEl) fechaEl.min = obtenerFechaHoyISO();

        // Formateadores en tiempo real
        PagoController.#vincularFormateadores();

        // Sincronizar precio oficial del plan desde Supabase vía PlanDAO
        await PagoController.#sincronizarPlan(planParam);

        // Evento de envío
        const form = document.getElementById('payment-form');
        if (form) {
            form.addEventListener('submit', (ev) => PagoController.#manejarEnvio(ev));
        }
    }

    static async #sincronizarPlan(slug) {
        if (!Conexion.estaConfigurada()) return;
        try {
            const planBD = await PlanDAO.buscarPorSlug(slug);
            if (planBD) {
                PagoController.#planActivo = {
                    slug: planBD.slug,
                    nombre: planBD.nombre,
                    precio_mxn: Number(planBD.precio_mxn)
                };
                PagoVista.renderizarPlan(PagoController.#planActivo);
            }
        } catch (err) {
            console.warn('Usando precios locales de respaldo:', err.message);
        }
    }

    static #vincularFormateadores() {
        const cardNum = document.getElementById('card_num');
        const cardExp = document.getElementById('card_exp');
        const rfc = document.getElementById('rfc');

        if (cardNum) {
            cardNum.addEventListener('input', (ev) => {
                ev.target.value = ev.target.value
                    .replace(/[^\d]/g, '')
                    .slice(0, 16)
                    .replace(/(.{4})/g, '$1 ')
                    .trim();
            });
        }

        if (cardExp) {
            cardExp.addEventListener('input', (ev) => {
                let digitos = ev.target.value.replace(/[^\d]/g, '').slice(0, 4);
                if (digitos.length >= 3) {
                    digitos = `${digitos.slice(0, 2)}/${digitos.slice(2)}`;
                }
                ev.target.value = digitos;
            });
        }

        if (rfc) {
            rfc.addEventListener('input', (ev) => {
                ev.target.value = ev.target.value
                    .toUpperCase()
                    .replace(/[^A-Z0-9&Ñ]/g, '')
                    .slice(0, 13);
            });
        }
    }

    static async #manejarEnvio(event) {
        event.preventDefault();
        PagoVista.ocultarEstado();

        const datosCrudos = {
            razon_social: document.getElementById('razon_social')?.value || '',
            rfc: document.getElementById('rfc')?.value || '',
            correo: document.getElementById('correo')?.value || '',
            telefono: document.getElementById('telefono')?.value || '',
            fecha_instalacion: document.getElementById('fecha_instalacion')?.value || '',
            card_num: document.getElementById('card_num')?.value || '',
            card_exp: document.getElementById('card_exp')?.value || '',
            card_cvv: document.getElementById('card_cvv')?.value || ''
        };

        // 1. Validación robusta en JavaScript
        const { valido, errores, limpio } = Validador.validarPago(datosCrudos);

        if (!valido) {
            PagoVista.mostrarErrores(errores);
            PagoVista.mostrarEstado(
                'error',
                '<i class="fas fa-circle-exclamation"></i> Corrige los errores señalados. Los datos capturados se conservan en el formulario.'
            );
            return;
        }

        PagoVista.limpiarErrores();

        if (!Conexion.estaConfigurada()) {
            PagoVista.mostrarEstado(
                'warning',
                '<i class="fas fa-exclamation-triangle"></i> Configura <code>config/Conexion.js</code> para registrar pedidos en Supabase.'
            );
            return;
        }

        PagoVista.establecerCargando(true);

        try {
            // 2. Guardar orden mediante PagoDAO (sin número de tarjeta completo, vencimiento ni CVV)
            const pedido = await PagoDAO.insertar({
                razon_social: limpio.razon_social,
                rfc: limpio.rfc,
                correo: limpio.correo,
                telefono: limpio.telefono,
                plan_slug: PagoController.#planActivo.slug,
                plan_nombre: PagoController.#planActivo.nombre,
                monto_mxn: PagoController.#planActivo.precio_mxn,
                ultimos_4_digitos: limpio.ultimos_4_digitos
            });

            // 3. Limpiar inmediatamente los campos sensibles de tarjeta
            ['card_num', 'card_exp', 'card_cvv'].forEach((id) => {
                const el = document.getElementById(id);
                if (el) el.value = '';
            });

            PagoVista.mostrarConfirmacion(pedido, limpio.fecha_instalacion);
        } catch (err) {
            console.error('Error al registrar pedido:', err);
            PagoVista.mostrarEstado(
                'error',
                `<i class="fas fa-times-circle"></i> Error al guardar la orden: ${e(err.message || 'Intenta nuevamente.')}`
            );
        } finally {
            PagoVista.establecerCargando(false);
        }
    }
}

document.addEventListener('DOMContentLoaded', () => {
    PagoController.iniciar();
});
