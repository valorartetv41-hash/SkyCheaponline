# Arquitectura

## Aplicaciones

| Aplicación | Tecnología | URL objetivo |
|---|---|---|
| Cliente | Astro + React | `www.skycheap.com` |
| Administración | Astro + React | `control.skycheap.com` |
| API | ASP.NET Core .NET 11 | `api.skycheap.com` |
| Móvil | React Native + Expo | Google Play / App Store |

Las tres interfaces consumen la misma API. Ningún frontend se conecta directamente a SQL Server.

## Backend modular

- Domain: entidades y reglas puras del negocio.
- Application: casos de uso y contratos.
- Infrastructure: persistencia, Azure y adaptadores de proveedores.
- API: HTTP, autenticación, autorización, OpenAPI y composición.

Mantener el monolito modular mientras el negocio y el equipo evolucionan. Extraer workers o servicios sólo cuando exista una razón operativa clara.

## Próximos módulos recomendados

1. Identity + RBAC + MFA de administración.
2. Clientes y perfiles.
3. Adaptadores de proveedores de vuelos.
4. Ofertas y atribución comercial.
5. Reservas y pasajeros.
6. Pagos, webhooks y reembolsos.
7. Ledger, comisiones y liquidaciones.
8. RR. HH. y vendedores.
9. Membresías, boarding ID y recompensas.
10. Social, moderación y notificaciones.
11. Operaciones y mapa.
12. Analítica y auditoría.
