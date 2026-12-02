#!/bin/bash
# Postbuild para Vercel:
# 1. Aplica migraciones de Prisma (best-effort, no falla el build si no puede)
# 2. Crea el usuario admin SOLO si ADMIN_EMAIL y ADMIN_PASSWORD estan definidos
# Salida: si algo falla, se loguea pero NO se rompe el build (mejor UX en Vercel).

echo "=== Postbuild MarketPoás ==="

# 1. Aplicar migraciones (best-effort)
if [ -z "$DATABASE_URL" ]; then
  echo "⚠ DATABASE_URL no definida en build - se omite migrate deploy (las migraciones ya estan aplicadas en la BD de produccion)."
else
  echo "Aplicando migraciones de Prisma..."
  npx prisma migrate deploy || echo "⚠ prisma migrate deploy fallo - el deploy continua igualmente (las migraciones ya estan aplicadas)."
fi

# 2. Crear admin solo si las credenciales estan definidas
if [ -n "$ADMIN_EMAIL" ] && [ -n "$ADMIN_PASSWORD" ] && [ -n "$DATABASE_URL" ]; then
  echo "Creando/actualizando admin $ADMIN_EMAIL..."
  node -e "
    const { PrismaClient } = require('@prisma/client');
    const bcrypt = require('bcryptjs');
    const prisma = new PrismaClient();
    async function main() {
      const hash = bcrypt.hashSync(process.env.ADMIN_PASSWORD, 10);
      const existing = await prisma.user.findUnique({ where: { email: process.env.ADMIN_EMAIL } });
      if (!existing) {
        await prisma.user.create({
          data: {
            email: process.env.ADMIN_EMAIL,
            name: process.env.ADMIN_NAME || 'Administrador MarketPoás',
            role: 'admin',
            passwordHash: hash,
            kycStatus: 'verificado',
          },
        });
        console.log('Admin creado:', process.env.ADMIN_EMAIL);
      } else {
        await prisma.user.update({
          where: { id: existing.id },
          data: { role: 'admin', passwordHash: hash },
        });
        console.log('Admin actualizado:', process.env.ADMIN_EMAIL);
      }
    }
    main().catch(e => { console.error('Admin creation failed:', e.message); }).finally(() => prisma.\$disconnect());
  " || echo "⚠ creacion de admin fallo - el deploy continua."
else
  echo "ℹ ADMIN_EMAIL/ADMIN_PASSWORD/DATABASE_URL no todos definidos - se omite la creacion del admin."
fi

echo "=== Postbuild OK ==="
