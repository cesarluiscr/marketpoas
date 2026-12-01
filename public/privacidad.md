# Política de Privacidad de MarketPoás

**Última actualización:** 1 de diciembre de 2026

MarketPoás ("la app") es una aplicación de marketplace para el cantón de Poás, Costa Rica, operada por **Tech Center CR**. Esta política describe qué datos recogemos, cómo se usan y qué derechos tienes.

## 1. Datos que recogemos

### Al registrarte
- **Nombre** y **email** (obligatorios).
- **Teléfono** (opcional, se muestra en tus anuncios para que te contacten).
- **Contraseña** (almacenada con hash bcrypt; nunca en texto plano).

### Al publicar un anuncio
- Texto, fotos, categoría, distrito, precio, condición y metadatos del anuncio.
- El **teléfono** que proporciones como contacto se muestra públicamente en el anuncio.

### Al usar el chat
- Mensajes que envías a otros usuarios para coordinar compras/ventas.
- Marca de tiempo de cada mensaje.

### Al solicitar verificación de identidad (KYC)
- **Foto de tu cédula de identidad** y **selfie sosteniendo la cédula**.
- Estas fotos se almacenan en **almacenamiento privado** del servidor, accesible **solo al administrador** del cantón. No son públicas en internet.

### Al usar la cámara, galería o ubicación
- Solo se accede a la **cámara**, **galería** o **ubicación** con tu permiso explícito en cada ocasión. No las usamos en segundo plano ni compartimos esa información.

### Datos de uso
- Dirección IP (para prevenir abuso y aplicar límites de uso).
- Cookies de sesión (NextAuth) para mantener tu sesión iniciada.

## 2. Cómo usamos tus datos
- Para permitir publicar, buscar, ofertar, chatear y compartir anuncios.
- Para verificar tu identidad cuando lo solicites (KYC).
- Para mostrar tu nombre/telefono **solo en los anuncios que publiques**.
- Para prevenir spam, fraude y abuso (rate limiting por IP).
- Para cumplir solicitudes legítimas de las autoridades del cantón de Poás.

## 3. Con quién compartimos tus datos
- **No vendemos ni alquilamos** tus datos a terceros.
- Tu nombre y teléfono aparecen **públicamente** en los anuncios que publicas (eso es parte del funcionamiento del marketplace).
- Los mensajes de chat son visibles solo entre los dos participantes.
- Las fotos KYC son visibles **solo al administrador** del cantón.
- Si la ley lo exige, podemos compartir datos con autoridades competentes de Costa Rica.

## 4. Almacenamiento y seguridad
- Los datos se almacenan en **Neon PostgreSQL** (EE. UU., región us-east-1) y la app está alojada en **Vercel**.
- Las contraseñas se protegen con **bcrypt** (salt único por usuario).
- Las fotos KYC se guardan en almacenamiento **privado del servidor** (no accesible por URL pública).
- Comunicación siempre cifrada con **HTTPS/TLS**.

## 5. Tus derechos
Puedes:
- **Ver** tus datos iniciando sesión en tu cuenta.
- **Editar** tu nombre, email y teléfono.
- **Cambiar tu contraseña** desde "Mi cuenta".
- **Eliminar** tus anuncios cuando quieras.
- **Solicitar la eliminación de tu cuenta** escribiendo a admin@marketpoas.cr.

## 6. Datos de menores
La app no está dirigida a menores de 18 años. No recogemos conscientemente datos de menores.

## 7. Cambios a esta política
Te avisaremos desde el Tablón de la Municipalidad dentro de la app si hacemos cambios importantes.

## 8. Contacto
Para preguntas sobre privacidad: **admin@marketpoas.cr**
