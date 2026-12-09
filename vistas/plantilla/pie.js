/**
 * ============================================================================
 * CENTINELA AI - Plantilla reutilizable de Pie de Página (Patrón Template)
 * Archivo: vistas/plantilla/pie.js
 * ============================================================================
 * Inyecta el <footer> global en todas las páginas principales con el año
 * generado dinámicamente mediante `new Date().getFullYear()`.
 */

import { e } from '../../utils/seguridad.js';

/**
 * Renderiza el pie de página global en el contenedor indicado.
 * @param {object} opciones
 * @param {string} [opciones.contenedorId='app-footer'] - ID del contenedor destino.
 * @param {boolean} [opciones.animarReveal=false] - Si true aplica clase .reveal para index.html.
 */
export function renderizarPie({
    contenedorId = 'app-footer',
    animarReveal = false
} = {}) {
    const contenedor = document.getElementById(contenedorId);
    if (!contenedor) return;

    // Año dinámico actual obtenido desde JavaScript
    const anioActual = new Date().getFullYear();
    const claseReveal = animarReveal ? ' reveal active' : '';

    contenedor.innerHTML = `
        <footer class="main-footer${claseReveal}">
            <div class="footer-container">
                <div class="footer-column branding">
                    <div class="brand">CENTINEL<span>AI</span></div>
                    <p class="footer-description">Líderes en vigilancia autónoma. Protegemos lo más valioso de su industria: su gente.</p>
                    <p class="footer-slogan">VISIÓN TOTAL, CERO RIESGO</p>
                </div>
                <div class="footer-column contact">
                    <h3>Contáctanos</h3>
                    <p><i class="fas fa-envelope"></i> centinelaprt@gmail.com</p>
                    <p><i class="fas fa-phone"></i> +52 220 468 9180</p>
                    <p><i class="fas fa-map-marker-alt"></i> Tehuacán, Puebla, México</p>
                </div>
                <div class="footer-column social">
                    <h3>Síguenos</h3>
                    <div class="social-icons">
                        <a href="https://wa.me/522204689180" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp"><i class="fab fa-whatsapp"></i></a>
                        <a href="https://www.facebook.com/profile.php?id=61573024825916" target="_blank" rel="noopener noreferrer" aria-label="Facebook"><i class="fab fa-facebook-f"></i></a>
                        <a href="https://www.instagram.com/centinelaimx" target="_blank" rel="noopener noreferrer" aria-label="Instagram"><i class="fab fa-instagram"></i></a>
                        <a href="https://www.tiktok.com/@centinelai.mx" target="_blank" rel="noopener noreferrer" aria-label="TikTok"><i class="fab fa-tiktok"></i></a>
                    </div>
                </div>
            </div>
            <div class="footer-bottom">
                <p>
                    &copy; ${e(anioActual)} Centinela AI. Tehuacán, Puebla. |
                    <a href="index.html?ruta=admin" class="admin-footer-link">
                        <i class="fas fa-lock"></i> Panel Admin
                    </a>
                </p>
                <p class="dev-credits">
                    Desarrollado por: Jose Maria Castilla Balderas, Marco Antonio Rivera Del Angel, Victor Hugo Nieto Morales, Juan Carlos Fierro Camarillo y Martha Alejandra Brenes Esparragoza.
                </p>
            </div>
        </footer>
    `;
}
