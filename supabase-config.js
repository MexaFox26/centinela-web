/**
 * CENTINELA AI - Configuración y cliente centralizado de Supabase
 *
 * INSTRUCCIONES:
 * 1. Crea tu proyecto en https://supabase.com
 * 2. Ve a Project Settings -> API
 * 3. Reemplaza SUPABASE_URL y SUPABASE_ANON_KEY con los valores de tu proyecto.
 *
 * IMPORTANTE DE SEGURIDAD:
 * - Aquí SOLO debe ir la clave pública "anon" (publishable key).
 * - NUNCA coloques la clave "service_role" en archivos públicos del frontend.
 * - La seguridad de los datos se protege mediante Row Level Security (RLS) en supabase/schema.sql.
 */

const SUPABASE_URL = 'https://uchuhpxnrgstzmijdxmr.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_a7bQGbWKAp2r3l9_49juZw_8Lo7IsMX';

(function initCentinelaDB() {
    const isConfigured =
        Boolean(SUPABASE_URL && SUPABASE_ANON_KEY) &&
        !SUPABASE_URL.includes('TU-PROYECTO') &&
        !SUPABASE_ANON_KEY.includes('TU-SUPABASE-ANON-KEY') &&
        typeof window.supabase !== 'undefined';

    const client = isConfigured
        ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
        : null;

    function ensureClient() {
        if (!client) {
            throw new Error(
                'Base de datos no configurada. Agrega SUPABASE_URL y SUPABASE_ANON_KEY en supabase-config.js.'
            );
        }
        return client;
    }

    function generarFolioPedido() {
        const now = new Date();
        const yyyy = now.getFullYear();
        const mm = String(now.getMonth() + 1).padStart(2, '0');
        const dd = String(now.getDate()).padStart(2, '0');
        const rand = Math.floor(10000 + Math.random() * 90000);
        return `CNT-${yyyy}${mm}${dd}-${rand}`;
    }

    window.CentinelaDB = {
        client,
        isConfigured: () => isConfigured,

        // ---- PLANES (Lectura pública) ----
        async getPlanes() {
            const db = ensureClient();
            const { data, error } = await db
                .from('planes')
                .select('*')
                .eq('activo', true)
                .order('orden', { ascending: true });
            if (error) throw error;
            return data || [];
        },

        async getPlanPorSlug(slug) {
            const db = ensureClient();
            const { data, error } = await db
                .from('planes')
                .select('*')
                .ilike('slug', slug)
                .eq('activo', true)
                .maybeSingle();
            if (error) throw error;
            return data;
        },

        // ---- COTIZACIONES (Inserción pública) ----
        async crearCotizacion({ nombre, empresa, correo, telefono, plan, mensaje }) {
            const db = ensureClient();
            const payload = {
                nombre: nombre.trim(),
                empresa: empresa.trim(),
                correo: correo ? correo.trim() : null,
                telefono: telefono ? telefono.trim() : null,
                plan: plan.trim(),
                mensaje: mensaje ? mensaje.trim() : null
            };
            const { error } = await db.from('cotizaciones').insert([payload]);
            if (error) throw error;
            return payload;
        },

        // ---- PEDIDOS (Inserción pública - SIN tarjeta completa ni CVV) ----
        async crearPedido({
            razon_social,
            rfc,
            correo,
            telefono,
            plan_slug,
            plan_nombre,
            monto_mxn,
            ultimos_4_digitos
        }) {
            const db = ensureClient();
            const folio = generarFolioPedido();
            const payload = {
                folio,
                razon_social: razon_social.trim(),
                rfc: rfc.trim().toUpperCase(),
                correo: correo.trim(),
                telefono: telefono ? telefono.trim() : null,
                plan_slug,
                plan_nombre,
                monto_mxn: Number(monto_mxn),
                ultimos_4_digitos: ultimos_4_digitos || null,
                metodo_pago: 'tarjeta_simulada',
                estado_pago: 'pendiente'
            };
            const { error } = await db.from('pedidos').insert([payload]);
            if (error) throw error;
            return payload;
        },

        // ---- AUTENTICACIÓN ADMIN ----
        async signIn(email, password) {
            const db = ensureClient();
            const { data, error } = await db.auth.signInWithPassword({
                email: email.trim(),
                password
            });
            if (error) throw error;
            return data;
        },

        async signOut() {
            const db = ensureClient();
            const { error } = await db.auth.signOut();
            if (error) throw error;
        },

        async getSession() {
            const db = ensureClient();
            const { data, error } = await db.auth.getSession();
            if (error) throw error;
            return data.session;
        },

        async getPerfilActual() {
            const db = ensureClient();
            const session = await this.getSession();
            if (!session?.user) return null;
            const { data, error } = await db
                .from('perfiles')
                .select('*')
                .eq('id', session.user.id)
                .maybeSingle();
            if (error) throw error;
            return data;
        },

        // ---- GESTIÓN ADMIN: COTIZACIONES ----
        async listarCotizaciones() {
            const db = ensureClient();
            const { data, error } = await db
                .from('cotizaciones')
                .select('*')
                .order('created_at', { ascending: false });
            if (error) throw error;
            return data || [];
        },

        async actualizarEstadoCotizacion(id, estado) {
            const db = ensureClient();
            const { error } = await db
                .from('cotizaciones')
                .update({ estado })
                .eq('id', id);
            if (error) throw error;
        },

        async eliminarCotizacion(id) {
            const db = ensureClient();
            const { error } = await db
                .from('cotizaciones')
                .delete()
                .eq('id', id);
            if (error) throw error;
        },

        // ---- GESTIÓN ADMIN: PEDIDOS ----
        async listarPedidos() {
            const db = ensureClient();
            const { data, error } = await db
                .from('pedidos')
                .select('*')
                .order('created_at', { ascending: false });
            if (error) throw error;
            return data || [];
        },

        async actualizarEstadoPedido(id, estado_pago) {
            const db = ensureClient();
            const { error } = await db
                .from('pedidos')
                .update({ estado_pago })
                .eq('id', id);
            if (error) throw error;
        },

        async eliminarPedido(id) {
            const db = ensureClient();
            const { error } = await db
                .from('pedidos')
                .delete()
                .eq('id', id);
            if (error) throw error;
        },

        // ---- GESTIÓN ADMIN: CLIENTES ----
        async listarClientes() {
            const db = ensureClient();
            const { data, error } = await db
                .from('clientes')
                .select('*')
                .order('created_at', { ascending: false });
            if (error) throw error;
            return data || [];
        },

        async crearCliente(payload) {
            const db = ensureClient();
            const { data, error } = await db
                .from('clientes')
                .insert([payload])
                .select()
                .single();
            if (error) throw error;
            return data;
        },

        async eliminarCliente(id) {
            const db = ensureClient();
            const { error } = await db
                .from('clientes')
                .delete()
                .eq('id', id);
            if (error) throw error;
        },

        // ---- GESTIÓN ADMIN: ALERTAS EPP ----
        async listarAlertas() {
            const db = ensureClient();
            const { data, error } = await db
                .from('alertas_epp')
                .select('*, clientes(razon_social)')
                .order('detectado_en', { ascending: false })
                .limit(100);
            if (error) throw error;
            return data || [];
        },

        async crearAlerta(payload) {
            const db = ensureClient();
            const { data, error } = await db
                .from('alertas_epp')
                .insert([payload])
                .select('*, clientes(razon_social)')
                .single();
            if (error) throw error;
            return data;
        },

        async marcarAlertaResuelta(id, resuelta) {
            const db = ensureClient();
            const { error } = await db
                .from('alertas_epp')
                .update({ resuelta })
                .eq('id', id);
            if (error) throw error;
        }
    };
})();
