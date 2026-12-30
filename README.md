# SkyCheap — plataforma de vuelos

Monorepositorio inicial para desarrollar SkyCheap con:
- Web cliente: Astro + React + TypeScript.
- Web administración: Astro + React + TypeScript, en una aplicación independiente.
- Backend central: ASP.NET Core / .NET 11.
- Aplicación móvil: React Native + Expo + TypeScript.
- Base de datos objetivo: Azure SQL.
- Infraestructura objetivo: Azure App Service, Blob Storage, Service Bus, Key Vault y Application Insights.

La búsqueda de vuelos ya está conectada con el API de Duffel. Para consultar ofertas reales debes proporcionar una clave de Duffel en el entorno del servidor. Reservas, pagos, identidad, Azure y tiendas móviles aún requieren sus integraciones y credenciales correspondientes.

## Requisitos

- .NET SDK 11.0.101 o posterior dentro de la línea 11.0.
- Node.js LTS compatible con la versión de Expo que instales.
- npm.
- Visual Studio 2026 con la carga de trabajo ASP.NET y desarrollo web, o VS Code.
- Git.
- Docker Desktop (opcional, para SQL Server local).

Comprueba las versiones:

```bash
dotnet --version
node --version
npm --version
git --version
```

## Estructura

```text
SkyCheap/
├── apps/
│   ├── client-web/       # www.skycheap.com
│   ├── admin-web/        # control.skycheap.com
│   └── mobile-app/       # Android / iOS (Expo + React Native)
├── backend/
│   ├── SkyCheap.sln
│   ├── SkyCheap.API/
│   ├── SkyCheap.Domain/
│   ├── SkyCheap.Application/
│   └── SkyCheap.Infrastructure/
├── database/
│   ├── migrations/
│   └── seed/
├── infrastructure/
│   └── azure/
├── docs/
├── .github/workflows/
└── docker-compose.yml
```

## Primer arranque

### 1. Backend .NET 11

Desde la carpeta raíz:

```bash
cd backend
dotnet restore SkyCheap.sln
dotnet build SkyCheap.sln
dotnet run --project SkyCheap.API
```

API local: `http://localhost:5096`
OpenAPI: `http://localhost:5096/openapi/v1.json` (si el entorno Development está activo).

Configura la credencial sólo en el servidor; no la incluyas en el frontend:

```bash
export Duffel__AccessToken="tu_clave_de_duffel"
```

El acceso provisional al panel se configura fuera del repositorio, mediante User Secrets en desarrollo:

```bash
dotnet user-secrets set "AdminAuth:Username" "<usuario>" --project backend/SkyCheap.API
dotnet user-secrets set "AdminAuth:Password" "<contraseña>" --project backend/SkyCheap.API
```

En producción define `AdminAuth__Username` y `AdminAuth__Password` desde un gestor de secretos. El inicio de sesión usa una cookie HttpOnly, aplica límite de intentos y protege los cambios de configuración. No guardes credenciales en Astro ni en archivos versionados.

El administrador cambia el video global desde `apps/admin-web`, en “Configuración”. La URL debe ser un enlace HTTPS directo a un archivo `.mp4`, `.webm` u `.ogg`; la API guarda el ajuste en `backend/SkyCheap.API/App_Data/site-settings.json` por defecto. En producción configura `SiteSettings__FilePath` en almacenamiento persistente compartido por la API para que los cambios se mantengan entre reinicios y lleguen a todos los usuarios.

Pruebas de salud y búsqueda de vuelos:

```bash
curl http://localhost:5096/api/v1/health
curl "http://localhost:5096/api/v1/flights/search?origin=BCN&destination=MAD&departureDate=2027-01-10&adults=1"
```

### 2. Web cliente

En otra terminal:

```bash
cd apps/client-web
npm install
npm run dev
```

Por defecto Astro usa `http://localhost:4321`.

### 3. Panel de administración

En otra terminal:

```bash
cd apps/admin-web
npm install
npm run dev
```

Por defecto Astro usa `http://localhost:4322`.

## Vista previa pública

Al finalizar el workflow de GitHub Pages, puedes abrir los paneles en:

- Cliente: `https://valorartetv41-hash.github.io/SkyCheaponline/client/`
- Administración: `https://valorartetv41-hash.github.io/SkyCheaponline/admin/`

Es una vista previa estática para revisar la interfaz. La búsqueda Duffel, el inicio de sesión y los ajustes compartidos necesitan que también se despliegue la API.

### 4. Aplicación móvil

```bash
cd apps/mobile-app
npm install
npx expo start
```

Instala Expo Go en tu teléfono para probar el prototipo o ejecuta un emulador Android/iOS.

## Configuración de API

Cada web y la app móvil leen la URL pública de la API desde variables de entorno.

- Cliente: copia `apps/client-web/.env.example` a `apps/client-web/.env`.
- Admin: copia `apps/admin-web/.env.example` a `apps/admin-web/.env`.
- Móvil: configura `EXPO_PUBLIC_API_URL` en `apps/mobile-app/.env`.

No introduzcas secretos en variables `PUBLIC_` o `EXPO_PUBLIC_`: se incorporan al cliente.

## Abrir en Visual Studio

1. Extrae el ZIP.
2. Abre `backend/SkyCheap.sln` en Visual Studio 2026.
3. Establece `SkyCheap.API` como proyecto de inicio.
4. Restaura NuGet y ejecuta.
5. Para editar las webs, abre la carpeta raíz en VS Code o abre cada carpeta `apps/*` en una terminal.

Visual Studio es ideal para la solución .NET. Las webs Astro y React Native se desarrollan cómodamente desde VS Code.

## Git: conectar tu repositorio

Si vas a continuar en el repositorio existente:

```bash
git init
git add .
git commit -m "chore: base inicial SkyCheap .NET 11"
git branch -M main
git remote add origin https://github.com/Kdought1995/SkyCheap.git
git push -u origin main
```

Si el repositorio ya tiene historial local o remoto, **no ejecutes `git init` ni sobrescribas ramas a ciegas**. Clona primero el repositorio y copia/integra esta estructura en una rama nueva.

Flujo recomendado:

```bash
git checkout -b feature/primer-modulo
# desarrolla y prueba
git add .
git commit -m "feat: primer modulo"
git push -u origin feature/primer-modulo
```

Después crea un Pull Request hacia `main`.

## Seguridad y despliegue

- Las claves de Duffel, Amadeus, Stripe y otros proveedores deben vivir en Azure Key Vault o en secretos del entorno servidor.
- No guardes contraseñas ni claves reales en Git.
- La web cliente y el panel admin son frontends separados; la autorización real se valida siempre en la API.
- No conectes el navegador directamente a Azure SQL.
- La búsqueda de vuelos consulta Duffel en tiempo real cuando `Duffel__AccessToken` está configurado. Sin la clave, la API responde `503`; los errores del proveedor se comunican como `502`.
- Los usuarios y el panel admin consumen el video de fondo compartido desde la API; sólo un administrador autenticado puede cambiarlo.
- La integración actual busca ofertas; no crea órdenes ni emite billetes. No proceses pagos o reservas como si estuvieran implementados.
- Antes de producción deben implementarse autenticación, permisos, validación de precios, reservas, pagos, emisión, reembolsos, auditoría, RGPD y contratos con proveedores.

Consulta `docs/` para continuar por módulos.
