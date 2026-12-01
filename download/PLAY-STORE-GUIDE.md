# Guía para publicar MarketPoás en Google Play Store

Esta guía te lleva paso a paso desde tener el AAB firmado hasta tener la app publicada en Google Play.

---

## ✅ Lo que ya está listo

Estos archivos están en `/home/z/my-project/download/`:

| Archivo | Para qué sirve |
|---|---|
| `MarketPoas-1.0.0-release.aab` | **App Bundle firmado** — este es el archivo que subes a Google Play |
| `MarketPoas-1.0.0-release.apk` | APK universal firmado (para distribuir fuera de Play, sideload) |
| `PLAY-STORE-LISTING.md` | Textos y metadatos para llenar el formulario de Play Console |
| `playstore-icon.png` | Icono 512×512 para Play Store |

La política de privacidad ya está publicada en:
`https://marketpoas.vercel.app/privacidad.html`

El keystore de release está en:
`/home/z/my-project/android-app/keystore/marketpoas-release.keystore`

**IMPORTANTE:** Haz una copia de seguridad del keystore y de las contraseñas. Si lo pierdes, no podrás actualizar la app en Play Store.

---

## 1. Crear cuenta de Google Play Console

1. Ve a https://play.google.com/console
2. Inicia sesión con una cuenta Google (recomendado: una cuenta dedicada para el proyecto, por ejemplo `marketpoas.cr@gmail.com`).
3. Paga la cuota única de **$25 USD** (tarjeta/débito).
4. Completa el perfil de desarrollador:
   - **Nombre del desarrollador:** Tech Center CR (o el que prefieras)
   - **Email de contacto:** admin@marketpoas.cr (o el que uses)
   - **Sitio web:** https://marketpoas.vercel.app/
   - **Teléfono:** tu número de Costa Rica

5. Verifica tu identidad (DNI/pasaporte + selfie). **Tarda 1-3 días hábiles.**

---

## 2. Crear la app en Play Console

1. En el panel de Play Console, botón **"Crear app"**.
2. Llena:
   - **Nombre de la app:** `MarketPoás`
   - **Idioma predeterminado:** Español (Costa Rica)
   - **App o juego:** App
   - **Gratuita o de pago:** Gratuita
3. Acepta las declaraciones y crea.

---

## 3. Configurar el contenido de la app (Store Listing)

Ve a **"Presencia en Play Store" → "Página principal de la app"** y llena estos campos (los textos están en `PLAY-STORE-LISTING.md`):

### Detalles principales
- **Nombre de la app:** MarketPoás
- **Descripción corta:** `Compra y vende en Poás, Costa Rica. Anuncios, mapa, chat y más.`
- **Descripción completa:** (copia el texto completo de `PLAY-STORE-LISTING.md`)

### Gráficos
- **Icono de la app (512×512):** sube `playstore-icon.png`
- **Imagen destacada (1024×500):** opcional pero recomendado (puedes crear una con el logo y el volcán)
- **Capturas de pantalla:** necesitas mínimo 2. Tómalas desde la app en tu celular (usa el APK o ábrela en el navegador en modo móvil).
  - Captura 1: home con anuncios y hero
  - Captura 2: mapa con marcadores
  - Captura 3: detalle de un anuncio
  - Captura 4: chat
  - Captura 5: panel admin (opcional, cuidado de no exponer datos)
  - Recomendado: 5-8 capturas en teléfono (1080×1920 px)

### Categorización
- **Categoría:** Compras
- **Etiquetas:** marketplace, clasificados, Costa Rica, Poás (máx. 5)
- **Email de contacto:** admin@marketpoas.cr
- **Política de privacidad:** `https://marketpoas.vercel.app/privacidad.html`

---

## 4. App content (cuestionarios obligatorios)

En **"Política de la app" → "Contenido de la app"**, completa todos los cuestionarios:

### a) Política de privacidad
Pega la URL: `https://marketpoas.vercel.app/privacidad.html`

### b) Anuncios
- ¿Tu app contiene anuncios?: **No**

### c) Acceso a aplicaciones restringidas
- No (MarketPoás no es un acceso a apps internas)

### d) Permisos
La app usa `INTERNET`, `CAMERA`, `LOCATION`, `READ_MEDIA_IMAGES`. Responde según los permisos.

### e) Data Safety (Seguridad de los datos)
**Este es el más importante.** Completa:

- **¿Recoge o comparte alguno de los siguientes tipos de datos de los usuarios?**
  - **Sí** para:
    - Información personal (nombre, email, teléfono)
    - Fotos y videos (anuncios, KYC)
    - Mensajes (chat)
    - Identificadores (IP para prevención de abuso)
    - Ubicación (solo si el usuario activa "Cerca de mí")
- **¿Los datos son cifrados en tránsito?** Sí
- **¿Se puede pedir eliminación de datos?** Sí (escribir a admin@marketpoas.cr)

### f) Selección de público objetivo
- **Público objetivo:** 18+ (no dirigido a niños)
- **Apariencia infantil:** No

### g) Apps de noticias / de gobierno / de finanzas
- Marca "No" en todas (no aplica)

### h) Contenido
- Contiene violencia: No
- Contiene sexual: No
- Apuestas: No
- Etc. — Todo en No.

---

## 5. Configurar App Signing (¡importante!)

Google Play recomienda **Play App Signing**, que re-signa tu AAB con la clave de Google. El proceso:

1. Ve a **"App Signing"** en el menú lateral.
2. Te pedirá el certificado de tu keystore. Cuando subes el primer AAB, Google te ofrece optar por Play App Signing.
3. **Recomendación:** acepta Play App Signing (Google guarda una copia de tu clave de release y firma los APK por ti).

Los hashes del certificado de tu keystore local están en `PLAY-STORE-LISTING.md`:
- SHA-256: `8d34a687c7cc53c2dbf1c32be8e3e555c01a940a255c98861847194770932537`

---

## 6. Crear una release de producción

1. Ve a **"Producción" → "Versiones"** en el menú lateral.
2. Botón **"Crear versión"**.
3. Sube el archivo `MarketPoas-1.0.0-release.aab`.
4. **Nombre de la versión:** `1.0.0`
5. **Notas de la versión** (release notes, las del listing):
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
6. Completa cualquier aviso de Play Console que aparezca (puede pedirte que revises todos los cuestionarios).
7. **Revisa la versión** → **Inicia el lanzamiento**.

---

## 7. Revisión de Google

- Google revisa la app en **1-3 días hábiles** (puede ser hasta 7 días la primera vez).
- Recibirás un email cuando se apruebe o si hay cambios solicitados.
- La app aparecerá en Play Store en: `https://play.google.com/store/apps/details?id=com.marketpoas.app`

---

## 8. Mantenimiento: nuevas versiones

Para futuras versiones:

1. Cambia `versionCode` (100 → 101, 102, ...) y `versionName` (`1.0.0` → `1.0.1`, `1.1.0`, ...) en `android-app/app/build.gradle`.
2. Recompila el AAB:
   ```bash
   cd android-app
   export ANDROID_HOME=/home/z/android-sdk
   export JAVA_HOME=/home/z/jdk17
   export PATH=$JAVA_HOME/bin:$PATH
   ./gradlew :app:bundleRelease --no-daemon -x lint
   ```
3. Sube el nuevo AAB a Play Console → "Producción" → "Crear versión".

**Mantén el mismo keystore** para todas las versiones. Si lo pierdes, no podrás actualizar la app.

---

## 📋 Checklist final

- [ ] Cuenta Play Console creada ($25)
- [ ] Identidad verificada (1-3 días)
- [ ] App creada en Play Console
- [ ] Store listing completo (textos + icono + capturas)
- [ ] Política de privacidad URL agregada
- [ ] Data Safety form completo
- [ ] AAB firmado subido
- [ ] Release notes escritas
- [ ] Versión lanzada
- [ ] Backup del keystore guardado en lugar seguro
- [ ] Backup de `keystore.properties` en lugar seguro

---

## ⚠️ Cuidado

- **NO subas el keystore a GitHub** — ya está en `.gitignore`, no lo pierdas.
- **NO cambies el keystore entre versiones** — Google no aceptará el AAB si la firma no coincide.
- **NO olvides las capturas de pantalla** — mínimo 2, recomendado 5-8.
- **Completa todos los cuestionarios de contenido** antes de lanzar — Google no te dejará publicar si falta alguno.

¡Mucha suerte con el lanzamiento! 🌋
