/**
 * ============================================================================
 * CENTINELA AI - Controlador del Panel Administrativo (MVC - Capa Controlador)
 * Archivo: controladores/AdminController.js
 * ============================================================================
 * Coordina:
 * - Protección de acceso por sesión (`AuthController`).
 * - Carga CRUD exclusivamente mediante DAOs (`CotizacionDAO`, `PagoDAO`, `ClienteDAO`).
 * - Filtros por estado mediante GET (`?estado=pendiente|realizada|pagada|cancelada`).
 * - Buscador insensible a mayúsculas/minúsculas mediante GET (`?q=...`).
 * - Contadores dinámicos, edición en modal y eliminación con confirmación.
 */

import { AuthController } from './AuthController.js';
import { FrontController } from './FrontController.js';
import { CotizacionDAO } from '../modelos/CotizacionDAO.js';
import { PagoDAO } from '../modelos/PagoDAO.js';
import { ClienteDAO } from '../modelos/ClienteDAO.js';
import { Validador, REGEX } from '../modelos/Validador.js';
import { AdminVista } from '../vistas/AdminVista.js';
import { renderizarEncabezado } from '../vistas/plantilla/encabezado.js';
import { renderizarPie } from '../vistas/plantilla/pie.js';
import { e } from '../utils/seguridad.js';

export class AdminController {
    static #cotizaciones = [];
    static #pedidos = [];
    static #clientes = [];

    static #estadoURL = {
        tab: 'cotizaciones',
        estado: '',
        q: ''
    };

    /**
     * Inicializa el panel administrativo.
     */
    static async iniciar() {
        if (FrontController.despachar('admin.html')) return;

        // Renderizar plantillas globales reutilizables
        renderizarEncabezado({ paginaActual: 'admin' });
        renderizarPie();

        // Leer parámetros GET iniciales de la URL (?tab=, ?estado=, ?q=)
        AdminController.#leerParametrosURL();

        // Registrar listeners de eventos
        AdminController.#vincularEventos();

        // Verificar sesión de administrador antes de mostrar datos
        await AdminController.#verificarSesion();
    }

    /**
     * Lee `?tab=`, `?estado=` y `?q=` desde `window.location.search`.
     */
    static #leerParametrosURL() {
        const params = new URLSearchParams(window.location.search);
        const tabParam = (params.get('tab') || 'cotizaciones').trim().toLowerCase();
        const estadoParam = (params.get('estado') || '').trim().toLowerCase();
        const qParam = (params.get('q') || '').trim();

        const tabsValidas = ['cotizaciones', 'pedidos', 'clientes'];
        AdminController.#estadoURL = {
            tab: tabsValidas.includes(tabParam) ? tabParam : 'cotizaciones',
            estado: estadoParam,
            q: qParam
        };
    }

    /**
     * Valida la sesión usando `AuthController`. Si no es válida, muestra el login.
     */
    static async #verificarSesion() {
        AdminVista.ocultarAviso('login-status');
        AdminVista.ocultarAviso('config-warning');

        try {
            const acceso = await AuthController.verificarAccesoAdmin();

            if (!acceso.autenticado) {
                AdminVista.alternarVistas(false);
                if (acceso.motivo === 'no_configurado') {
                    const warn = document.getElementById('config-warning');
                    if (warn) warn.hidden = false;
                } else if (acceso.motivo === 'sin_permisos') {
                    AdminVista.mostrarAviso(
                        'login-status',
                        'error',
                        '<i class="fas fa-ban"></i> Esta cuenta no tiene rol <strong>admin</strong> en la tabla <code>perfiles</code>.'
                    );
                }
                return;
            }

            AdminVista.alternarVistas(true, acceso.sesion.user.email);
            await AdminController.#cargarDatos();
        } catch (err) {
            console.error(err);
            AdminVista.alternarVistas(false);
            AdminVista.mostrarAviso(
                'login-status',
                'error',
                `<i class="fas fa-times-circle"></i> ${e(err.message)}`
            );
        }
    }

    /**
     * Carga todas las tablas a través de los DAOs y actualiza la vista.
     */
    static async #cargarDatos() {
        AdminVista.ocultarAviso('dashboard-status');
        try {
            const [cotizaciones, pedidos, clientes] = await Promise.all([
                CotizacionDAO.listar(),
                PagoDAO.listar(),
                ClienteDAO.listar()
            ]);

            AdminController.#cotizaciones = cotizaciones;
            AdminController.#pedidos = pedidos;
            AdminController.#clientes = clientes;

            AdminController.#renderizarTodo();
        } catch (err) {
            console.error(err);
            AdminVista.mostrarAviso(
                'dashboard-status',
                'error',
                `<i class="fas fa-times-circle"></i> Error al cargar registros: ${e(err.message)}`
            );
        }
    }

    /**
     * Evalúa si un estado de BD coincide con el filtro GET `?estado=...`.
     */
    static #coincideEstado(tipo, valorBD, filtroGET) {
        if (!filtroGET || filtroGET === 'todas' || filtroGET === 'todos') return true;
        const val = String(valorBD || '').toLowerCase();

        if (tipo === 'cotizaciones') {
            if (filtroGET === 'pendiente') return val === 'pendiente';
            if (filtroGET === 'realizada' || filtroGET === 'pagada' || filtroGET === 'cerrado') {
                return val === 'cerrado' || val === 'contactado' || val === 'realizada';
            }
            if (filtroGET === 'cancelada' || filtroGET === 'descartado') {
                return val === 'descartado' || val === 'cancelada';
            }
            return val === filtroGET;
        }

        if (tipo === 'pedidos') {
            if (filtroGET === 'pendiente') return val === 'pendiente';
            if (filtroGET === 'pagada' || filtroGET === 'realizada' || filtroGET === 'confirmado') {
                return val === 'confirmado' || val === 'pagada';
            }
            if (filtroGET === 'cancelada' || filtroGET === 'cancelado') {
                return val === 'cancelado' || val === 'cancelada';
            }
            return val === filtroGET;
        }

        if (tipo === 'clientes') {
            if (filtroGET === 'realizada' || filtroGET === 'activo') return val === 'activo';
            if (filtroGET === 'pendiente' || filtroGET === 'suspendido') return val === 'suspendido';
            if (filtroGET === 'cancelada' || filtroGET === 'inactivo') return val === 'inactivo';
            return val === filtroGET;
        }

        return true;
    }

    /**
     * Filtra registros por texto insensible a mayúsculas/minúsculas (`?q=...`).
     */
    static #coincideTexto(campos, consulta) {
        if (!consulta) return true;
        const aguja = consulta.toLowerCase();
        return campos.some((valor) => String(valor ?? '').toLowerCase().includes(aguja));
    }

    /**
     * Aplica filtros GET + búsqueda y actualiza tablas, KPIs y contadores dinámicos.
     */
    static #renderizarTodo() {
        const { tab, estado, q } = AdminController.#estadoURL;

        AdminVista.sincronizarControlesURL({ tabActiva: tab, estadoFiltro: estado, busqueda: q });
        AdminVista.renderizarFiltrosGET({ tabActiva: tab, estadoFiltro: estado, busqueda: q });
        AdminVista.renderizarKPIs({
            cotizaciones: AdminController.#cotizaciones,
            pedidos: AdminController.#pedidos,
            clientes: AdminController.#clientes
        });

        // Filtrado de Cotizaciones
        const cotFiltradas = AdminController.#cotizaciones.filter(
            (c) =>
                (tab !== 'cotizaciones' || AdminController.#coincideEstado('cotizaciones', c.estado, estado)) &&
                (tab !== 'cotizaciones' ||
                    AdminController.#coincideTexto(
                        [c.nombre, c.empresa, c.correo, c.telefono, c.plan, c.mensaje, c.estado],
                        q
                    ))
        );

        // Filtrado de Pedidos
        const pedFiltrados = AdminController.#pedidos.filter(
            (p) =>
                (tab !== 'pedidos' || AdminController.#coincideEstado('pedidos', p.estado_pago, estado)) &&
                (tab !== 'pedidos' ||
                    AdminController.#coincideTexto(
                        [p.folio, p.razon_social, p.rfc, p.correo, p.telefono, p.plan_nombre, p.estado_pago],
                        q
                    ))
        );

        // Filtrado de Clientes
        const cliFiltrados = AdminController.#clientes.filter(
            (c) =>
                (tab !== 'clientes' || AdminController.#coincideEstado('clientes', c.estado, estado)) &&
                (tab !== 'clientes' ||
                    AdminController.#coincideTexto(
                        [c.razon_social, c.rfc, c.contacto_nombre, c.correo, c.telefono, c.plan_activo, c.estado],
                        q
                    ))
        );

        AdminVista.renderizarTablaCotizaciones(cotFiltradas);
        AdminVista.renderizarTablaPedidos(pedFiltrados);
        AdminVista.renderizarTablaClientes(cliFiltrados);

        // Calcular contadores dinámicos para la pestaña activa
        let totalGeneral = 0;
        let totalFiltrados = 0;
        let totalPendientes = 0;

        if (tab === 'cotizaciones') {
            totalGeneral = AdminController.#cotizaciones.length;
            totalFiltrados = cotFiltradas.length;
            totalPendientes = cotFiltradas.filter((c) => c.estado === 'pendiente').length;
        } else if (tab === 'pedidos') {
            totalGeneral = AdminController.#pedidos.length;
            totalFiltrados = pedFiltrados.length;
            totalPendientes = pedFiltrados.filter((p) => p.estado_pago === 'pendiente').length;
        } else if (tab === 'clientes') {
            totalGeneral = AdminController.#clientes.length;
            totalFiltrados = cliFiltrados.length;
            totalPendientes = cliFiltrados.filter((c) => c.estado === 'suspendido').length;
        }

        AdminVista.renderizarAlertaContadores({
            tabActiva: tab,
            totalGeneral,
            totalFiltrados,
            totalPendientes,
            estadoFiltro: estado,
            busqueda: q
        });
    }

    /**
     * Registra todos los manejadores de eventos del login, pestañas, CRUD y modal.
     */
    static #vincularEventos() {
        // 1. Login administrativo (con validación JS propia)
        const loginForm = document.getElementById('admin-login-form');
        if (loginForm) {
            loginForm.addEventListener('submit', async (ev) => {
                ev.preventDefault();
                AdminVista.ocultarAviso('login-status');

                const email = (document.getElementById('admin-email')?.value || '').trim();
                const password = document.getElementById('admin-password')?.value || '';
                const errEmail = document.getElementById('error-admin-email');
                const errPass = document.getElementById('error-admin-password');
                if (errEmail) errEmail.textContent = '';
                if (errPass) errPass.textContent = '';

                let hayError = false;
                if (!email || !REGEX.CORREO.test(email)) {
                    if (errEmail) errEmail.textContent = 'Ingresa un correo electrónico válido.';
                    hayError = true;
                }
                if (!password || password.length < 6) {
                    if (errPass) errPass.textContent = 'Ingresa tu contraseña (mínimo 6 caracteres).';
                    hayError = true;
                }
                if (hayError) return;

                const btn = document.getElementById('login-submit-btn');
                const origHtml = btn.innerHTML;
                btn.disabled = true;
                btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> VALIDANDO...';

                try {
                    await AuthController.iniciarSesion(email, password);
                    await AdminController.#verificarSesion();
                } catch (err) {
                    AdminVista.mostrarAviso(
                        'login-status',
                        'error',
                        `<i class="fas fa-times-circle"></i> Credenciales inválidas: ${e(err.message)}`
                    );
                } finally {
                    btn.disabled = false;
                    btn.innerHTML = origHtml;
                }
            });
        }

        // 2. Logout y Recarga
        document.getElementById('logout-btn')?.addEventListener('click', async () => {
            await AuthController.cerrarSesion();
            // Redirigir limpio al login de admin sin sesión
            window.location.href = 'admin.html';
        });

        document.getElementById('refresh-all-btn')?.addEventListener('click', () => {
            AdminController.#cargarDatos();
        });

        // 3. Cambio de pestaña actualizando parámetro GET `?tab=` en la URL
        document.querySelectorAll('.admin-tab').forEach((btn) => {
            btn.addEventListener('click', () => {
                const nuevaTab = btn.dataset.tab;
                window.location.href = `admin.html?tab=${encodeURIComponent(nuevaTab)}`;
            });
        });

        // 4. Cambio rápido de estado en tabla Cotizaciones (vía CotizacionDAO)
        document.getElementById('tbody-cotizaciones')?.addEventListener('change', async (ev) => {
            const id = ev.target.dataset.cotEstado;
            if (!id) return;
            try {
                await CotizacionDAO.actualizar(id, { estado: ev.target.value });
                const reg = AdminController.#cotizaciones.find((c) => c.id === id);
                if (reg) reg.estado = ev.target.value;
                AdminController.#renderizarTodo();
            } catch (err) {
                AdminVista.mostrarAviso('dashboard-status', 'error', `Error al actualizar estado: ${e(err.message)}`);
            }
        });

        // 5. Cambio rápido de estado en tabla Pedidos (vía PagoDAO)
        document.getElementById('tbody-pedidos')?.addEventListener('change', async (ev) => {
            const id = ev.target.dataset.pedEstado;
            if (!id) return;
            try {
                await PagoDAO.actualizar(id, { estado_pago: ev.target.value });
                const reg = AdminController.#pedidos.find((p) => p.id === id);
                if (reg) reg.estado_pago = ev.target.value;
                AdminController.#renderizarTodo();
            } catch (err) {
                AdminVista.mostrarAviso('dashboard-status', 'error', `Error al actualizar pedido: ${e(err.message)}`);
            }
        });

        // 6. Delegación global de botones Editar y Eliminar en las 3 tablas
        document.getElementById('dashboard-view')?.addEventListener('click', async (ev) => {
            const btnEdit = ev.target.closest('[data-edit-id]');
            if (btnEdit) {
                const { editTipo, editId } = btnEdit.dataset;
                AdminController.#prepararEdicion(editTipo, editId);
                return;
            }

            const btnDel = ev.target.closest('[data-del-id]');
            if (btnDel) {
                const { delTipo, delId } = btnDel.dataset;
                await AdminController.#manejarEliminacion(delTipo, delId);
            }
        });

        // 7. Alta rápida de Cliente Industrial (vía ClienteDAO + Validador)
        const clienteForm = document.getElementById('nuevo-cliente-form');
        document.getElementById('toggle-cliente-form-btn')?.addEventListener('click', () => {
            if (clienteForm) clienteForm.hidden = !clienteForm.hidden;
        });

        clienteForm?.addEventListener('submit', async (ev) => {
            ev.preventDefault();
            AdminVista.ocultarAviso('dashboard-status');

            const { valido, errores, limpio } = Validador.validarCliente({
                razon_social: document.getElementById('cli-razon')?.value,
                rfc: document.getElementById('cli-rfc')?.value,
                contacto_nombre: document.getElementById('cli-contacto')?.value,
                correo: document.getElementById('cli-correo')?.value,
                telefono: document.getElementById('cli-telefono')?.value,
                plan_activo: document.getElementById('cli-plan')?.value,
                camaras_autorizadas: document.getElementById('cli-camaras')?.value
            });

            if (!valido) {
                const primerError = Object.values(errores)[0];
                AdminVista.mostrarAviso(
                    'dashboard-status',
                    'error',
                    `<i class="fas fa-circle-exclamation"></i> ${e(primerError)}`
                );
                return;
            }

            try {
                const nuevo = await ClienteDAO.insertar(limpio);
                AdminController.#clientes.unshift(nuevo);
                clienteForm.reset();
                clienteForm.hidden = true;
                AdminController.#renderizarTodo();
                AdminVista.mostrarAviso('dashboard-status', 'success', '<i class="fas fa-check-circle"></i> Cliente registrado correctamente.');
            } catch (err) {
                AdminVista.mostrarAviso('dashboard-status', 'error', `Error al guardar cliente: ${e(err.message)}`);
            }
        });

        // 8. Modal de edición: cerrar y guardar
        document.getElementById('close-edit-modal')?.addEventListener('click', () => {
            AdminVista.cerrarModalEdicion();
        });
        document.getElementById('cancel-edit-modal')?.addEventListener('click', () => {
            AdminVista.cerrarModalEdicion();
        });
        document.getElementById('edit-modal-form')?.addEventListener('submit', (ev) => {
            AdminController.#guardarEdicion(ev);
        });
    }

    /**
     * Busca el registro seleccionado y abre el modal de edición.
     */
    static #prepararEdicion(tipo, id) {
        let registro = null;
        if (tipo === 'cotizacion') {
            registro = AdminController.#cotizaciones.find((c) => c.id === id);
        } else if (tipo === 'pedido') {
            registro = AdminController.#pedidos.find((p) => p.id === id);
        } else if (tipo === 'cliente') {
            registro = AdminController.#clientes.find((c) => c.id === id);
        }
        if (registro) {
            AdminVista.abrirModalEdicion(tipo, registro);
        }
    }

    /**
     * Valida y persiste los cambios del modal de edición usando el DAO correspondiente.
     */
    static async #guardarEdicion(ev) {
        ev.preventDefault();
        const form = ev.currentTarget;
        const tipo = form.dataset.tipo;
        const id = form.dataset.id;
        const errorBox = document.getElementById('edit-modal-error');
        if (errorBox) errorBox.hidden = true;

        try {
            if (tipo === 'cotizacion') {
                const nombre = (document.getElementById('edit-nombre')?.value || '').trim();
                const empresa = (document.getElementById('edit-empresa')?.value || '').trim();
                const correo = (document.getElementById('edit-correo')?.value || '').trim();
                const telefono = (document.getElementById('edit-telefono')?.value || '').trim();
                const plan = (document.getElementById('edit-plan')?.value || '').trim();
                const estado = document.getElementById('edit-estado')?.value || 'pendiente';
                const mensaje = (document.getElementById('edit-mensaje')?.value || '').trim();

                if (nombre.length < 2 || empresa.length < 2) {
                    throw new Error('Nombre y empresa deben tener al menos 2 caracteres.');
                }
                if (correo && !REGEX.CORREO.test(correo)) {
                    throw new Error('El correo electrónico no tiene un formato válido.');
                }

                const cambios = {
                    nombre,
                    empresa,
                    correo: correo || null,
                    telefono: telefono || null,
                    plan,
                    estado,
                    mensaje: mensaje || null
                };
                await CotizacionDAO.actualizar(id, cambios);
                const idx = AdminController.#cotizaciones.findIndex((c) => c.id === id);
                if (idx !== -1) Object.assign(AdminController.#cotizaciones[idx], cambios);
            } else if (tipo === 'pedido') {
                const razon_social = (document.getElementById('edit-razon')?.value || '').trim();
                const rfc = (document.getElementById('edit-rfc')?.value || '').trim().toUpperCase();
                const correo = (document.getElementById('edit-correo')?.value || '').trim();
                const telefono = (document.getElementById('edit-telefono')?.value || '').trim();
                const estado_pago = document.getElementById('edit-estado-pago')?.value || 'pendiente';

                if (razon_social.length < 2) throw new Error('La razón social es obligatoria.');
                if (!REGEX.RFC.test(rfc)) throw new Error('El RFC no tiene formato válido.');
                if (!REGEX.CORREO.test(correo)) throw new Error('Correo electrónico inválido.');

                const cambios = {
                    razon_social,
                    rfc,
                    correo,
                    telefono: telefono || null,
                    estado_pago
                };
                await PagoDAO.actualizar(id, cambios);
                const idx = AdminController.#pedidos.findIndex((p) => p.id === id);
                if (idx !== -1) Object.assign(AdminController.#pedidos[idx], cambios);
            } else if (tipo === 'cliente') {
                const { valido, errores, limpio } = Validador.validarCliente({
                    razon_social: document.getElementById('edit-razon')?.value,
                    rfc: document.getElementById('edit-rfc')?.value,
                    contacto_nombre: document.getElementById('edit-contacto')?.value,
                    correo: document.getElementById('edit-correo')?.value,
                    telefono: document.getElementById('edit-telefono')?.value,
                    plan_activo: document.getElementById('edit-plan')?.value,
                    camaras_autorizadas: document.getElementById('edit-camaras')?.value,
                    estado: document.getElementById('edit-estado-cli')?.value
                });
                if (!valido) {
                    throw new Error(Object.values(errores)[0]);
                }

                await ClienteDAO.actualizar(id, limpio);
                const idx = AdminController.#clientes.findIndex((c) => c.id === id);
                if (idx !== -1) Object.assign(AdminController.#clientes[idx], limpio);
            }

            AdminVista.cerrarModalEdicion();
            AdminController.#renderizarTodo();
            AdminVista.mostrarAviso(
                'dashboard-status',
                'success',
                '<i class="fas fa-check-circle"></i> Registro actualizado correctamente.'
            );
        } catch (err) {
            if (errorBox) {
                errorBox.className = 'form-status error';
                errorBox.innerHTML = `<i class="fas fa-circle-exclamation"></i> ${e(err.message)}`;
                errorBox.hidden = false;
            }
        }
    }

    /**
     * Elimina un registro tras pedir confirmación explícita al usuario.
     */
    static async #manejarEliminacion(tipo, id) {
        const etiquetas = {
            cotizacion: 'esta cotización',
            pedido: 'este pedido',
            cliente: 'este cliente'
        };

        if (!window.confirm(`¿Seguro que deseas eliminar ${etiquetas[tipo] || 'este registro'}? Esta acción no se puede deshacer.`)) {
            return;
        }

        try {
            if (tipo === 'cotizacion') {
                await CotizacionDAO.eliminar(id);
                AdminController.#cotizaciones = AdminController.#cotizaciones.filter((c) => c.id !== id);
            } else if (tipo === 'pedido') {
                await PagoDAO.eliminar(id);
                AdminController.#pedidos = AdminController.#pedidos.filter((p) => p.id !== id);
            } else if (tipo === 'cliente') {
                await ClienteDAO.eliminar(id);
                AdminController.#clientes = AdminController.#clientes.filter((c) => c.id !== id);
            }

            AdminController.#renderizarTodo();
            AdminVista.mostrarAviso(
                'dashboard-status',
                'success',
                '<i class="fas fa-trash-check"></i> Registro eliminado correctamente.'
            );
        } catch (err) {
            AdminVista.mostrarAviso(
                'dashboard-status',
                'error',
                `<i class="fas fa-times-circle"></i> Error al eliminar: ${e(err.message)}`
            );
        }
    }
}

document.addEventListener('DOMContentLoaded', () => {
    AdminController.iniciar();
});
