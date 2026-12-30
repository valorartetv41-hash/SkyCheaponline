# Entornos y variables

## Desarrollo local

La API escucha en `http://localhost:5096` y `https://localhost:7096`.
Cliente Astro: `http://localhost:4321`.
Admin Astro: `http://localhost:4322`.

## Variables servidor recomendadas

- `ConnectionStrings__SkyCheapDb`
- `Duffel__AccessToken` (clave de API de Duffel; sólo servidor)
- `LiveFlights__FeedUrl` (URL HTTPS del feed normalizado de vuelos de la aerolínea; sólo servidor)
- `LiveFlights__AccessToken` (token bearer opcional para ese feed; sólo servidor)
- `AdminAuth__Username` y `AdminAuth__Password` (credenciales provisionales del administrador; sólo servidor)
- `SiteSettings__FilePath` (archivo persistente para la configuración compartida de apariencia)
- `Cors__AllowedOrigins__0`
- `Cors__AllowedOrigins__1`
- Referencias a secretos almacenados en Azure Key Vault.
- Configuración de proveedores y endpoints por entorno.

No guardes claves reales en `appsettings.json`, archivos `.env` versionados ni en el código fuente.

La API expone `GET /api/v1/flights/search` con `origin`, `destination`, `departureDate` (ISO `yyyy-MM-dd`) y, opcionalmente, `adults` (1–9). Los aeropuertos deben ser códigos IATA de tres letras. Sin `Duffel__AccessToken`, responde `503 Service Unavailable`; los errores HTTP del proveedor se devuelven como `502 Bad Gateway`.

El selector de aeropuerto consulta `GET /api/v1/airports/search?q=...`, que busca nombres de aeropuerto y ciudades en Duffel Places y devuelve coincidencias con códigos IATA. El cliente conserva todas las ofertas de aerolínea que devuelve `GET /api/v1/flights/search`; no filtra por compañía.

Para desarrollo local, configura `Duffel__AccessToken` como variable de entorno del proceso que ejecuta la API. En producción, usa un gestor de secretos como Azure Key Vault. Nunca configures la clave como `PUBLIC_` o `EXPO_PUBLIC_`.

El mapa de operaciones consulta `GET /api/v1/flights/live`. Configura `LiveFlights__FeedUrl` con un endpoint HTTPS que devuelva JSON con la forma `{ "flights": [{ "id": "IB0421", "callsign": "IBE0421", "airline": "Iberia", "origin": "MAD", "destination": "BCN", "latitude": 40.47, "longitude": -3.56, "altitudeMeters": 8500, "speedKph": 760, "headingDegrees": 90, "updatedAt": "2026-06-12T10:30:00Z" }] }`; `callsign`, aerolínea, aeropuertos, métricas y fecha son opcionales salvo `id`, latitud y longitud. Si el feed requiere autenticación, guarda su token en `LiveFlights__AccessToken`. Sin URL configurada la API responde `503`; si el proveedor falla o devuelve datos no válidos, responde `502` (o `504` si vence el tiempo de espera). No uses credenciales `PUBLIC_` o `EXPO_PUBLIC_`.

El simulador del panel de cliente es una visualización orientativa de una ruta planificada; sus distancias y tiempos no son ofertas, horarios ni posiciones de vuelos reales.

El panel administra el fondo mediante `GET/PUT /api/v1/settings/travel-background`. La lectura es pública; las escrituras requieren una sesión de administrador creada en `POST /api/v1/admin/session`. En desarrollo, define las credenciales con `dotnet user-secrets`; en producción, usa `AdminAuth__Username` y `AdminAuth__Password` desde Key Vault. El inicio de sesión se limita a cinco intentos por minuto y usa cookie HttpOnly. Configura `Cors:AllowedOrigins` con los orígenes exactos de ambas webs.

El archivo de ajustes por defecto vive bajo `backend/SkyCheap.API/App_Data`. Para producción, apunta `SiteSettings__FilePath` a almacenamiento persistente; si hay varias instancias de API, todas deben compartir ese almacenamiento. El video debe estar disponible en una URL HTTPS directa y accesible desde el navegador.
