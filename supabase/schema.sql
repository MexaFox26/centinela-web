-- ============================================================================
-- CENTINELA AI - Esquema de Base de Datos para Supabase (PostgreSQL)
-- Ejecutar este archivo completo en: Supabase Dashboard -> SQL Editor -> Run
-- ============================================================================

-- Extensión para UUIDs (ya viene habilitada en Supabase, pero se asegura aquí)
create extension if not exists "pgcrypto";

-- ============================================================================
-- 1. PERFILES Y CONTROL DE ADMINISTRADORES
-- ============================================================================
create table if not exists public.perfiles (
    id uuid primary key references auth.users(id) on delete cascade,
    correo text unique,
    nombre text,
    rol text not null default 'cliente' check (rol in ('admin', 'cliente')),
    created_at timestamptz not null default now()
);

-- Función segura (SECURITY DEFINER) para validar si el usuario autenticado es admin
-- Evita recursión infinita en políticas RLS
create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
    select exists (
        select 1
        from public.perfiles
        where id = auth.uid()
          and rol = 'admin'
    );
$$;

-- Trigger: crea automáticamente un registro en public.perfiles cuando se registra un usuario en Auth
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
    insert into public.perfiles (id, correo, nombre, rol)
    values (
        new.id,
        new.email,
        coalesce(new.raw_user_meta_data->>'nombre', split_part(new.email, '@', 1)),
        'cliente'
    )
    on conflict (id) do nothing;
    return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
    after insert on auth.users
    for each row execute procedure public.handle_new_user();

-- ============================================================================
-- 2. CATÁLOGO DE PLANES
-- ============================================================================
create table if not exists public.planes (
    id uuid primary key default gen_random_uuid(),
    slug text not null unique,
    nombre text not null,
    subtitulo text not null,
    precio_mxn numeric(10, 2) not null check (precio_mxn >= 0),
    badge text,
    destacado boolean not null default false,
    caracteristicas jsonb not null default '[]'::jsonb,
    activo boolean not null default true,
    orden int not null default 1,
    created_at timestamptz not null default now()
);

-- Datos iniciales de los planes actuales de Centinela AI
insert into public.planes (slug, nombre, subtitulo, precio_mxn, badge, destacado, caracteristicas, orden)
values
(
    'Vigilante',
    'PAQUETE VIGILANTE',
    'Software & Inteligencia Artificial',
    19000.00,
    null,
    false,
    '[
        "Licencia para todas las cámaras del cliente",
        "Configuración inicial",
        "Implementación del modelo de Inteligencia Artificial",
        "Soporte técnico en línea durante 3 meses"
    ]'::jsonb,
    1
),
(
    'Comando',
    'PAQUETE COMANDO',
    'Sistema Integral Llave en Mano',
    23799.00,
    'Nivel Comando',
    true,
    '[
        "Todo lo mencionado en el paquete Vigilante",
        "Instalación completa de sistema de videovigilancia",
        "4 cámaras Dahua incluidas",
        "Monitor y Accesorios",
        "Servicio especializado de un técnico"
    ]'::jsonb,
    2
)
on conflict (slug) do nothing;

-- ============================================================================
-- 3. COTIZACIONES (desde cotizar.html)
-- ============================================================================
create table if not exists public.cotizaciones (
    id uuid primary key default gen_random_uuid(),
    nombre text not null check (char_length(trim(nombre)) >= 2),
    empresa text not null check (char_length(trim(empresa)) >= 2),
    correo text,
    telefono text,
    plan text not null,
    mensaje text,
    estado text not null default 'pendiente'
        check (estado in ('pendiente', 'contactado', 'cerrado', 'descartado')),
    notas_internas text,
    created_at timestamptz not null default now()
);

create index if not exists idx_cotizaciones_created_at on public.cotizaciones (created_at desc);
create index if not exists idx_cotizaciones_estado on public.cotizaciones (estado);

-- ============================================================================
-- 4. PEDIDOS / ADQUISICIONES (desde pago.html)
-- IMPORTANTE: Nunca almacenar número completo de tarjeta, vencimiento ni CVV.
-- ============================================================================
create table if not exists public.pedidos (
    id uuid primary key default gen_random_uuid(),
    folio text not null unique,
    razon_social text not null check (char_length(trim(razon_social)) >= 2),
    rfc text not null check (char_length(trim(rfc)) between 12 and 13),
    correo text not null,
    telefono text,
    plan_slug text not null,
    plan_nombre text not null,
    monto_mxn numeric(10, 2) not null check (monto_mxn > 0),
    ultimos_4_digitos text check (ultimos_4_digitos is null or ultimos_4_digitos ~ '^[0-9]{4}$'),
    metodo_pago text not null default 'tarjeta_simulada',
    estado_pago text not null default 'pendiente'
        check (estado_pago in ('pendiente', 'confirmado', 'cancelado')),
    created_at timestamptz not null default now()
);

create index if not exists idx_pedidos_created_at on public.pedidos (created_at desc);
create index if not exists idx_pedidos_estado_pago on public.pedidos (estado_pago);

-- ============================================================================
-- 5. CLIENTES INDUSTRIALES
-- ============================================================================
create table if not exists public.clientes (
    id uuid primary key default gen_random_uuid(),
    user_id uuid references auth.users(id) on delete set null,
    razon_social text not null,
    rfc text,
    contacto_nombre text not null,
    correo text not null,
    telefono text,
    plan_activo text not null default 'Vigilante',
    camaras_autorizadas int not null default 4 check (camaras_autorizadas >= 1),
    estado text not null default 'activo' check (estado in ('activo', 'suspendido', 'inactivo')),
    created_at timestamptz not null default now()
);

create index if not exists idx_clientes_created_at on public.clientes (created_at desc);

-- ============================================================================
-- 6. ALERTAS EPP (Sincronización con software local YOLOv8 / Edge Computing)
-- ============================================================================
create table if not exists public.alertas_epp (
    id uuid primary key default gen_random_uuid(),
    cliente_id uuid references public.clientes(id) on delete cascade,
    camara text not null,
    area text not null,
    tipo_infraccion text not null,
    confianza numeric(5, 2) check (confianza >= 0 and confianza <= 100),
    severidad text not null default 'alta' check (severidad in ('baja', 'media', 'alta', 'critica')),
    resuelta boolean not null default false,
    detectado_en timestamptz not null default now(),
    created_at timestamptz not null default now()
);

create index if not exists idx_alertas_detectado_en on public.alertas_epp (detectado_en desc);
create index if not exists idx_alertas_cliente_id on public.alertas_epp (cliente_id);

-- ============================================================================
-- 7. SEGURIDAD A NIVEL DE FILA (ROW LEVEL SECURITY - RLS)
-- ============================================================================
alter table public.perfiles enable row level security;
alter table public.planes enable row level security;
alter table public.cotizaciones enable row level security;
alter table public.pedidos enable row level security;
alter table public.clientes enable row level security;
alter table public.alertas_epp enable row level security;

-- ---- PERFILES ----
drop policy if exists "Usuario ve su propio perfil" on public.perfiles;
create policy "Usuario ve su propio perfil"
    on public.perfiles for select
    using (auth.uid() = id or public.is_admin());

drop policy if exists "Admin gestiona perfiles" on public.perfiles;
create policy "Admin gestiona perfiles"
    on public.perfiles for all
    using (public.is_admin())
    with check (public.is_admin());

-- ---- PLANES ----
drop policy if exists "Lectura publica de planes activos" on public.planes;
create policy "Lectura publica de planes activos"
    on public.planes for select
    using (activo = true or public.is_admin());

drop policy if exists "Admin gestiona planes" on public.planes;
create policy "Admin gestiona planes"
    on public.planes for all
    using (public.is_admin())
    with check (public.is_admin());

-- ---- COTIZACIONES ----
-- Visitantes anónimos pueden ENVIAR cotizaciones, pero NO leer las de otros
drop policy if exists "Cualquiera puede enviar cotizacion" on public.cotizaciones;
create policy "Cualquiera puede enviar cotizacion"
    on public.cotizaciones for insert
    to anon, authenticated
    with check (true);

drop policy if exists "Solo admin lee cotizaciones" on public.cotizaciones;
create policy "Solo admin lee cotizaciones"
    on public.cotizaciones for select
    to authenticated
    using (public.is_admin());

drop policy if exists "Solo admin actualiza cotizaciones" on public.cotizaciones;
create policy "Solo admin actualiza cotizaciones"
    on public.cotizaciones for update
    to authenticated
    using (public.is_admin())
    with check (public.is_admin());

drop policy if exists "Solo admin elimina cotizaciones" on public.cotizaciones;
create policy "Solo admin elimina cotizaciones"
    on public.cotizaciones for delete
    to authenticated
    using (public.is_admin());

-- ---- PEDIDOS ----
-- Visitantes anónimos pueden REGISTRAR un pedido, pero NO leer pedidos ajenos
drop policy if exists "Cualquiera puede crear pedido" on public.pedidos;
create policy "Cualquiera puede crear pedido"
    on public.pedidos for insert
    to anon, authenticated
    with check (true);

drop policy if exists "Solo admin lee pedidos" on public.pedidos;
create policy "Solo admin lee pedidos"
    on public.pedidos for select
    to authenticated
    using (public.is_admin());

drop policy if exists "Solo admin actualiza pedidos" on public.pedidos;
create policy "Solo admin actualiza pedidos"
    on public.pedidos for update
    to authenticated
    using (public.is_admin())
    with check (public.is_admin());

drop policy if exists "Solo admin elimina pedidos" on public.pedidos;
create policy "Solo admin elimina pedidos"
    on public.pedidos for delete
    to authenticated
    using (public.is_admin());

-- ---- CLIENTES ----
drop policy if exists "Cliente ve su propio registro o admin ve todos" on public.clientes;
create policy "Cliente ve su propio registro o admin ve todos"
    on public.clientes for select
    to authenticated
    using (user_id = auth.uid() or public.is_admin());

drop policy if exists "Solo admin gestiona clientes" on public.clientes;
create policy "Solo admin gestiona clientes"
    on public.clientes for all
    to authenticated
    using (public.is_admin())
    with check (public.is_admin());

-- ---- ALERTAS EPP ----
drop policy if exists "Cliente ve sus alertas o admin ve todas" on public.alertas_epp;
create policy "Cliente ve sus alertas o admin ve todas"
    on public.alertas_epp for select
    to authenticated
    using (
        public.is_admin()
        or exists (
            select 1
            from public.clientes c
            where c.id = alertas_epp.cliente_id
              and c.user_id = auth.uid()
        )
    );

drop policy if exists "Solo admin gestiona alertas" on public.alertas_epp;
create policy "Solo admin gestiona alertas"
    on public.alertas_epp for all
    to authenticated
    using (public.is_admin())
    with check (public.is_admin());

-- ============================================================================
-- NOTA FINAL:
-- Después de crear tu usuario administrador en Authentication -> Users,
-- ejecuta esto reemplazando el correo por el tuyo:
--
--   update public.perfiles
--   set rol = 'admin'
--   where correo = 'centinelaprt@gmail.com';
-- ============================================================================
