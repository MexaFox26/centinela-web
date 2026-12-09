/**
 * ============================================================================
 * CENTINELA AI - Patrón Singleton para conexión a Supabase
 * Archivo: config/Conexion.js
 * ============================================================================
 * Garantiza que exista UNA ÚNICA instancia compartida del cliente de Supabase
 * durante todo el ciclo de vida de la aplicación.
 *
 * SEGURIDAD:
 * - Solo se utiliza la URL del proyecto y la clave pública (publishable / anon).
 * - NUNCA se deben colocar claves secretas (service_role) en el frontend.
 * - La protección real de los datos recae en Row Level Security (RLS) en PostgreSQL.
 */

const SUPABASE_URL = 'https://uchuhpxnrgstzmijdxmr.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_a7bQGbWKAp2r3l9_49juZw_8Lo7IsMX';

export class Conexion {
    /** @type {import('@supabase/supabase-js').SupabaseClient | null} */
    static #instancia = null;

    /**
     * Constructor privado conceptual: impide instanciar la clase directamente.
     */
    constructor() {
        throw new Error('Usa Conexion.obtener() en lugar de new Conexion().');
    }

    /**
     * Indica si las credenciales públicas y el SDK de Supabase están disponibles.
     * @returns {boolean}
     */
    static estaConfigurada() {
        return (
            Boolean(SUPABASE_URL && SUPABASE_ANON_KEY) &&
            !SUPABASE_URL.includes('TU-PROYECTO') &&
            !SUPABASE_ANON_KEY.includes('TU-SUPABASE-ANON-KEY') &&
            typeof window !== 'undefined' &&
            typeof window.supabase !== 'undefined' &&
            typeof window.supabase.createClient === 'function'
        );
    }

    /**
     * Devuelve la única instancia activa del cliente de Supabase (Patrón Singleton).
     * Si aún no existe, la crea una sola vez y la reutiliza en llamadas posteriores.
     * @returns {object} Cliente de Supabase listo para consultar tablas y Auth.
     */
    static obtener() {
        if (!Conexion.estaConfigurada()) {
            throw new Error(
                'La conexión a Supabase no está configurada o falta cargar el SDK de Supabase.'
            );
        }

        if (!Conexion.#instancia) {
            Conexion.#instancia = window.supabase.createClient(
                SUPABASE_URL,
                SUPABASE_ANON_KEY
            );
        }

        return Conexion.#instancia;
    }
}
