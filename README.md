# Mi Ritual

Una aplicación de cuidado personal y oficina en español: hábitos, ayuno, agua, recetas, pausas, mercado, pasos y progreso. React + Vite con proyectos Capacitor para Android e iOS.

## Funciones

- Portada con fotografía editorial, un logotipo de amanecer y una frase distinta en cada apertura.
- Recetas con ingredientes, tiempos, preparación paso a paso y registro de porciones.
- Foto del plato y foto de la tabla nutricional (incluidos ingredientes) desde cámara o galería. Con un servidor de IA configurado, Gemini realiza un análisis visual y devuelve una orientación; sin servidor, se mantienen las revisiones manuales de plato y etiqueta. Las alergias confirmadas se pueden declarar en el perfil.
- Android: servicio nativo de conteo de pasos con `TYPE_STEP_COUNTER` y notificación persistente; sigue funcionando con la pantalla bloqueada después de activarlo y dar permiso. Intenta reiniciarse tras el arranque. iOS: consulta de los pasos históricos de Core Motion al abrir y mientras se usa la app. Web: estimación por movimiento solo con la página abierta y permiso del navegador.
- Alertas locales en el teléfono, posponer 10 minutos y archivo `.ics` para calendarios. Las cuentas y las fotos de progreso permanecen en el dispositivo.

## Uso en web

```bash
npm install
npm run dev
```

```bash
npm run build
npm run preview
```

La aplicación funciona sin servidor para hábitos, recetas, estimaciones manuales, pasos en primer plano y seguimiento. El análisis visual **no finge ser IA cuando no hay un servidor configurado**. La foto se envía a Gemini solo al pulsar **Analizar foto con IA**.

## Conectar IA Visual

El endpoint está en `functions/api/analyze.js` (Cloudflare Pages Functions). Se necesita una clave de Gemini para que se puedan analizar imágenes; no está incluida en el repositorio ni debe ponerse en `VITE_` o en el código cliente.

- **Sin desplegar servidor (directo en la app):** toca **Activar Gemini IA** en el escáner y pega una clave gratuita de Google AI Studio (`aistudio.google.com/apikey`). Se guarda solo en tu dispositivo. Sin clave ni servidor, las etiquetas usan lectura OCR local (`tesseract.js`) y los platos usan revisión visual local.
- **Servidor Node.js incluido (`server/ai-server.mjs` + `render.yaml`):** listo para desplegar gratis en **Render**, Railway o Fly.io (ver `.env.example`) y que **todos tus usuarios tengan IA automática sin escribir ninguna clave**. Compatible con las nuevas claves `AQ.Ab...` de Google AI Studio y Vertex AI Express (usa `GEMINI_API_KEY` como variable secreta del servidor y opcionalmente `GEMINI_BASE_URL=https://aiplatform.googleapis.com`).
  - En local: `GEMINI_API_KEY="tu_clave_privada" node server/ai-server.mjs` (`GET /api/health` y `POST /api/analyze`).
- **O en Cloudflare Pages:**
1. Publica este repositorio con comando `npm run build`, directorio de salida `dist` y directorio de funciones `functions/` en la raíz. La función se expone en `https://TU-DOMINIO/api/analyze`.
2. Configura `GEMINI_API_KEY` como **secreto cifrado** del entorno (nunca en el código cliente). Usa `gemini-3.5-flash-lite` (con respaldo automático a `gemini-2.5-flash-lite`) y soporta claves `AQ.Ab...` tanto en AI Studio como en Vertex AI Express. No almacena las fotos.
3. Para la app móvil o un dominio web personalizado, crea un archivo `.env.local` en la raíz antes de compilar con `VITE_AI_API_URL=https://TU-DOMINIO/api/analyze`. En dominios `*.pages.dev` se usa `/api/analyze` automáticamente. Esa URL es pública, pero **la clave secreta no**. En Pages configura además `ALLOWED_ORIGINS=https://localhost,capacitor://localhost` para que Android e iOS puedan llamar al endpoint. Añade cualquier otro origen permitido de manera explícita.
4. Activa límites de peticiones en Cloudflare/WAF y controla los costos antes de hacer público el servicio. El control de origen no equivale a autenticación ni protege el presupuesto ante clientes que no son navegadores.

El modelo puede equivocarse al interpretar ingredientes, porciones y cifras borrosas. En caso de alergia, enfermedad o dudas, verifica el envase original y consulta a un profesional. Las indicaciones no son una autorización médica universal para consumir un producto.

## Android

Se necesita Android Studio, SDK de Android y JDK 21. El proyecto nativo está generado en `android/`. Después de cambiar el código web:

```bash
npm run build
npx cap sync android
npx cap open android
```

Para obtener un APK de depuración en un entorno Android configurado:

```bash
cd android
./gradlew assembleDebug
```

El archivo quedará en `android/app/build/outputs/apk/debug/app-debug.apk`. Para distribución se requiere firmar una compilación de lanzamiento. El servicio de pasos necesita el permiso de actividad física y muestra una notificación mientras cuenta; el conteo puede pausarse por políticas de ahorro de batería, fabricantes o si se detiene manualmente el servicio. Los pasos anteriores a su primera activación no se pueden reconstruir desde el sensor de Android. Para publicar en Google Play, declara el uso del servicio en primer plano de tipo `health` y cumple la revisión de políticas correspondiente.

## iOS

El proyecto iOS está generado en `ios/`, con descripciones de cámara, fototeca y movimiento en `ios/App/App/Info.plist`, y el manifiesto de privacidad en `ios/App/App/PrivacyInfo.xcprivacy`. Para compilar o distribuir, usa macOS con Xcode 16 o posterior y CocoaPods:

```bash
npm run build
npx cap sync ios
npx cap open ios
```

Core Motion registra pasos en el dispositivo incluso si la app está cerrada, pero Mi Ritual los consulta al abrirla o volver a ella. iOS no permite mantener un acelerómetro web encendido indefinidamente en segundo plano. El historial del dispositivo y los permisos del sistema determinan cuántos pasos se pueden consultar.

## Privacidad Y Límites

- Los perfiles usan las claves locales `mr_st_v1` y `mr_users_v1`, compatibles con el prototipo anterior. El PIN se deriva con PBKDF2 cuando el entorno ofrece Web Crypto, pero el almacenamiento local no está cifrado y no hay sincronización entre dispositivos.
- Las fotos del plato y de etiquetas solo existen en memoria hasta que cambias de foto o cierras la app; las fotos de progreso se guardan localmente. Al elegir el análisis visual, la foto seleccionada se transmite al servicio configurado y a Gemini.
- Los números nutricionales y las etapas del ayuno son aproximaciones generales. No sustituyen una consulta profesional.
- No se puede prometer conteo ininterrumpido en todos los modelos de móvil o con el navegador cerrado. En web siempre puedes introducir pasos manualmente.

## Verificaciones

```bash
npx tsc --noEmit
node --test tests/ai-function.test.mjs
npm run build
```

Los proyectos nativos deben verificarse en dispositivos reales antes de publicar: este entorno Linux no dispone de Android SDK/JDK ni de Xcode/CocoaPods para compilar un `.apk` o una app iOS aquí.