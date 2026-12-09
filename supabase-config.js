/**
 * ============================================================================
 * CENTINELA AI - Puente de compatibilidad hacia el Singleton `config/Conexion.js`
 * Archivo: supabase-config.js
 * ============================================================================
 * Tras la refactorización a arquitectura MVC + Singleton + DAO, toda la
 * configuración central de Supabase vive exclusivamente en `config/Conexion.js`
 * y las operaciones CRUD en `modelos/*DAO.js`.
 *
 * Este módulo re-exporta `Conexion` por si algún script externo lo importa.
 */

export { Conexion } from './config/Conexion.js';
