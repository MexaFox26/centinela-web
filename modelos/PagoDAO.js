/**
 * ============================================================================
 * CENTINELA AI - DAO de Pagos / Pedidos (Patrón DAO)
 * Archivo: modelos/PagoDAO.js
 * ============================================================================
 * Centraliza todas las operaciones CRUD sobre la tabla `pedidos` en Supabase.
 * SEGURIDAD: Jamás almacena números completos de tarjeta, fechas de vencimiento
 * ni códigos CVV; únicamente guarda metadatos de facturación y últimos 4 dígitos.
 */

import { Conexion } from '../config/Conexion.js';
import { generarFolioPedido } from '../utils/seguridad.js';

export class PagoDAO {
    static TABLA = 'pedidos';

    /**
     * Lista todos los pedidos registrados en orden descendente por fecha.
     * @returns {Promise<Array<object>>}
     */
    static async listar() {
        const db = Conexion.obtener();
        const { data, error } = await db
            .from(PagoDAO.TABLA)
            .select('*')
            .order('created_at', { ascending: false });

        if (error) throw error;
        return data || [];
    }

    /**
     * Busca un pedido específico por su ID.
     * @param {string} id
     * @returns {Promise<object|null>}
     */
    static async buscar(id) {
        const db = Conexion.obtener();
        const { data, error } = await db
            .from(PagoDAO.TABLA)
            .select('*')
            .eq('id', id)
            .maybeSingle();

        if (error) throw error;
        return data;
    }

    /**
     * Registra un nuevo pedido de adquisición en la tabla `pedidos`.
     * @param {object} datos
     * @returns {Promise<object>}
     */
    static async insertar({
        razon_social,
        rfc,
        correo,
        telefono,
        plan_slug,
        plan_nombre,
        monto_mxn,
        ultimos_4_digitos
    }) {
        const db = Conexion.obtener();
        const folio = generarFolioPedido();

        const payload = {
            folio,
            razon_social: razon_social.trim(),
            rfc: rfc.trim().toUpperCase(),
            correo: correo.trim(),
            telefono: telefono ? telefono.trim() : null,
            plan_slug,
            plan_nombre,
            monto_mxn: Number(monto_mxn),
            ultimos_4_digitos: ultimos_4_digitos || null,
            metodo_pago: 'tarjeta_simulada',
            estado_pago: 'pendiente'
        };

        const { error } = await db.from(PagoDAO.TABLA).insert([payload]);
        if (error) throw error;
        return payload;
    }

    /**
     * Actualiza los datos o el estado de un pedido existente.
     * @param {string} id
     * @param {object} cambios
     * @returns {Promise<object|null>}
     */
    static async actualizar(id, cambios) {
        const db = Conexion.obtener();
        const { data, error } = await db
            .from(PagoDAO.TABLA)
            .update(cambios)
            .eq('id', id)
            .select()
            .maybeSingle();

        if (error) throw error;
        return data;
    }

    /**
     * Elimina un pedido por su ID.
     * @param {string} id
     * @returns {Promise<void>}
     */
    static async eliminar(id) {
        const db = Conexion.obtener();
        const { error } = await db
            .from(PagoDAO.TABLA)
            .delete()
            .eq('id', id);

        if (error) throw error;
    }
}
