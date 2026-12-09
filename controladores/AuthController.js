/**
 * ============================================================================
 * CENTINELA AI - Controlador de Sesiones y Autenticación (MVC - Controlador)
 * Archivo: controladores/AuthController.js
 * ============================================================================
 * Gestiona el inicio de sesión (login), cierre de sesión (logout) y la
 * verificación estricta de permisos de administrador (`rol === 'admin'`)
 * utilizando el Singleton `Conexion.obtener()`.
 */

import { Conexion } from '../config/Conexion.js';

export class AuthController {
    /**
     * Inicia sesión con correo y contraseña mediante Supabase Auth.
     * @param {string} email
     * @param {string} password
     * @returns {Promise<object>}
     */
    static async iniciarSesion(email, password) {
        const db = Conexion.obtener();
        const { data, error } = await db.auth.signInWithPassword({
            email: String(email || '').trim(),
            password: String(password || '')
        });
        if (error) throw error;
        return data;
    }

    /**
     * Cierra la sesión activa en Supabase Auth.
     * @returns {Promise<void>}
     */
    static async cerrarSesion() {
        const db = Conexion.obtener();
        const { error } = await db.auth.signOut();
        if (error) throw error;
    }

    /**
     * Obtiene la sesión actual almacenada por Supabase Auth.
     * @returns {Promise<object|null>}
     */
    static async obtenerSesion() {
        const db = Conexion.obtener();
        const { data, error } = await db.auth.getSession();
        if (error) throw error;
        return data.session;
    }

    /**
     * Consulta el perfil del usuario autenticado en la tabla `perfiles`.
     * @param {string} userId
     * @returns {Promise<object|null>}
     */
    static async obtenerPerfil(userId) {
        const db = Conexion.obtener();
        const { data, error } = await db
            .from('perfiles')
            .select('*')
            .eq('id', userId)
            .maybeSingle();
        if (error) throw error;
        return data;
    }

    /**
     * Verifica que exista una sesión activa Y que el usuario tenga rol `admin`.
     * Si el usuario está autenticado pero NO es admin, cierra su sesión por seguridad.
     * @returns {Promise<{ autenticado: boolean, sesion: object|null, perfil: object|null, motivo?: string }>}
     */
    static async verificarAccesoAdmin() {
        if (!Conexion.estaConfigurada()) {
            return {
                autenticado: false,
                sesion: null,
                perfil: null,
                motivo: 'no_configurado'
            };
        }

        const sesion = await AuthController.obtenerSesion();
        if (!sesion?.user) {
            return {
                autenticado: false,
                sesion: null,
                perfil: null,
                motivo: 'sin_sesion'
            };
        }

        const perfil = await AuthController.obtenerPerfil(sesion.user.id);
        if (!perfil || perfil.rol !== 'admin') {
            await AuthController.cerrarSesion();
            return {
                autenticado: false,
                sesion: null,
                perfil: null,
                motivo: 'sin_permisos'
            };
        }

        return {
            autenticado: true,
            sesion,
            perfil
        };
    }
}
