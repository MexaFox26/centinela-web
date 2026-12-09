/**
 * ============================================================================
 * CENTINELA AI - Controlador de la Página de Inicio (MVC - Capa Controlador)
 * Archivo: controladores/InicioController.js
 * ============================================================================
 * Coordina las plantillas globales, las animaciones visuales de la landing y
 * la carga de planes desde Supabase a través de `PlanDAO`.
 */

import { Conexion } from '../config/Conexion.js';
import { PlanDAO } from '../modelos/PlanDAO.js';
import { InicioVista } from '../vistas/InicioVista.js';
import { renderizarEncabezado } from '../vistas/plantilla/encabezado.js';
import { renderizarPie } from '../vistas/plantilla/pie.js';

export class InicioController {
    /**
     * Inicializa la página principal.
     */
    static async iniciar() {
        // 1. Inyectar plantillas reutilizables de encabezado y pie
        renderizarEncabezado({ paginaActual: 'inicio' });
        renderizarPie({ animarReveal: true });

        // 2. Activar animaciones de aparición al hacer scroll
        InicioController.#iniciarObservadorScroll();

        // 3. Activar fondo de partículas si la librería cargó correctamente
        InicioController.#iniciarParticulas();

        // 4. Sincronizar planes desde Supabase mediante el DAO (con respaldo estático)
        await InicioController.#cargarPlanes();
    }

    /**
     * Observa elementos `.reveal` para animarlos al entrar en pantalla.
     */
    static #iniciarObservadorScroll() {
        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add('active');
                    }
                });
            },
            { threshold: 0.1 }
        );

        document.querySelectorAll('.reveal').forEach((el) => observer.observe(el));
    }

    /**
     * Configura particles.js preservando exactamente el estilo visual original.
     */
    static #iniciarParticulas() {
        if (typeof window.particlesJS !== 'function') return;

        window.particlesJS('particles-js', {
            particles: {
                number: { value: 80, density: { enable: true, value_area: 800 } },
                color: { value: '#00f2ff' },
                shape: { type: 'circle' },
                opacity: { value: 0.5, random: false },
                size: { value: 3, random: true },
                line_linked: {
                    enable: true,
                    distance: 150,
                    color: '#00f2ff',
                    opacity: 0.4,
                    width: 1
                },
                move: {
                    enable: true,
                    speed: 2,
                    direction: 'none',
                    random: false,
                    straight: false,
                    out_mode: 'out',
                    bounce: false
                }
            },
            interactivity: {
                detect_on: 'canvas',
                events: {
                    onhover: { enable: true, mode: 'grab' },
                    onclick: { enable: true, mode: 'push' },
                    resize: true
                },
                modes: {
                    grab: { distance: 140, line_linked: { opacity: 1 } },
                    push: { particles_nb: 4 }
                }
            },
            retina_detect: true
        });
    }

    /**
     * Obtiene los planes activos desde `PlanDAO` y los pasa a `InicioVista`.
     */
    static async #cargarPlanes() {
        if (!Conexion.estaConfigurada()) return;
        try {
            const planes = await PlanDAO.listar();
            InicioVista.renderizarPlanes(planes);
        } catch (err) {
            console.warn('Mostrando planes estáticos por defecto:', err.message);
        }
    }
}
