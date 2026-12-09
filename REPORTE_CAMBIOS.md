# Reporte Técnico de Refactorización y Buenas Prácticas — `centinela-web`

Este documento resume la refactorización arquitectónica aplicada al proyecto **Centinela AI** (`centinela-web`), conservando estrictamente el stack **HTML5, CSS3, JavaScript moderno (ES Modules) y Supabase**, 100% compatible con **GitHub Pages** (`centinelai.tech`) y preservando el diseño visual original.

---

## 1. Estructura de Carpetas (Antes vs. Después)

### Antes (archivos planos con lógica acoplada en cada HTML)

```text
centinela-web/
├── CNAME
├── README.md
├── SUPABASE_SETUP.md
├── index.html                  # Encabezado, pie y JS de planes embebidos
├── cotizar.html                # Validación nativa HTML + llamadas directas a Supabase inline
├── pago.html                   # Validación básica + lógica inline
├── admin.html                  # Todo el CRUD, filtros y renderizado inline en un solo HTML
├── style.css
├── supabase-config.js          # Objeto global único con consultas mezcladas
├── supabase/
│   └── schema.sql
└── (imágenes y recursos estáticos: Logo Centinela.PNG, Sistema.jpeg, etc.)
```

### Después (Arquitectura Modular: MVC + Singleton + DAO + Plantillas + Front Controller)

```text
centinela-web/
├── config/
│   └── Conexion.js             # Patrón Singleton (única instancia del cliente Supabase)
├── utils/
│   └── seguridad.js            # Utilidad anti-XSS e(texto) y formateadores compartidos
├── modelos/
│   ├── Validador.js            # Validaciones robustas en JS (trim, RegExp, fechas >= hoy)
│   ├── PlanDAO.js              # Patrón DAO (lectura de tabla `planes`)
│   ├── CotizacionDAO.js        # Patrón DAO (CRUD completo tabla `cotizaciones`)
│   ├── PagoDAO.js              # Patrón DAO (CRUD completo tabla `pedidos`)
│   └── ClienteDAO.js           # Patrón DAO (CRUD completo tabla `clientes`)
├── vistas/
│   ├── plantilla/
│   │   ├── encabezado.js       # Plantilla reutilizable <header> + <nav>
│   │   └── pie.js              # Plantilla reutilizable <footer> con año dinámico
│   ├── InicioVista.js          # Renderizado de tarjetas de planes (con escape XSS)
│   ├── CotizarVista.js         # Renderizado de errores por campo y resumen seguro
│   ├── PagoVista.js            # Renderizado de checkout, errores y confirmación segura
│   └── AdminVista.js           # Renderizado de KPIs, alertas condicionales, tablas y modal
├── controladores/
│   ├── FrontController.js      # Patrón Front Controller (?ruta=...) + manejo de 404
│   ├── AuthController.js       # Control de sesiones (Login/Logout + verificación rol admin)
│   ├── InicioController.js     # Controlador MVC de index.html
│   ├── CotizarController.js    # Controlador MVC de cotizar.html
│   ├── PagoController.js       # Controlador MVC de pago.html
│   └── AdminController.js      # Controlador MVC de admin.html (filtros GET, búsqueda, CRUD)
├── supabase/
│   └── schema.sql              # Esquema PostgreSQL + políticas RLS
├── index.js                    # Punto de entrada del Front Controller para index.html
├── index.html                  # Vista limpia (sin llamadas directas a Supabase)
├── cotizar.html                # Formulario con `novalidate` y `<span class="error">`
├── pago.html                   # Formulario con `novalidate` y `<span class="error">`
├── admin.html                  # Panel protegido por sesión con filtros/búsqueda GET
├── 404.html                    # Página personalizada 404 (compatible con GitHub Pages)
├── style.css                   # Estilos originales + estados, errores, modal y 404
├── supabase-config.js          # Puente de compatibilidad que re-exporta `Conexion`
├── REPORTE_CAMBIOS.md          # Este documento técnico
├── SUPABASE_SETUP.md
├── CNAME
├── README.md
└── (imágenes y recursos estáticos)
```

---

## 2. Detalle de Archivos Creados y Modificados

| Archivo | Estado | Responsabilidad principal | Patrón / Práctica aplicada |
| :--- | :--- | :--- | :--- |
| `config/Conexion.js` | Creado | Crea y comparte una única instancia del cliente Supabase usando solo URL y clave pública (`publishable`). | **Singleton** / Seguridad de credenciales |
| `utils/seguridad.js` | Creado | Implementa `e(texto)` para escapar `< > " ' &`, además de utilidades de fecha, folio y moneda. | **Protección XSS** |
| `modelos/Validador.js` | Creado | Valida formularios en JS puro: `trim()`, longitudes máximas, email, fechas no anteriores a hoy y `RegExp` (teléfono, hora 24h, RFC, tarjeta/CVV). | **MVC (Modelo)** / Validación robusta |
| `modelos/PlanDAO.js` | Creado | Encapsula consultas `listar()` y `buscarPorSlug()` sobre la tabla `planes`. | **DAO** / **MVC (Modelo)** |
| `modelos/CotizacionDAO.js` | Creado | Encapsula CRUD completo (`listar`, `buscar`, `insertar`, `actualizar`, `eliminar`) sobre `cotizaciones`. | **DAO** / **MVC (Modelo)** |
| `modelos/PagoDAO.js` | Creado | Encapsula CRUD completo sobre `pedidos` (sin almacenar tarjeta completa, vencimiento ni CVV). | **DAO** / **MVC (Modelo)** / Seguridad |
| `modelos/ClienteDAO.js` | Creado | Encapsula CRUD completo sobre `clientes`. | **DAO** / **MVC (Modelo)** |
| `vistas/plantilla/encabezado.js` | Creado | Inyecta el `<header>` y `<nav>` reutilizable en todas las páginas, ajustando anclas y enlace activo. | **Plantillas reutilizables (Template)** |
| `vistas/plantilla/pie.js` | Creado | Inyecta el `<footer>` reutilizable con el año dinámico generado con `new Date().getFullYear()`. | **Plantillas reutilizables (Template)** |
| `vistas/InicioVista.js` | Creado | Renderiza las tarjetas de planes desde la BD aplicando `e()`. | **MVC (Vista)** / XSS |
| `vistas/CotizarVista.js` | Creado | Pinta errores `<span class="error">` bajo cada campo y muestra el resumen escapado con `e()`. | **MVC (Vista)** / Validación / XSS |
| `vistas/PagoVista.js` | Creado | Pinta el plan seleccionado, errores por campo y confirmación escapada con `e()`. | **MVC (Vista)** / Validación / XSS |
| `vistas/AdminVista.js` | Creado | Renderiza tablas dinámicas, clases CSS por estado, KPIs, alertas condicionales, barra GET y modal de edición. | **MVC (Vista)** / Estados / XSS |
| `controladores/FrontController.js` | Creado | Resuelve rutas vía `?ruta=...` y redirige cualquier ruta desconocida a `404.html`. | **Front Controller** / Enrutamiento 404 |
| `controladores/AuthController.js` | Creado | Maneja login, logout y validación de rol `admin` mediante Supabase Auth. | **Control de Sesiones** / **MVC (Controlador)** |
| `controladores/InicioController.js` | Creado | Coordina plantillas, animaciones, partículas y `PlanDAO` en `index.html`. | **MVC (Controlador)** |
| `controladores/CotizarController.js` | Creado | Coordina envío de cotizaciones, validación `Validador`, guardado con `CotizacionDAO` y WhatsApp. | **MVC (Controlador)** |
| `controladores/PagoController.js` | Creado | Coordina checkout, `PlanDAO`, `Validador`, `PagoDAO` y limpieza inmediata de tarjeta. | **MVC (Controlador)** |
| `controladores/AdminController.js` | Creado | Coordina sesiones, filtros por URL GET (`?estado=`, `?q=`, `?tab=`), contadores, edición y eliminación. | **MVC (Controlador)** / **Filtros GET** / CRUD |
| `index.js` | Creado | Punto de entrada que ejecuta `FrontController.despachar()` y arranca `InicioController`. | **Front Controller** |
| `404.html` | Creado | Página personalizada de error 404 con plantillas compartidas y ruta escapada con `e()`. | **Manejo 404 (GitHub Pages)** / XSS |
| `index.html` | Modificado | Se eliminó HTML duplicado de `<nav>` y `<footer>` y scripts inline; ahora carga `index.js`. | **Plantillas** / **MVC** |
| `cotizar.html` | Modificado | Se agregaron plantillas, `novalidate`, campos de fecha y hora, y `<span class="error">` por campo. | **Plantillas** / Validación |
| `pago.html` | Modificado | Se agregaron plantillas, `novalidate`, fecha de instalación y `<span class="error">` por campo. | **Plantillas** / Validación |
| `admin.html` | Modificado | Se agregaron plantillas, barra de filtros GET (`?estado=`), buscador `<form method="GET">` (`?q=`), alertas condicionales y modal de edición. | **Plantillas** / **Filtros GET** / **Sesiones** |
| `style.css` | Modificado | Se conservaron todos los estilos existentes y se añadieron estilos para `.estado-*`, `span.error`, `.input-invalido`, barra GET, alertas, modal y `404.html`. | Diseño visual / Estados dinámicos |
| `supabase-config.js` | Modificado | Re-exporta `Conexion` desde `config/Conexion.js` evitando duplicar credenciales. | **Singleton** / Limpieza |

---

## 3. Explicación Técnica de Cada Implementación

### 3.1. Plantillas reutilizables (`encabezado.js` y `pie.js`)
Todas las vistas (`index.html`, `cotizar.html`, `pago.html`, `admin.html` y `404.html`) únicamente declaran los contenedores `<div id="app-header"></div>` y `<div id="app-footer"></div>`. Cada controlador invoca `renderizarEncabezado({ paginaActual })` y `renderizarPie()`, evitando duplicación y generando el año dinámicamente:

```js
// vistas/plantilla/pie.js
const anioActual = new Date().getFullYear();
// ... &copy; ${e(anioActual)} Centinela AI. Tehuacán, Puebla.
```

### 3.2. Patrón Singleton (`config/Conexion.js`)
Impedimos la instanciación directa (`new Conexion()`) y almacenamos el cliente de Supabase en un campo privado estático `#instancia` que se crea una única vez:

```js
// config/Conexion.js
export class Conexion {
    static #instancia = null;

    constructor() {
        throw new Error('Usa Conexion.obtener() en lugar de new Conexion().');
    }

    static obtener() {
        if (!Conexion.#instancia) {
            Conexion.#instancia = window.supabase.createClient(
                SUPABASE_URL,
                SUPABASE_ANON_KEY
            );
        }
        return Conexion.#instancia;
    }
}
```

### 3.3. Patrón DAO (`modelos/CotizacionDAO.js`, `PagoDAO.js`, `ClienteDAO.js`, `PlanDAO.js`)
Las vistas HTML ya no conocen ni importan Supabase. Toda operación CRUD pasa por un DAO dedicado que consume `Conexion.obtener()`:

```js
// modelos/CotizacionDAO.js
export class CotizacionDAO {
    static TABLA = 'cotizaciones';

    static async listar() {
        const db = Conexion.obtener();
        const { data, error } = await db
            .from(CotizacionDAO.TABLA)
            .select('*')
            .order('created_at', { ascending: false });
        if (error) throw error;
        return data || [];
    }

    static async actualizar(id, cambios) {
        const db = Conexion.obtener();
        const { data, error } = await db
            .from(CotizacionDAO.TABLA)
            .update(cambios)
            .eq('id', id)
            .select()
            .maybeSingle();
        if (error) throw error;
        return data;
    }
}
```

### 3.4. Front Controller y Página 404 (`controladores/FrontController.js` + `404.html`)
`FrontController.despachar()` lee `?ruta=...` desde `URLSearchParams`. Si la ruta existe en el mapa `FrontController.RUTAS` (`inicio`, `cotizar`, `pago`, `admin`), redirige conservando los demás parámetros GET; si no existe, redirige a `404.html?ruta=...` (y en GitHub Pages cualquier ruta de archivo inexistente como `/no-existe` también sirve automáticamente `404.html`).

### 3.5. Protección contra XSS (`utils/seguridad.js`)
Se creó la función `e(texto)` y se aplica en **todas las vistas** antes de insertar datos de usuarios o BD en `innerHTML`:

```js
// utils/seguridad.js
const MAPA_ESCAPE_HTML = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
};

export function e(texto) {
    if (texto === null || texto === undefined) return '';
    return String(texto).replace(/[&<>"']/g, (c) => MAPA_ESCAPE_HTML[c]);
}
```

### 3.6. Validación robusta con `novalidate` (`modelos/Validador.js`)
Los formularios de `cotizar.html` y `pago.html` incluyen `novalidate` para desactivar los globos nativos del navegador y delegar el control a `Validador`:
- Limpieza con `trim()` y verificación de campos obligatorios y longitud máxima (`80`, `100`, `120`, `500`).
- Validación de correo, teléfono (10–15 dígitos), horario 24h (`HH:MM`), RFC oficial SAT y vencimiento/CVV mediante expresiones regulares (`REGEX`).
- Validación de fechas reales que **no sean anteriores a hoy** (`Validador.validarFechaNoPasada()`).
- Si falla la validación, el formulario no se reinicia (se conservan los datos escritos) y cada error se renderiza en su `<span class="error" id="error-...">`.

### 3.7. Listados dinámicos, estados CSS, contadores, filtros GET y buscador GET (`AdminController.js` + `AdminVista.js`)
- **Clases CSS por estado:** cada fila y badge aplica `.estado-pendiente`, `.estado-realizada`, `.estado-pagada` o `.estado-cancelada`.
- **Contadores y alerta condicional:** se calcula el total visible y los pendientes; si `pendientes === 0` se muestra alerta verde (`alerta-ok`), si `pendientes > 3` alerta roja prioritaria (`alerta-urgente`), y entre `1` y `3` alerta informativa (`alerta-info`).
- **Filtros por estado y buscador GET:**

```js
// controladores/AdminController.js
const params = new URLSearchParams(window.location.search);
const tabParam = (params.get('tab') || 'cotizaciones').trim().toLowerCase();
const estadoParam = (params.get('estado') || '').trim().toLowerCase();
const qParam = (params.get('q') || '').trim();
```

El buscador utiliza `<form method="GET" action="admin.html">` con `name="q"` y los filtros son enlaces reales `admin.html?tab=cotizaciones&estado=pendiente`, actualizando la URL, la tabla y los contadores.

### 3.8. Control de sesiones (`controladores/AuthController.js`)
Al abrir `admin.html`, `AdminController` consulta `AuthController.verificarAccesoAdmin()`, que valida la sesión en Supabase Auth y comprueba que el registro en `public.perfiles` tenga `rol = 'admin'`. Sin sesión válida, el dashboard permanece oculto y únicamente se muestra el formulario de acceso. Al pulsar **Cerrar Sesión**, se ejecuta `AuthController.cerrarSesion()` y se redirige a `admin.html`.

---

## 4. Guía Rápida de Pruebas para Capturas de Pantalla

Levanta el proyecto localmente en `http://localhost:5500` (o ábrelo en `https://centinelai.tech` tras hacer push) y sigue estos 5 escenarios:

### Prueba 1: Filtros por estado y buscador GET (con URL visible)
1. Inicia sesión en `http://localhost:5500/admin.html`.
2. Haz clic en el botón **Pendientes** en la barra de filtros → verifica que la barra de direcciones cambie a:
   `http://localhost:5500/admin.html?tab=cotizaciones&estado=pendiente`
3. Escribe una palabra en el buscador (ej. `puebla` o el nombre de una empresa) y presiona **Buscar** → verifica la URL:
   `http://localhost:5500/admin.html?tab=cotizaciones&estado=pendiente&q=puebla`
4. Comprueba que la tabla, las badges `.estado-pendiente`, los contadores y el banner de alerta condicional se actualizaron. **Toma captura mostrando la barra de direcciones.**
5. Prueba también los botones **Editar** (lápiz) y **Eliminar** (bote de basura con diálogo de confirmación).

### Prueba 2: Validación con `novalidate`, errores por campo y conservación de datos
1. Abre `http://localhost:5500/cotizar.html`.
2. Escribe un nombre válido (ej. `Carlos López`), deja **Empresa** vacía, escribe un correo inválido (`carlos@mal`), un teléfono corto (`1234`), una fecha pasada (`2024-01-01`) y una hora inválida (`29:99`).
3. Presiona **ENVIAR SOLICITUD**.
4. Verifica que **no aparecen globos nativos del navegador**, que el texto `Carlos López` se conserva intacto en su input y que cada campo inválido muestra su `<span class="error">` en rojo debajo. **Toma captura.**

### Prueba 3: Seguridad contra XSS (`<script>alert('hola')</script>`)
1. En `http://localhost:5500/cotizar.html`, llena el formulario con datos válidos, pero en **Nombre Completo** o **Mensaje** escribe exactamente:
   ```html
   <script>alert('hola')</script>
   ```
2. Envía el formulario.
3. Comprueba que **NO se abre ninguna ventana `alert('hola')`** y que el texto aparece literalmente impreso de forma segura tanto en la tarjeta de resumen de `cotizar.html` como al recargar `http://localhost:5500/admin.html`. **Toma captura.**
4. *(Opcional)* También puedes probar `http://localhost:5500/404.html?ruta=<script>alert('hola')</script>` y confirmar que se muestra escapado sin ejecutarse.

### Prueba 4: Front Controller y página 404 personalizada
1. En el navegador entra a una ruta inexistente usando el Front Controller:
   `http://localhost:5500/index.html?ruta=modulo-inexistente`
2. Verifica que `FrontController` te redirige automáticamente a `404.html?ruta=modulo-inexistente` mostrando la página personalizada **404** con encabezado y pie reutilizables. **Toma captura mostrando la URL.**
3. Verifica también que `http://localhost:5500/index.html?ruta=cotizar` redirige correctamente a `cotizar.html`.

### Prueba 5: Control de sesiones (Login / Logout) en `admin.html`
1. Abre `http://localhost:5500/admin.html` sin sesión (o tras hacer clic en **Cerrar Sesión**).
2. Comprueba que las tablas de datos no son accesibles y se exige iniciar sesión en **Centro de Comando**. **Toma captura del login.**
3. Inicia sesión con tu cuenta administradora, verifica el acceso al dashboard y luego presiona **Cerrar Sesión** para comprobar que vuelve al formulario de login. **Toma captura del dashboard autenticado.**
