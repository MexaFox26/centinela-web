/**
 * ============================================================================
 * CENTINELA AI - Punto de entrada principal (Front Controller -> Inicio)
 * Archivo: index.js
 * ============================================================================
 * Ejecuta el Front Controller para despachar `?ruta=...` y, si corresponde
 * mostrar la página de inicio, arranca el `InicioController`.
 */

import { FrontController } from './controladores/FrontController.js';
import { InicioController } from './controladores/InicioController.js';

// 1. Despachar ruta centralizada (?ruta=cotizar, ?ruta=pago, ?ruta=admin, o 404 si no existe)
const fueRedirigido = FrontController.despachar('index.html');

// 2. Si permanecemos en index.html, inicializamos el controlador de la vista Inicio
if (!fueRedirigido) {
    document.addEventListener('DOMContentLoaded', () => {
        InicioController.iniciar();
    });
}
