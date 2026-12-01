#!/bin/bash
# Postbuild para Vercel:
# 1. Aplica migraciones de Prisma (sin destruir datos)
# 2. Crea el usuario admin SOLO si ADMIN_EMAIL y ADMIN_PASSWORD estan definidos
set -e

echo "Aplicando migraciones de Prisma..."
npx prisma migrate deploy

# Crear admin solo si las credenciales estan definidas en variables de entorno
if [ -n "$ADMIN_EMAIL" ] && [ -n "$ADMIN_PASSWORD" ]; then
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
    main().catch(e => { console.error(e); process.exit(1); }).finally(() => prisma.\$disconnect());
  "
else
  echo "ADMIN_EMAIL/ADMIN_PASSWORD no definidos - se omite la creacion del admin."
  echo "Define esas variables en Vercel (Project Settings -> Environment Variables)."
fi
