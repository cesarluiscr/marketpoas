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
- Sube hasta 5 fotos por anuncio con galería y zoom
- Categorías: alimentos, vehículos, muebles, animales, herramientas, hogar, ropa, tecnología, artesanías, terrenos, empleados, servicios y más
- Filtra por distrito: San Pedro, San Juan, San Rafael, Sabana Redonda
- Busca por texto, precio mínimo/máximo, condición (nuevo/usado) y categoría
- Guarda tus búsquedas favoritas y recibe alertas de nuevos anuncios
- Edita tus anuncios publicados cuando quieras

🗺️ Mapa interactivo del cantón
- Ve todos los anuncios en un mapa con marcadores agrupados por cercanía
- Activa "Cerca de mí" para ver anuncios cercanos a tu ubicación (Haversine real)
- Toca un marcador para ver el anuncio completo

💬 Chat en tiempo real
- Conversa con el vendedor o comprador directamente desde la app
- Indicador "escribiendo..." en tiempo real
- Notificaciones push de nuevos mensajes, ofertas y preguntas
- Bloquea usuarios problemáticos

👤 Mi cuenta
- Administra tus anuncios: editar, pausar, marcar como vendido, renovar, destacar o eliminar
- Ve tus favoritos, ofertas recibidas y búsquedas guardadas
- Estadísticas de vendedor: vistas, favoritos, ofertas, reseñas, gráficos
- Cambia tu contraseña cuando quieras
- Activa notificaciones push con un toque

🏛️ Comunidad del cantón
- Dashboard con estadísticas del cantón
- Tablón de la municipalidad: anuncios oficiales
- Eventos del cantón
- Comercios locales verificados

⭐ Funciones adicionales
- Ofertas: haz una oferta al vendedor con un mensaje
- Preguntas públicas en cada anuncio
- Reseñas: califica y opina sobre otros usuarios; el vendedor puede responder
- Perfil público de vendedor con badges de verificación, otros anuncios y reseñas
- Verificación de identidad (KYC) con cédula y selfie (solo visible para el admin)
- Compartir en WhatsApp nativo
- Modo oscuro
- Multi-idioma: español e inglés
- Funciona offline: la app guarda la última sesión
- Onboarding de 3 pasos para nuevos usuarios

🔒 Privacidad y seguridad
- Contraseñas protegidas con bcrypt
- Fotos KYC se almacenan de forma privada (solo el admin las ve)
- Rate limiting anti-spam y anti-brute-force
- Headers de seguridad (CSP, HSTS, X-Frame-Options)
- Bloqueo de usuarios
- Política de privacidad: https://marketpoas.vercel.app/privacidad.html

MarketPoás es una iniciativa de Tech Center CR para conectar a los vecinos del cantón de Poás. Hecho con cariño en Poás, Alajuela, Costa Rica. 🌋

Tech Center CR 2026
```

---

## Palabras clave (no se muestran a usuarios pero mejoran el ASO)
```
marketplace Poás, comprar Poás, vender Poás, Alajuela, Costa Rica, anuncios clasificados, segunda mano Poás, clasificados Poás, vecinos Poás, cantón Poás, marketplace Costa Rica, buy sell Poás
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
- **Compras dentro de la app:** Sí (promociones destacadas, opcional)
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
| `POST_NOTIFICATIONS` | Notificaciones push de mensajes/ofertas | No | Sí (Android 13+) |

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
- **versionCode:** 200
- **versionName:** 1.1.0
- **Notas de versión (Release notes):**
```
MarketPoás 1.1.0 - Actualización mayor 🌋

NUEVO:
- Galería de imágenes múltiples (hasta 5 fotos por anuncio) con zoom y lightbox
- Editar anuncios publicados (título, precio, descripción, fotos)
- Vencimiento automático de anuncios a 30 días con renovación
- Compartir en WhatsApp nativo (botón directo al vendedor)
- Perfil público de vendedor con badges, estadísticas y otros anuncios
- Estadísticas de vendedor con gráficos y top listings
- Carrusel de anuncios destacados en la home
- Onboarding de 3 pasos para nuevos usuarios
- Multi-idioma: español e inglés
- Búsqueda por imagen con IA
- Precio sugerido por IA
- Detección de spam/fraude con IA (admin)
- Clustering de marcadores en el mapa
- Indicador "escribiendo..." en chat
- Responder a reseñas (vendedor)
- Filtros avanzados: rango de precio y condición
- Bloqueo de usuarios
- Verificación de email y teléfono
- Recuperación de contraseña
- Notificaciones push
- Ordenamiento por distancia (Haversine)
- Pagos con Stripe para promociones (opcional)

MEJORADO:
- Contraseñas con bcrypt (más seguro)
- Chat en tiempo real con autenticación
- Rate limiting anti-brute-force
- Headers de seguridad completos
- PWA con offline fallback
- SEO mejorado (sitemap, OpenGraph)
- Accesibilidad (lectores de pantalla, teclado)
```

---

## Hashes del certificado de firma
Estos valores te los pedirá Google Play al configurar App Signing:

- **SHA-256:** `8F:25:CF:EA:01:A1:31:9C:EA:0D:CF:B3:E1:3D:03:AC:42:EE:48:6D:C5:27:35:21:10:80:4B:C2:63:75:38:ED`
- **SHA-1:** `00:18:B6:43:D7:DB:31:D2:F3:AE:69:8B:ED:7B:D9:8A:3D:42:5E:CF`
- **MD5:** (disponible en el keystore)
