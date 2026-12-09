/**
 * ============================================================================
 * CENTINELA AI - Vista del Panel Administrativo (MVC - Capa Vista)
 * Archivo: vistas/AdminVista.js
 * ============================================================================
 * Renderiza dinámicamente:
 * - KPIs globales y contadores filtrados con mensajes condicionales de alerta.
 * - Enlaces de filtro por estado mediante parámetros GET (?estado=...).
 * - Tablas de Cotizaciones, Pedidos y Clientes con clases CSS por estado
 *   (`.estado-pendiente`, `.estado-realizada`, `.estado-pagada`, `.estado-cancelada`).
 * - Modal de edición de registros y escape estricto anti-XSS mediante `e()`.
 */

import { e, formatearFechaHora, formatearMXN } from '../utils/seguridad.js';

export class AdminVista {
    /**
     * Mapea el estado de base de datos de una cotización a clase CSS y etiqueta visual.
     * @param {string} estadoBD
     * @returns {{ clase: string, etiqueta: string }}
     */
    static obtenerMetaEstadoCotizacion(estadoBD) {
        switch (estadoBD) {
            case 'pendiente':
                return { clase: 'estado-pendiente', etiqueta: 'Pendiente' };
            case 'contactado':
                return { clase: 'estado-realizada', etiqueta: 'Contactada' };
            case 'cerrado':
            case 'realizada':
                return { clase: 'estado-realizada', etiqueta: 'Realizada' };
            case 'descartado':
            case 'cancelada':
                return { clase: 'estado-cancelada', etiqueta: 'Cancelada' };
            default:
                return { clase: 'estado-pendiente', etiqueta: estadoBD || 'Pendiente' };
        }
    }

    /**
     * Mapea el estado de base de datos de un pedido a clase CSS y etiqueta visual.
     * @param {string} estadoBD
     * @returns {{ clase: string, etiqueta: string }}
     */
    static obtenerMetaEstadoPedido(estadoBD) {
        switch (estadoBD) {
            case 'pendiente':
                return { clase: 'estado-pendiente', etiqueta: 'Pendiente' };
            case 'confirmado':
            case 'pagada':
            case 'realizada':
                return { clase: 'estado-pagada', etiqueta: 'Pagada' };
            case 'cancelado':
            case 'cancelada':
                return { clase: 'estado-cancelada', etiqueta: 'Cancelada' };
            default:
                return { clase: 'estado-pendiente', etiqueta: estadoBD || 'Pendiente' };
        }
    }

    /**
     * Mapea el estado de un cliente a clase CSS y etiqueta visual.
     * @param {string} estadoBD
     * @returns {{ clase: string, etiqueta: string }}
     */
    static obtenerMetaEstadoCliente(estadoBD) {
        switch (estadoBD) {
            case 'activo':
                return { clase: 'estado-realizada', etiqueta: 'Activo' };
            case 'suspendido':
                return { clase: 'estado-pendiente', etiqueta: 'Suspendido' };
            case 'inactivo':
                return { clase: 'estado-cancelada', etiqueta: 'Inactivo' };
            default:
                return { clase: 'estado-pendiente', etiqueta: estadoBD || 'Activo' };
        }
    }

    /**
     * Muestra la vista de login o el dashboard según el estado de la sesión.
     * @param {boolean} autenticado
     * @param {string} [correoUsuario='']
     */
    static alternarVistas(autenticado, correoUsuario = '') {
        const loginView = document.getElementById('login-view');
        const dashboardView = document.getElementById('dashboard-view');
        const userLabel = document.getElementById('admin-user-email');

        if (loginView) loginView.hidden = autenticado;
        if (dashboardView) dashboardView.hidden = !autenticado;
        if (userLabel) userLabel.textContent = correoUsuario;
    }

    static mostrarAviso(elementId, tipo, mensajeHtml) {
        const el = document.getElementById(elementId);
        if (!el) return;
        el.className = `form-status ${tipo}`;
        el.innerHTML = mensajeHtml;
        el.hidden = false;
    }

    static ocultarAviso(elementId) {
        const el = document.getElementById(elementId);
        if (el) el.hidden = true;
    }

    /**
     * Muestra los KPIs principales en la parte superior del panel.
     */
    static renderizarKPIs({ cotizaciones, pedidos, clientes }) {
        const pendCot = cotizaciones.filter((c) => c.estado === 'pendiente').length;
        const pendPed = pedidos.filter((p) => p.estado_pago === 'pendiente').length;
        const ingresosConfirmados = pedidos
            .filter((p) => p.estado_pago === 'confirmado')
            .reduce((sum, p) => sum + Number(p.monto_mxn || 0), 0);
        const clientesActivos = clientes.filter((c) => c.estado === 'activo').length;

        document.getElementById('kpi-cotizaciones').textContent = cotizaciones.length;
        document.getElementById('kpi-cotizaciones-pend').textContent = `${pendCot} pendientes`;
        document.getElementById('kpi-pedidos').textContent = pedidos.length;
        document.getElementById('kpi-ingresos').textContent = `${formatearMXN(ingresosConfirmados)} (${pendPed} pend.)`;
        document.getElementById('kpi-clientes').textContent = clientes.length;
        document.getElementById('kpi-clientes-activos').textContent = `${clientesActivos} activos`;
    }

    /**
     * Renderiza el panel dinámico de contadores filtrados y alerta condicional
     * (0 pendientes, 1-3 pendientes, o más de 3 pendientes).
     */
    static renderizarAlertaContadores({
        tabActiva,
        totalGeneral,
        totalFiltrados,
        totalPendientes,
        estadoFiltro,
        busqueda
    }) {
        const banner = document.getElementById('dynamic-counter-banner');
        if (!banner) return;

        const nombresTab = {
            cotizaciones: 'cotizaciones',
            pedidos: 'pedidos',
            clientes: 'clientes'
        };
        const entidad = nombresTab[tabActiva] || 'registros';

        let claseAlerta = 'alerta-info';
        let icono = 'fa-circle-info';
        let mensajeCondicional = `Tienes <strong>${totalPendientes}</strong> ${e(entidad)} pendiente(s) por atender.`;

        if (totalPendientes === 0) {
            claseAlerta = 'alerta-ok';
            icono = 'fa-circle-check';
            mensajeCondicional = `¡Todo al día! Tienes <strong>0</strong> ${e(entidad)} pendientes en esta vista.`;
        } else if (totalPendientes > 3) {
            claseAlerta = 'alerta-urgente';
            icono = 'fa-triangle-exclamation';
            mensajeCondicional = `¡Atención prioritaria! Hay <strong>${totalPendientes}</strong> ${e(entidad)} pendientes (más de 3 acumulados).`;
        }

        const textoFiltro = estadoFiltro && estadoFiltro !== 'todas'
            ? ` | Estado: <code>${e(estadoFiltro)}</code>`
            : '';
        const textoBusqueda = busqueda
            ? ` | Búsqueda: <code>${e(busqueda)}</code>`
            : '';

        banner.className = `admin-alert-banner ${claseAlerta}`;
        banner.innerHTML = `
            <div class="alert-banner-left">
                <i class="fas ${icono}"></i>
                <span>${mensajeCondicional}</span>
            </div>
            <div class="alert-banner-stats">
                <span class="counter-chip">Mostrando: <strong>${totalFiltrados}</strong> de <strong>${totalGeneral}</strong></span>
                <span class="counter-chip">Pendientes visibles: <strong>${totalPendientes}</strong></span>
                <span class="counter-meta">${textoFiltro}${textoBusqueda}</span>
            </div>
        `;
    }

    /**
     * Genera los enlaces de filtro por estado usando parámetros GET reales en la URL.
     */
    static renderizarFiltrosGET({ tabActiva, estadoFiltro, busqueda }) {
        const contenedor = document.getElementById('status-filter-bar');
        if (!contenedor) return;

        const opcionesPorTab = {
            cotizaciones: [
                { valor: '', etiqueta: 'Todas' },
                { valor: 'pendiente', etiqueta: 'Pendientes' },
                { valor: 'realizada', etiqueta: 'Realizadas' },
                { valor: 'cancelada', etiqueta: 'Canceladas' }
            ],
            pedidos: [
                { valor: '', etiqueta: 'Todos' },
                { valor: 'pendiente', etiqueta: 'Pendientes' },
                { valor: 'pagada', etiqueta: 'Pagadas' },
                { valor: 'cancelada', etiqueta: 'Canceladas' }
            ],
            clientes: [
                { valor: '', etiqueta: 'Todos' },
                { valor: 'realizada', etiqueta: 'Activos' },
                { valor: 'pendiente', etiqueta: 'Suspendidos' },
                { valor: 'cancelada', etiqueta: 'Inactivos' }
            ]
        };

        const opciones = opcionesPorTab[tabActiva] || opcionesPorTab.cotizaciones;

        contenedor.innerHTML = opciones
            .map((op) => {
                const params = new URLSearchParams();
                params.set('tab', tabActiva);
                if (op.valor) params.set('estado', op.valor);
                if (busqueda) params.set('q', busqueda);

                const activo = (estadoFiltro || '') === op.valor;
                return `
                    <a href="admin.html?${e(params.toString())}" class="filter-pill${activo ? ' active' : ''}">
                        ${e(op.etiqueta)}
                    </a>
                `;
            })
            .join('');
    }

    /**
     * Sincroniza pestañas activas y campos ocultos del buscador GET (`?q=...`).
     */
    static sincronizarControlesURL({ tabActiva, estadoFiltro, busqueda }) {
        document.querySelectorAll('.admin-tab').forEach((btn) => {
            btn.classList.toggle('active', btn.dataset.tab === tabActiva);
        });

        ['cotizaciones', 'pedidos', 'clientes'].forEach((tab) => {
            const panel = document.getElementById(`tab-${tab}`);
            if (panel) panel.hidden = tab !== tabActiva;
        });

        const inputTab = document.getElementById('search-tab-input');
        const inputEstado = document.getElementById('search-estado-input');
        const inputQ = document.getElementById('search-q-input');
        const btnLimpiar = document.getElementById('clear-filters-link');

        if (inputTab) inputTab.value = tabActiva;
        if (inputEstado) inputEstado.value = estadoFiltro || '';
        if (inputQ) inputQ.value = busqueda || '';

        if (btnLimpiar) {
            btnLimpiar.href = `admin.html?tab=${encodeURIComponent(tabActiva)}`;
            btnLimpiar.hidden = !estadoFiltro && !busqueda;
        }
    }

    /**
     * Renderiza la tabla de Cotizaciones con escape anti-XSS y clases por estado.
     */
    static renderizarTablaCotizaciones(filas) {
        const tbody = document.getElementById('tbody-cotizaciones');
        if (!tbody) return;

        if (!filas.length) {
            tbody.innerHTML = '<tr><td colspan="7" class="empty-cell">No se encontraron cotizaciones con los filtros aplicados.</td></tr>';
            return;
        }

        tbody.innerHTML = filas
            .map((c) => {
                const meta = AdminVista.obtenerMetaEstadoCotizacion(c.estado);
                const telLimpio = String(c.telefono || '').replace(/[^\d]/g, '');
                const waBtn = telLimpio
                    ? `<a href="https://wa.me/${e(telLimpio)}?text=${encodeURIComponent(
                          `Hola ${c.nombre}, te contactamos de Centinela AI respecto a tu cotización del plan ${c.plan}.`
                      )}" target="_blank" rel="noopener noreferrer" class="icon-btn wa" title="Responder por WhatsApp"><i class="fab fa-whatsapp"></i></a>`
                    : '';

                return `
                    <tr class="row-${meta.clase}">
                        <td>${e(formatearFechaHora(c.created_at))}</td>
                        <td>
                            <strong>${e(c.nombre)}</strong><br>
                            <small>${e(c.correo || 'Sin correo')}</small><br>
                            <small>${e(c.telefono || '')}</small>
                        </td>
                        <td>${e(c.empresa)}</td>
                        <td><span class="pill pill-cyan">${e(c.plan)}</span></td>
                        <td class="msg-cell">${e(c.mensaje || '—')}</td>
                        <td>
                            <span class="estado-badge ${meta.clase}">${e(meta.etiqueta)}</span>
                            <select class="admin-select-sm" data-cot-estado="${e(c.id)}" aria-label="Cambiar estado de cotización">
                                <option value="pendiente" ${c.estado === 'pendiente' ? 'selected' : ''}>Pendiente</option>
                                <option value="contactado" ${c.estado === 'contactado' ? 'selected' : ''}>Contactada</option>
                                <option value="cerrado" ${c.estado === 'cerrado' ? 'selected' : ''}>Realizada (Cerrada)</option>
                                <option value="descartado" ${c.estado === 'descartado' ? 'selected' : ''}>Cancelada</option>
                            </select>
                        </td>
                        <td class="actions-cell">
                            ${waBtn}
                            <button class="icon-btn edit" data-edit-tipo="cotizacion" data-edit-id="${e(c.id)}" title="Editar"><i class="fas fa-pen"></i></button>
                            <button class="icon-btn del" data-del-tipo="cotizacion" data-del-id="${e(c.id)}" title="Eliminar"><i class="fas fa-trash"></i></button>
                        </td>
                    </tr>
                `;
            })
            .join('');
    }

    /**
     * Renderiza la tabla de Pedidos con escape anti-XSS y clases por estado.
     */
    static renderizarTablaPedidos(filas) {
        const tbody = document.getElementById('tbody-pedidos');
        if (!tbody) return;

        if (!filas.length) {
            tbody.innerHTML = '<tr><td colspan="8" class="empty-cell">No se encontraron pedidos con los filtros aplicados.</td></tr>';
            return;
        }

        tbody.innerHTML = filas
            .map((p) => {
                const meta = AdminVista.obtenerMetaEstadoPedido(p.estado_pago);
                return `
                    <tr class="row-${meta.clase}">
                        <td>
                            <strong class="mono">${e(p.folio)}</strong><br>
                            <small>${e(formatearFechaHora(p.created_at))}</small>
                        </td>
                        <td>
                            <strong>${e(p.razon_social)}</strong><br>
                            <small class="mono">RFC: ${e(p.rfc)}</small>
                        </td>
                        <td>
                            <small>${e(p.correo)}</small><br>
                            <small>${e(p.telefono || '')}</small>
                        </td>
                        <td><span class="pill pill-cyan">${e(p.plan_nombre)}</span></td>
                        <td><strong>${e(formatearMXN(p.monto_mxn))}</strong></td>
                        <td class="mono">${p.ultimos_4_digitos ? `•••• ${e(p.ultimos_4_digitos)}` : '—'}</td>
                        <td>
                            <span class="estado-badge ${meta.clase}">${e(meta.etiqueta)}</span>
                            <select class="admin-select-sm" data-ped-estado="${e(p.id)}" aria-label="Cambiar estado de pedido">
                                <option value="pendiente" ${p.estado_pago === 'pendiente' ? 'selected' : ''}>Pendiente</option>
                                <option value="confirmado" ${p.estado_pago === 'confirmado' ? 'selected' : ''}>Pagada (Confirmada)</option>
                                <option value="cancelado" ${p.estado_pago === 'cancelado' ? 'selected' : ''}>Cancelada</option>
                            </select>
                        </td>
                        <td class="actions-cell">
                            <button class="icon-btn edit" data-edit-tipo="pedido" data-edit-id="${e(p.id)}" title="Editar"><i class="fas fa-pen"></i></button>
                            <button class="icon-btn del" data-del-tipo="pedido" data-del-id="${e(p.id)}" title="Eliminar"><i class="fas fa-trash"></i></button>
                        </td>
                    </tr>
                `;
            })
            .join('');
    }

    /**
     * Renderiza la tabla de Clientes con escape anti-XSS y clases por estado.
     */
    static renderizarTablaClientes(filas) {
        const tbody = document.getElementById('tbody-clientes');
        if (!tbody) return;

        if (!filas.length) {
            tbody.innerHTML = '<tr><td colspan="7" class="empty-cell">No se encontraron clientes con los filtros aplicados.</td></tr>';
            return;
        }

        tbody.innerHTML = filas
            .map((c) => {
                const meta = AdminVista.obtenerMetaEstadoCliente(c.estado);
                return `
                    <tr class="row-${meta.clase}">
                        <td>
                            <strong>${e(c.razon_social)}</strong><br>
                            <small class="mono">${e(c.rfc || 'Sin RFC')}</small>
                        </td>
                        <td>
                            <strong>${e(c.contacto_nombre)}</strong><br>
                            <small>${e(c.correo)}</small><br>
                            <small>${e(c.telefono || '')}</small>
                        </td>
                        <td><span class="pill pill-cyan">${e(c.plan_activo)}</span></td>
                        <td>${e(c.camaras_autorizadas)}</td>
                        <td><span class="estado-badge ${meta.clase}">${e(meta.etiqueta)}</span></td>
                        <td>${e(formatearFechaHora(c.created_at))}</td>
                        <td class="actions-cell">
                            <button class="icon-btn edit" data-edit-tipo="cliente" data-edit-id="${e(c.id)}" title="Editar"><i class="fas fa-pen"></i></button>
                            <button class="icon-btn del" data-del-tipo="cliente" data-del-id="${e(c.id)}" title="Eliminar"><i class="fas fa-trash"></i></button>
                        </td>
                    </tr>
                `;
            })
            .join('');
    }

    /**
     * Abre el modal de edición con los campos específicos del registro seleccionado.
     * @param {'cotizacion'|'pedido'|'cliente'} tipo
     * @param {object} registro
     */
    static abrirModalEdicion(tipo, registro) {
        const modal = document.getElementById('edit-modal');
        const titulo = document.getElementById('edit-modal-title');
        const campos = document.getElementById('edit-modal-fields');
        const form = document.getElementById('edit-modal-form');
        const errorBox = document.getElementById('edit-modal-error');

        if (!modal || !campos || !form) return;
        if (errorBox) errorBox.hidden = true;

        form.dataset.tipo = tipo;
        form.dataset.id = registro.id;

        if (tipo === 'cotizacion') {
            titulo.textContent = 'Editar Cotización';
            campos.innerHTML = `
                <div class="input-group">
                    <label for="edit-nombre">Nombre</label>
                    <input type="text" id="edit-nombre" value="${e(registro.nombre)}" maxlength="80">
                </div>
                <div class="input-group">
                    <label for="edit-empresa">Empresa</label>
                    <input type="text" id="edit-empresa" value="${e(registro.empresa)}" maxlength="100">
                </div>
                <div class="input-row">
                    <div class="input-group">
                        <label for="edit-correo">Correo</label>
                        <input type="email" id="edit-correo" value="${e(registro.correo || '')}" maxlength="120">
                    </div>
                    <div class="input-group">
                        <label for="edit-telefono">Teléfono</label>
                        <input type="tel" id="edit-telefono" value="${e(registro.telefono || '')}" maxlength="20">
                    </div>
                </div>
                <div class="input-row">
                    <div class="input-group">
                        <label for="edit-plan">Plan</label>
                        <input type="text" id="edit-plan" value="${e(registro.plan)}" maxlength="60">
                    </div>
                    <div class="input-group">
                        <label for="edit-estado">Estado</label>
                        <select id="edit-estado" class="admin-select-full">
                            <option value="pendiente" ${registro.estado === 'pendiente' ? 'selected' : ''}>Pendiente</option>
                            <option value="contactado" ${registro.estado === 'contactado' ? 'selected' : ''}>Contactada</option>
                            <option value="cerrado" ${registro.estado === 'cerrado' ? 'selected' : ''}>Realizada (Cerrada)</option>
                            <option value="descartado" ${registro.estado === 'descartado' ? 'selected' : ''}>Cancelada</option>
                        </select>
                    </div>
                </div>
                <div class="input-group">
                    <label for="edit-mensaje">Mensaje</label>
                    <textarea id="edit-mensaje" rows="3" maxlength="500">${e(registro.mensaje || '')}</textarea>
                </div>
            `;
        } else if (tipo === 'pedido') {
            titulo.textContent = `Editar Pedido (${registro.folio})`;
            campos.innerHTML = `
                <div class="input-group">
                    <label for="edit-razon">Razón Social</label>
                    <input type="text" id="edit-razon" value="${e(registro.razon_social)}" maxlength="120">
                </div>
                <div class="input-row">
                    <div class="input-group">
                        <label for="edit-rfc">RFC</label>
                        <input type="text" id="edit-rfc" value="${e(registro.rfc)}" maxlength="13" style="text-transform: uppercase;">
                    </div>
                    <div class="input-group">
                        <label for="edit-correo">Correo</label>
                        <input type="email" id="edit-correo" value="${e(registro.correo)}" maxlength="120">
                    </div>
                </div>
                <div class="input-row">
                    <div class="input-group">
                        <label for="edit-telefono">Teléfono</label>
                        <input type="tel" id="edit-telefono" value="${e(registro.telefono || '')}" maxlength="20">
                    </div>
                    <div class="input-group">
                        <label for="edit-estado-pago">Estado de Pago</label>
                        <select id="edit-estado-pago" class="admin-select-full">
                            <option value="pendiente" ${registro.estado_pago === 'pendiente' ? 'selected' : ''}>Pendiente</option>
                            <option value="confirmado" ${registro.estado_pago === 'confirmado' ? 'selected' : ''}>Pagada (Confirmada)</option>
                            <option value="cancelado" ${registro.estado_pago === 'cancelado' ? 'selected' : ''}>Cancelada</option>
                        </select>
                    </div>
                </div>
            `;
        } else if (tipo === 'cliente') {
            titulo.textContent = 'Editar Cliente Industrial';
            campos.innerHTML = `
                <div class="input-group">
                    <label for="edit-razon">Razón Social</label>
                    <input type="text" id="edit-razon" value="${e(registro.razon_social)}" maxlength="120">
                </div>
                <div class="input-row">
                    <div class="input-group">
                        <label for="edit-rfc">RFC</label>
                        <input type="text" id="edit-rfc" value="${e(registro.rfc || '')}" maxlength="13" style="text-transform: uppercase;">
                    </div>
                    <div class="input-group">
                        <label for="edit-contacto">Contacto</label>
                        <input type="text" id="edit-contacto" value="${e(registro.contacto_nombre)}" maxlength="80">
                    </div>
                </div>
                <div class="input-row">
                    <div class="input-group">
                        <label for="edit-correo">Correo</label>
                        <input type="email" id="edit-correo" value="${e(registro.correo)}" maxlength="120">
                    </div>
                    <div class="input-group">
                        <label for="edit-telefono">Teléfono</label>
                        <input type="tel" id="edit-telefono" value="${e(registro.telefono || '')}" maxlength="20">
                    </div>
                </div>
                <div class="input-row">
                    <div class="input-group">
                        <label for="edit-plan">Plan Activo</label>
                        <select id="edit-plan" class="admin-select-full">
                            <option value="Vigilante" ${registro.plan_activo === 'Vigilante' ? 'selected' : ''}>Paquete Vigilante</option>
                            <option value="Comando" ${registro.plan_activo === 'Comando' ? 'selected' : ''}>Paquete Comando</option>
                        </select>
                    </div>
                    <div class="input-group">
                        <label for="edit-camaras">Cámaras Autorizadas</label>
                        <input type="number" id="edit-camaras" value="${e(registro.camaras_autorizadas)}" min="1" max="500">
                    </div>
                </div>
                <div class="input-group">
                    <label for="edit-estado-cli">Estado</label>
                    <select id="edit-estado-cli" class="admin-select-full">
                        <option value="activo" ${registro.estado === 'activo' ? 'selected' : ''}>Activo</option>
                        <option value="suspendido" ${registro.estado === 'suspendido' ? 'selected' : ''}>Suspendido</option>
                        <option value="inactivo" ${registro.estado === 'inactivo' ? 'selected' : ''}>Inactivo</option>
                    </select>
                </div>
            `;
        }

        modal.hidden = false;
    }

    static cerrarModalEdicion() {
        const modal = document.getElementById('edit-modal');
        if (modal) modal.hidden = true;
    }
}
