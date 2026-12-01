# Store Listing · MarketPoás · Google Play Console

## Información general
- **Nombre de la app:** MarketPoás
- **Nombre corto:** MarketPoás (máx. 30 caracteres: `MarketPoás`)
- **Package name (application ID):** `com.marketpoas.app`
- **Tipo de app:** Aplicación
- **Categoría:** Compras (Shopping)
- **Categoría secundaria (opcional):** Comunidad / Estilo de vida

---

## Descripción corta (max 80 caracteres)
```
Compra y vende en Poás, Costa Rica. Anuncios, mapa, chat y más.
```

---

## Descripción completa (max 4000 caracteres)
```
MarketPoás es el marketplace del cantón de Poás, Alajuela, Costa Rica. Compra y vende entre vecinos del cantón de forma simple, segura y local.

🌋 Compra y venta en Poás
- Publica anuncios de venta (SE VENDE) o de compra (SE COMPRA) en segundos
- Categorías: alimentos, vehículos, muebles, animales, herramientas, hogar, ropa, tecnología, artesanías, terrenos, empleados, servicios y más
- Filtra por distrito: San Pedro, San Juan, San Rafael, Sabana Redonda
- Busca por texto, precio, distrito y categoría
- Guarda tus búsquedas favoritas y recibe alertas

🗺️ Mapa interactivo del cantón
- Ve todos los anuncios en un mapa Leaflet con marcadores por categoría
- Activa "Cerca de mí" para ver anuncios cercanos a tu ubicación

💬 Chat en tiempo real
- Conversa con el vendedor o comprador directamente desde la app
- Notificaciones de mensajes no leídos

👤 Mi cuenta
- Administra tus anuncios: pausar, marcar como vendido, renovar, destacar o eliminar
- Ve tus favoritos, ofertas recibidas y búsquedas guardadas
- Cambia tu contraseña cuando quieras

🏛️ Comunidad del cantón
- Dashboard con estadísticas del cantón
- Tablón de la municipalidad: anuncios oficiales
- Eventos del cantón
- Comercios locales verificados

⭐ Funciones adicionales
- Ofertas: haz una oferta al vendedor con un mensaje
- Reseñas: califica y opina sobre otros usuarios
- Reportes: denuncia anuncios inapropiados
- Verificación de identidad (KYC) opcional con cédula y selfie (solo visible para el admin)
- Modo oscuro
- Notificaciones push
- Funciona offline: la app guarda la última sesión

🔒 Privacidad
- Tu nombre y teléfono aparecen solo en los anuncios que publicas
- Las fotos KYC se almacenan de forma privada (solo el admin las ve)
- Contraseñas protegidas con bcrypt
- Política de privacidad: https://marketpoas.vercel.app/privacidad.html

MarketPoás es una iniciativa de Tech Center CR para conectar a los vecinos del cantón de Poás. Hecho con cariño en Poás, Alajuela, Costa Rica. 🌋

Tech Center CR 2026
```

---

## Palabras clave (no se muestran a usuarios pero mejoran el ASO)
```
marketplace Poás, comprar Poás, vender Poás, Alajuela, Costa Rica, anuncios clasificados, segunda mano Poás, clasificados Poás, vecinos Poás, cantón Poás
```

---

## Detalles de contacto del desarrollador
- **Email:** admin@marketpoas.cr
- **Sitio web:** https://marketpoas.vercel.app/
- **Política de privacidad:** https://marketpoas.vercel.app/privacidad.html

---

## Categoría de contenido
- **Clasificación de contenido:** Para todos los públicos (E - Everyone)
- **Contiene anuncios:** No
- **Compras dentro de la app:** No
- **Anuncios dirigidos a niños:** No

---

## Target SDK / versión mínima
- **Min SDK:** 24 (Android 7.0) — cubre ~98% de dispositivos
- **Target SDK:** 35 (Android 15) — requisito Play Store 2025

---

## Permisos declarados (Data Safety form)

| Permiso | Uso | ¿Se comparte? | ¿Es opcional? |
|---|---|---|---|
| `INTERNET` | Conectar con el servidor | No | No (esencial) |
| `ACCESS_NETWORK_STATE` | Verificar conexión | No | No (esencial) |
| `CAMERA` | Tomar fotos para anuncios y KYC | No | Sí (solo cuando el usuario sube foto) |
| `ACCESS_FINE_LOCATION` | "Cerca de mí" en el mapa | No | Sí (solo si el usuario activa esa opción) |
| `ACCESS_COARSE_LOCATION` | Igual que el anterior | No | Sí |
| `READ_MEDIA_IMAGES` | Elegir fotos de la galería | No | Sí |

### Datos que la app recoge (llenar en Data Safety form)
- **Información personal:** Nombre, email, teléfono (al registrarse y publicar)
- **Imágenes y fotos:** Fotos de anuncios y KYC (opcionales)
- **Mensajes:** Chat entre usuarios
- **Identificadores:** Dirección IP (prevención de abuso)
- **Ubicación:** Aproximada/precisa (solo si el usuario activa "Cerca de mí")

### Cómo se protegen los datos
- Cifrado en tránsito: HTTPS/TLS obligatorio
- Cifrado en reposo: contraseñas con bcrypt, KYC en almacenamiento privado
- Los datos NO se comparten con terceros
- El usuario puede solicitar eliminación de su cuenta escribiendo a admin@marketpoas.cr

---

## Lista de versiones
- **versionCode:** 100
- **versionName:** 1.0.0
- **Notas de versión (Release notes):**
```
Primera versión pública de MarketPoás 🌋

- Compra y venta de anuncios en el cantón de Poás
- Mapa interactivo con marcadores por categoría
- Chat en tiempo real entre vecinos
- Tablón de la municipalidad, eventos y comercios locales
- Verificación de identidad (KYC) opcional
- Modo oscuro
- Deep links para compartir anuncios
```

---

## Hashes del certificado de firma
Estos valores te los pedirá Google Play al configurar App Signing:

- **SHA-256:** `8d34a687c7cc53c2dbf1c32be8e3e555c01a940a255c98861847194770932537`
- **SHA-1:** `1113a6991bfdea547c6b8d2a759b10c2fa5ea1ff`
- **MD5:** `2bd3d75e82b03b67c19e09d96b7e6d60`
