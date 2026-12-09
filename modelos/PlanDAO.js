/**
 * ============================================================================
 * CENTINELA AI - DAO para el catálogo de Planes (Patrón DAO)
 * Archivo: modelos/PlanDAO.js
 * ============================================================================
 * Encapsula las consultas a la tabla `planes` en Supabase utilizando el
 * Singleton `Conexion.obtener()`.
 */

import { Conexion } from '../config/Conexion.js';

export class PlanDAO {
    static TABLA = 'planes';

    /**
     * Lista todos los planes activos ordenados por el campo `orden`.
     * @returns {Promise<Array<object>>}
     */
    static async listar() {
        const db = Conexion.obtener();
        const { data, error } = await db
            .from(PlanDAO.TABLA)
            .select('*')
            .eq('activo', true)
            .order('orden', { ascending: true });

        if (error) throw error;
        return data || [];
    }

    /**
     * Busca un plan activo por su slug (ej. "Vigilante" o "Comando").
     * @param {string} slug
     * @returns {Promise<object|null>}
     */
    static async buscarPorSlug(slug) {
        const db = Conexion.obtener();
        const { data, error } = await db
            .from(PlanDAO.TABLA)
            .select('*')
            .ilike('slug', slug)
            .eq('activo', true)
            .maybeSingle();

        if (error) throw error;
        return data;
    }
}
