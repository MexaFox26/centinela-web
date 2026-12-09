/**
 * ============================================================================
 * CENTINELA AI - DAO de Clientes Industriales (Patrón DAO)
 * Archivo: modelos/ClienteDAO.js
 * ============================================================================
 * Centraliza las operaciones CRUD sobre la tabla `clientes` en Supabase.
 */

import { Conexion } from '../config/Conexion.js';

export class ClienteDAO {
    static TABLA = 'clientes';

    /**
     * Lista todos los clientes registrados en orden descendente por fecha de alta.
     * @returns {Promise<Array<object>>}
     */
    static async listar() {
        const db = Conexion.obtener();
        const { data, error } = await db
            .from(ClienteDAO.TABLA)
            .select('*')
            .order('created_at', { ascending: false });

        if (error) throw error;
        return data || [];
    }

    /**
     * Busca un cliente por su ID.
     * @param {string} id
     * @returns {Promise<object|null>}
     */
    static async buscar(id) {
        const db = Conexion.obtener();
        const { data, error } = await db
            .from(ClienteDAO.TABLA)
            .select('*')
            .eq('id', id)
            .maybeSingle();

        if (error) throw error;
        return data;
    }

    /**
     * Inserta un nuevo cliente industrial.
     * @param {object} payload
     * @returns {Promise<object>}
     */
    static async insertar(payload) {
        const db = Conexion.obtener();
        const { data, error } = await db
            .from(ClienteDAO.TABLA)
            .insert([payload])
            .select()
            .single();

        if (error) throw error;
        return data;
    }

    /**
     * Actualiza los datos de un cliente existente.
     * @param {string} id
     * @param {object} cambios
     * @returns {Promise<object|null>}
     */
    static async actualizar(id, cambios) {
        const db = Conexion.obtener();
        const { data, error } = await db
            .from(ClienteDAO.TABLA)
            .update(cambios)
            .eq('id', id)
            .select()
            .maybeSingle();

        if (error) throw error;
        return data;
    }

    /**
     * Elimina un cliente por su ID.
     * @param {string} id
     * @returns {Promise<void>}
     */
    static async eliminar(id) {
        const db = Conexion.obtener();
        const { error } = await db
            .from(ClienteDAO.TABLA)
            .delete()
            .eq('id', id);

        if (error) throw error;
    }
}
