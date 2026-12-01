# Cómo desplegar MarketPoás en Vercel (gratis)

## Paso 1: Subir a GitHub
1. Crea una cuenta en github.com (si no tienes)
2. Crea un nuevo repositorio llamado "marketpoas"
3. Sube todos los archivos del proyecto

## Paso 2: Conectar Vercel
1. Ve a vercel.com y crea una cuenta (gratis)
2. Toca "New Project"
3. Importa tu repositorio de GitHub
4. Vercel detecta Next.js automáticamente
5. En "Environment Variables" agrega:
   - DATABASE_URL = file:/tmp/marketpoas.db
   - NEXTAUTH_SECRET = marketpoas-secret-key-2026-tech-center-cr
   - NEXTAUTH_URL = https://[tu-proyecto].vercel.app
6. Toca "Deploy"
7. Espera 2-3 minutos

## Paso 3: Crear el admin
Después del deploy, ejecuta el script de creación de admin desde la terminal de Vercel:

```bash
# Opción A: definir tu propia contraseña segura
ADMIN_PASSWORD="tu-contraseña-segura" bunx tsx scripts/create-admin.ts

# Opción B: dejar que el script genere una aleatoria (se muestra una sola vez)
bunx tsx scripts/create-admin.ts
```

Guarda las credenciales en un gestor de contraseñas. **No las subas al repositorio.**

## Paso 4: Usar la URL en el APK
La URL será algo como: https://marketpoas-xxxxx.vercel.app
Usa esa URL en el APK de Android.
