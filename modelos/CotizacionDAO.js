/**
 * ============================================================================
 * CENTINELA AI - DAO de Cotizaciones (Patrón DAO)
 * Archivo: modelos/CotizacionDAO.js
 * ============================================================================
 * Centraliza todas las operaciones CRUD sobre la tabla `cotizaciones` en Supabase:
 * listar, buscar, insertar, actualizar y eliminar.
 * Ninguna vista HTML realiza llamadas directas a Supabase.
 */

import { Conexion } from '../config/Conexion.js';

export class CotizacionDAO {
    static TABLA = 'cotizaciones';

    /**
     * Obtiene todas las cotizaciones ordenadas de la más reciente a la más antigua.
     * @returns {Promise<Array<object>>}
     */
    static async listar() {
        const db = Conexion.obtener();
        const { data, error } = await db
            .from(CotizacionDAO.TABLA)
            .select('*')
            .order('created_at', { ascending: false });

        if (error) throw error;
        return data || [];
    }

    /**
     * Busca una cotización específica por su ID (UUID).
     * @param {string} id
     * @returns {Promise<object|null>}
     */
    static async buscar(id) {
        const db = Conexion.obtener();
        const { data, error } = await db
            .from(CotizacionDAO.TABLA)
            .select('*')
            .eq('id', id)
            .maybeSingle();

        if (error) throw error;
        return data;
    }

    /**
     * Inserta una nueva solicitud de cotización desde el formulario público.
     * Incluye la fecha y horario solicitados dentro del mensaje para compatibilidad
     * directa con el esquema actual de PostgreSQL en Supabase.
     * @param {object} datos
     * @returns {Promise<object>}
     */
    static async insertar({
        nombre,
        empresa,
        correo,
        telefono,
        plan,
        fecha_visita,
        hora_contacto,
        mensaje
    }) {
        const db = Conexion.obtener();

        const prefijoAgenda =
            fecha_visita || hora_contacto
                ? `[Fecha solicitada: ${fecha_visita || 'N/A'} | Hora: ${hora_contacto || 'N/A'}]`
                : '';

        const mensajeFinal = [prefijoAgenda, mensaje ? mensaje.trim() : '']
            .filter(Boolean)
            .join('\n');

        const payload = {
            nombre: nombre.trim(),
            empresa: empresa.trim(),
            correo: correo ? correo.trim() : null,
            telefono: telefono ? telefono.trim() : null,
            plan: plan.trim(),
            mensaje: mensajeFinal || null
        };

        const { error } = await db.from(CotizacionDAO.TABLA).insert([payload]);
        if (error) throw error;
        return payload;
    }

    /**
     * Actualiza campos de una cotización existente (estado, datos de contacto, notas).
     * @param {string} id
     * @param {object} cambios
     * @returns {Promise<object|null>}
     */
    static async actualizar(id, cambios) {
        const db = Conexion.obtener();
        const { data, error } = await db
            .from(CotizacionDAO.TABLA)
            .update(cambios)
            .eq('id', id)
            .select()
            .maybeSingle();

        if (error) throw error;
        return data;
    }

    /**
     * Elimina una cotización por su ID.
     * @param {string} id
     * @returns {Promise<void>}
     */
    static async eliminar(id) {
        const db = Conexion.obtener();
        const { error } = await db
            .from(CotizacionDAO.TABLA)
            .delete()
            .eq('id', id);

        if (error) throw error;
    }
}
