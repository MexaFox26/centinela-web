# Guía de Configuración de Base de Datos (Supabase) — Centinela AI

Este proyecto está conectado a **Supabase (PostgreSQL)** de forma 100% compatible con **GitHub Pages** (`centinelai.tech`).

---

## Paso 1: Crear tu proyecto en Supabase (Gratis)

1. Entra a [https://supabase.com](https://supabase.com) e inicia sesión (puedes usar tu cuenta de GitHub).
2. Haz clic en **New Project**.
3. Asigna un nombre (por ejemplo: `centinela-ai`), crea una contraseña segura para la base de datos y elige la región más cercana (por ejemplo, **US East / South Central**).
4. Espera ~1-2 minutos a que termine de crearse.

---

## Paso 2: Crear las tablas y reglas de seguridad (RLS)

1. En el menú izquierdo de Supabase, entra a **SQL Editor**.
2. Haz clic en **New query**.
3. Abre el archivo `supabase/schema.sql` de este proyecto, copia **todo su contenido** y pégalo en el editor SQL.
4. Haz clic en **Run** (o presiona `Ctrl + Enter`).

Esto creará automáticamente:
- `perfiles` (control de roles `admin` / `cliente`)
- `planes` (precargado con **Paquete Vigilante** y **Paquete Comando**)
- `cotizaciones` (conectado a `cotizar.html`)
- `pedidos` (conectado a `pago.html`, sin almacenar tarjetas ni CVV)
- `clientes` (gestión de clientes industriales)
- `alertas_epp` (listo para recibir alertas del software YOLOv8)
- Políticas **Row Level Security (RLS)** para que los visitantes solo puedan enviar sus formularios pero **nunca leer datos de otros clientes**.

---

## Paso 3: Conectar tu sitio web con tus credenciales

1. En Supabase, ve a **Project Settings** (ícono de engrane) → **API**.
2. Copia dos valores:
   - **Project URL** (ej. `https://abcdefghijkl.supabase.co`)
   - **Project API keys → `anon` / `public`** (⚠️ **NUNCA** uses `service_role` en el frontend).
3. Abre `supabase-config.js` en este proyecto y reemplaza:

```js
const SUPABASE_URL = 'https://TU-PROYECTO.supabase.co';
const SUPABASE_ANON_KEY = 'TU-SUPABASE-ANON-KEY';
```

---

## Paso 4: Crear tu cuenta de Administrador para `admin.html`

1. En Supabase, ve a **Authentication** → **Users** → **Add user** → **Create new user**.
2. Ingresa tu correo (ej. `centinelaprt@gmail.com`) y una contraseña segura, y marca **Auto Confirm User**.
3. Ahora ve al **SQL Editor** y ejecuta esta consulta (cambiando el correo por el tuyo):

```sql
update public.perfiles
set rol = 'admin'
where correo = 'centinelaprt@gmail.com';
```

4. ¡Listo! Ya puedes entrar a `admin.html` (o `https://centinelai.tech/admin.html`), iniciar sesión y administrar cotizaciones, pedidos, clientes y alertas EPP.

---

## Paso 5 (Opcional): Enviar alertas desde tu software local de IA (Python + YOLOv8)

Cuando tu sistema local detecte una infracción de EPP (por ejemplo `Without Helmet 0.96`), puedes sincronizarla a la nube desde Python:

```bash
pip install supabase
```

```python
from supabase import create_client

SUPABASE_URL = "https://TU-PROYECTO.supabase.co"
# En tu software local privado/Edge puedes usar la clave service_role en una variable de entorno
SUPABASE_SERVICE_KEY = "TU_SERVICE_ROLE_KEY_EN_ENV"

supabase = create_client(SUPABASE_URL, SUPABASE_SERVICE_KEY)

supabase.table("alertas_epp").insert({
    "camara": "CAM-01",
    "area": "Zona de Soldadura",
    "tipo_infraccion": "Without Helmet",
    "confianza": 96.0,
    "severidad": "alta",
    "resuelta": False
}).execute()
```

Las alertas aparecerán automáticamente en la pestaña **Alertas EPP (IA)** de `admin.html`.

---

## Paso 6: Subir los cambios a GitHub Pages

```bash
git add .
git commit -m "Integracion de base de datos Supabase y panel admin"
git push origin main
```
