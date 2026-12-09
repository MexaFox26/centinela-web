/**
 * ============================================================================
 * CENTINELA AI - Modelo de Validaciones de Formularios (MVC - Capa Modelo)
 * Archivo: modelos/Validador.js
 * ============================================================================
 * Centraliza las reglas de validación en JavaScript puro (independiente de la
 * validación nativa del navegador cuando el formulario usa `novalidate`).
 */

import { obtenerFechaHoyISO } from '../utils/seguridad.js';

// Expresiones regulares reutilizables para formatos específicos
export const REGEX = {
    // Correo electrónico estándar válido
    CORREO: /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
    // Teléfono mexicano o internacional: opcional +, entre 10 y 15 dígitos (permite espacios o guiones)
    TELEFONO: /^\+?[\d\s\-()]{10,18}$/,
    // Horario en formato 24 horas HH:MM (00:00 a 23:59)
    HORA_24: /^([01]\d|2[0-3]):[0-5]\d$/,
    // RFC oficial SAT México: 3 o 4 letras (incluyendo Ñ y &) + 6 dígitos fecha + 3 homoclave
    RFC: /^[A-ZÑ&]{3,4}\d{6}[A-Z0-9]{3}$/,
    // Fecha de vencimiento de tarjeta MM/AA
    VENCIMIENTO_TARJETA: /^(0[1-9]|1[0-2])\/\d{2}$/,
    // CVV de 3 o 4 dígitos
    CVV: /^\d{3,4}$/
};

export class Validador {
    /**
     * Valida que una fecha YYYY-MM-DD sea real y NO anterior al día de hoy.
     * @param {string} valorFecha
     * @returns {string|null} Mensaje de error o null si es válida.
     */
    static validarFechaNoPasada(valorFecha) {
        const limpio = String(valorFecha || '').trim();
        if (!limpio) {
            return 'Selecciona una fecha válida.';
        }

        if (!/^\d{4}-\d{2}-\d{2}$/.test(limpio)) {
            return 'El formato de fecha debe ser AAAA-MM-DD.';
        }

        const [anio, mes, dia] = limpio.split('-').map(Number);
        const fechaObj = new Date(anio, mes - 1, dia);
        const esFechaReal =
            fechaObj.getFullYear() === anio &&
            fechaObj.getMonth() === mes - 1 &&
            fechaObj.getDate() === dia;

        if (!esFechaReal) {
            return 'La fecha ingresada no existe en el calendario.';
        }

        const hoyISO = obtenerFechaHoyISO();
        if (limpio < hoyISO) {
            return `La fecha no puede ser anterior a hoy (${hoyISO}).`;
        }

        return null;
    }

    /**
     * Valida un número telefónico con RegExp y conteo estricto de dígitos (10 a 15).
     * @param {string} valor
     * @param {boolean} obligatorio
     * @returns {string|null}
     */
    static validarTelefono(valor, obligatorio = true) {
        const limpio = String(valor || '').trim();
        if (!limpio) {
            return obligatorio ? 'El teléfono es obligatorio.' : null;
        }
        if (limpio.length > 20) {
            return 'El teléfono no puede superar 20 caracteres.';
        }
        const soloDigitos = limpio.replace(/\D/g, '');
        if (!REGEX.TELEFONO.test(limpio) || soloDigitos.length < 10 || soloDigitos.length > 15) {
            return 'Ingresa un teléfono válido de 10 a 15 dígitos (ej. +52 220 468 9180).';
        }
        return null;
    }

    /**
     * Valida el formulario de solicitud de cotización (`cotizar.html`).
     * @param {object} datos
     * @returns {{ valido: boolean, errores: Record<string, string>, limpio: object }}
     */
    static validarCotizacion(datos) {
        const errores = {};

        const nombre = String(datos.nombre || '').trim();
        const empresa = String(datos.empresa || '').trim();
        const correo = String(datos.correo || '').trim();
        const telefono = String(datos.telefono || '').trim();
        const plan = String(datos.plan || '').trim();
        const fechaVisita = String(datos.fecha_visita || '').trim();
        const horaContacto = String(datos.hora_contacto || '').trim();
        const mensaje = String(datos.mensaje || '').trim();

        // Nombre completo
        if (!nombre) {
            errores.nombre = 'El nombre completo es obligatorio.';
        } else if (nombre.length < 2) {
            errores.nombre = 'El nombre debe tener al menos 2 caracteres.';
        } else if (nombre.length > 80) {
            errores.nombre = 'El nombre no puede exceder 80 caracteres.';
        }

        // Empresa
        if (!empresa) {
            errores.empresa = 'El nombre de la empresa es obligatorio.';
        } else if (empresa.length < 2) {
            errores.empresa = 'La empresa debe tener al menos 2 caracteres.';
        } else if (empresa.length > 100) {
            errores.empresa = 'La empresa no puede exceder 100 caracteres.';
        }

        // Correo electrónico
        if (!correo) {
            errores.correo = 'El correo electrónico es obligatorio.';
        } else if (correo.length > 120) {
            errores.correo = 'El correo no puede exceder 120 caracteres.';
        } else if (!REGEX.CORREO.test(correo)) {
            errores.correo = 'Ingresa un correo electrónico válido (ej. nombre@empresa.com).';
        }

        // Teléfono (obligatorio y validado con RegExp)
        const errorTel = Validador.validarTelefono(telefono, true);
        if (errorTel) errores.telefono = errorTel;

        // Plan
        if (!plan) {
            errores.plan = 'Selecciona un plan de interés.';
        } else if (plan.length > 60) {
            errores.plan = 'El plan seleccionado no es válido.';
        }

        // Fecha tentativa de visita/implementación (no anterior a hoy)
        const errorFecha = Validador.validarFechaNoPasada(fechaVisita);
        if (errorFecha) errores.fecha_visita = errorFecha;

        // Hora preferida de contacto (RegExp HH:MM)
        if (!horaContacto) {
            errores.hora_contacto = 'Indica un horario preferido de contacto (HH:MM).';
        } else if (!REGEX.HORA_24.test(horaContacto)) {
            errores.hora_contacto = 'Formato de hora inválido. Usa HH:MM en 24 h (ej. 10:30).';
        }

        // Mensaje opcional con longitud máxima
        if (mensaje.length > 500) {
            errores.mensaje = `El mensaje supera el máximo de 500 caracteres (${mensaje.length}/500).`;
        }

        return {
            valido: Object.keys(errores).length === 0,
            errores,
            limpio: {
                nombre,
                empresa,
                correo,
                telefono,
                plan,
                fecha_visita: fechaVisita,
                hora_contacto: horaContacto,
                mensaje
            }
        };
    }

    /**
     * Valida el formulario de facturación y pago (`pago.html`).
     * @param {object} datos
     * @returns {{ valido: boolean, errores: Record<string, string>, limpio: object }}
     */
    static validarPago(datos) {
        const errores = {};

        const razonSocial = String(datos.razon_social || '').trim();
        const rfc = String(datos.rfc || '').trim().toUpperCase();
        const correo = String(datos.correo || '').trim();
        const telefono = String(datos.telefono || '').trim();
        const fechaInstalacion = String(datos.fecha_instalacion || '').trim();
        const cardDigits = String(datos.card_num || '').replace(/\D/g, '');
        const cardExp = String(datos.card_exp || '').trim();
        const cardCvv = String(datos.card_cvv || '').replace(/\D/g, '');

        // Razón Social
        if (!razonSocial) {
            errores.razon_social = 'La razón social o nombre de empresa es obligatoria.';
        } else if (razonSocial.length < 2) {
            errores.razon_social = 'Debe tener al menos 2 caracteres.';
        } else if (razonSocial.length > 120) {
            errores.razon_social = 'La razón social no puede exceder 120 caracteres.';
        }

        // RFC mexicano con RegExp
        if (!rfc) {
            errores.rfc = 'El RFC es obligatorio para facturación.';
        } else if (rfc.length < 12 || rfc.length > 13) {
            errores.rfc = 'El RFC debe tener 12 (moral) o 13 (física) caracteres.';
        } else if (!REGEX.RFC.test(rfc)) {
            errores.rfc = 'Formato de RFC inválido (ej. ABC123456XYZ).';
        }

        // Correo
        if (!correo) {
            errores.correo = 'El correo de facturación es obligatorio.';
        } else if (correo.length > 120) {
            errores.correo = 'El correo no puede exceder 120 caracteres.';
        } else if (!REGEX.CORREO.test(correo)) {
            errores.correo = 'Ingresa un correo electrónico válido.';
        }

        // Teléfono
        const errorTel = Validador.validarTelefono(telefono, true);
        if (errorTel) errores.telefono = errorTel;

        // Fecha deseada de instalación (no anterior a hoy)
        const errorFecha = Validador.validarFechaNoPasada(fechaInstalacion);
        if (errorFecha) errores.fecha_instalacion = errorFecha;

        // Tarjeta (solo se valida en cliente; jamás se guarda el número completo)
        if (cardDigits.length !== 16) {
            errores.card_num = 'Ingresa exactamente los 16 dígitos de la tarjeta.';
        }

        // Vencimiento MM/AA y que no esté vencida
        if (!REGEX.VENCIMIENTO_TARJETA.test(cardExp)) {
            errores.card_exp = 'Usa formato válido MM/AA (ej. 08/28).';
        } else {
            const [mesExp, anioCorto] = cardExp.split('/').map(Number);
            const anioExp = 2000 + anioCorto;
            const ahora = new Date();
            const anioActual = ahora.getFullYear();
            const mesActual = ahora.getMonth() + 1;
            if (anioExp < anioActual || (anioExp === anioActual && mesExp < mesActual)) {
                errores.card_exp = 'La tarjeta ingresada está vencida.';
            }
        }

        // CVV
        if (!REGEX.CVV.test(cardCvv)) {
            errores.card_cvv = 'El CVV debe tener 3 o 4 dígitos numéricos.';
        }

        return {
            valido: Object.keys(errores).length === 0,
            errores,
            limpio: {
                razon_social: razonSocial,
                rfc,
                correo,
                telefono,
                fecha_instalacion: fechaInstalacion,
                ultimos_4_digitos: cardDigits.slice(-4)
            }
        };
    }

    /**
     * Valida los datos de un cliente industrial en el panel admin.
     * @param {object} datos
     * @returns {{ valido: boolean, errores: Record<string, string>, limpio: object }}
     */
    static validarCliente(datos) {
        const errores = {};
        const razonSocial = String(datos.razon_social || '').trim();
        const rfc = String(datos.rfc || '').trim().toUpperCase();
        const contactoNombre = String(datos.contacto_nombre || '').trim();
        const correo = String(datos.correo || '').trim();
        const telefono = String(datos.telefono || '').trim();
        const planActivo = String(datos.plan_activo || 'Vigilante').trim();
        const camaras = Number(datos.camaras_autorizadas);
        const estado = String(datos.estado || 'activo').trim();

        if (!razonSocial || razonSocial.length < 2) {
            errores.razon_social = 'La razón social es obligatoria (mín. 2 caracteres).';
        } else if (razonSocial.length > 120) {
            errores.razon_social = 'Máximo 120 caracteres.';
        }

        if (rfc && !REGEX.RFC.test(rfc)) {
            errores.rfc = 'El RFC no cumple con el formato oficial SAT.';
        }

        if (!contactoNombre || contactoNombre.length < 2) {
            errores.contacto_nombre = 'El nombre de contacto es obligatorio.';
        } else if (contactoNombre.length > 80) {
            errores.contacto_nombre = 'Máximo 80 caracteres.';
        }

        if (!correo || !REGEX.CORREO.test(correo)) {
            errores.correo = 'Ingresa un correo electrónico válido.';
        }

        const errTel = Validador.validarTelefono(telefono, false);
        if (errTel) errores.telefono = errTel;

        if (!Number.isInteger(camaras) || camaras < 1 || camaras > 500) {
            errores.camaras_autorizadas = 'Indica un número entero de cámaras entre 1 y 500.';
        }

        return {
            valido: Object.keys(errores).length === 0,
            errores,
            limpio: {
                razon_social: razonSocial,
                rfc: rfc || null,
                contacto_nombre: contactoNombre,
                correo,
                telefono: telefono || null,
                plan_activo: planActivo,
                camaras_autorizadas: camaras,
                estado
            }
        };
    }
}
