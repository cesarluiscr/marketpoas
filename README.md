# MarketPoás 🌋

Marketplace del cantón de Poás, Alajuela, Costa Rica.

## Características

- 📱 PWA instalable en Android
- 🗺️ Mapa interactivo del cantón
- 💬 Chat entre compradores y vendedores
- 🏛️ Tablón de la municipalidad
- 🎉 Eventos del cantón
- 🏪 Comercios locales
- ⭐ Reseñas y calificaciones
- 🔐 Verificación de identidad (KYC)
- 🌙 Modo oscuro
- 👤 Panel de administrador

## Admin
La contraseña del administrador **no está en este archivo**. Se crea al desplegar:

```bash
# Define una contraseña segura (recomendado) o deja que el script genere una aleatoria
ADMIN_PASSWORD="tu-contraseña-segura" bunx tsx scripts/create-admin.ts
```

El script te muestra las credenciales una sola vez en la terminal. Guardalas en un gestor de contraseñas.

## Tech Stack
- Next.js 16 + TypeScript
- Prisma ORM (SQLite)
- Tailwind CSS 4 + shadcn/ui
- NextAuth.js
- Socket.io (chat en tiempo real)
- Leaflet (mapa)

## Desarrollado por
Tech Center CR 2026
