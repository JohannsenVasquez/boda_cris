# Boda de Cris & Angie 💍

**Lunes 22 de febrero de 2027 · 3:00 pm · Villa Belén Bungalows, Rioja (San Martín)**

Web: https://johannsenvasquez.github.io/boda_cris/ · Panel de los novios: https://johannsenvasquez.github.io/boda_cris/#admin

Página estática de una sola página (HTML + CSS + JavaScript sin frameworks) publicada gratis en **GitHub Pages**, con **Firebase** (gratis) para guardar confirmaciones y mesas.

```
.
├── index.html               ← estructura y textos de todas las secciones
├── .nojekyll                ← evita que GitHub Pages procese el sitio con Jekyll
├── fotos/                   ← TODAS las fotos de la web (ver fotos/LEEME.md)
├── firebase/
│   ├── COMO-CONFIGURAR.md   ← pasos para crear la base de datos (10 min)
│   └── firestore.rules      ← reglas de seguridad (quién puede ver qué)
└── assets/
    ├── css/style.css        ← estilos (colores y fuentes en las variables de :root)
    ├── js/main.js           ← CONFIG con los datos de la boda + interactividad
    ├── js/datos.js          ← confirmaciones, mesas y panel privado (Firebase)
    └── js/qrcode.js         ← generador de QR (Kazuhiko Arase, licencia MIT)
```

## 1. Personalización

### Datos principales (`assets/js/main.js`)
Edita el objeto `CONFIG` del principio. Desde ahí se rellenan solos en toda la página:

| Campo | Para qué sirve |
|---|---|
| `novio`, `novia`, `novioCompleto`, `noviaCompleto` | Nombres en la portada, historia y pie |
| `fecha` | Fecha y hora **con zona horaria** (`2027-02-22T15:00:00-05:00`). Mueve las cuentas regresivas y el calendario |
| `ciudad`, `lugarNombre`, `direccion`, `mapsLink`, `mapaEmbed` | Lugar y mapa |
| `email`, `fechaLimiteRsvp` | Contacto y plazo para confirmar |
| `albumUrl`, `albumDesde` | Álbum compartido (QR) y desde cuándo se muestra |
| `galeria` | Lista de fotos de la galería (archivos dentro de `fotos/`) |
| `firebase`, `admins` | Base de datos y correos con acceso al panel privado |

### Textos pendientes (`index.html`)
Queda por completar `[EMAIL]` (en `main.js`). El álbum de fotos está en `CONFIG.albumUrl` (por ahora, una carpeta de Google Drive). La sección «Comparte tus fotos» se muestra u oculta desde el Panel de Novios → *Fotos*. Si cambias CSS o JS, sube también el número `?v=` de los enlaces al final de `index.html` para que los celulares no usen la versión vieja guardada.

### Fotos (`fotos/`)
Sube cada foto a `fotos/` con el **mismo nombre** que el marcador y aparece en la web en 1-2 minutos. Tamaños recomendados y cómo reducir el peso: [fotos/LEEME.md](fotos/LEEME.md).

## 2. Confirmaciones, mesas y panel de los novios

Configúralo con [firebase/COMO-CONFIGURAR.md](firebase/COMO-CONFIGURAR.md). En resumen:

- **Invitaciones con enlace:** en el Panel de Novios → *Invitaciones* se crea un enlace por invitado o familia (`…/boda_cris/?inv=código#rsvp`) y se envía por WhatsApp. Con un enlace **familiar**, quien confirma escribe los nombres de su familia (hasta el número de personas indicado). Con uno **individual**, o sin enlace, confirma solo esa persona. El invitado no puede elegir el tipo: lo decide el enlace y lo comprueban las reglas de Firestore.
- **Confirmar asistencia (#rsvp):** el invitado llena el formulario y entra con su cuenta de Google. La respuesta se guarda a su nombre y correo y puede cambiarla cuando quiera.
- **Lista de confirmados (#confirmados):** pública, con icono de persona o de familia y el número de integrantes de cada familia. El total de personas solo se ve en el panel. Quien no se encuentra tiene un botón para confirmar.
- **Mensajes para los novios (#dedicatorias):** el mensaje del formulario se publica **sin nombre**, con el icono que elija el invitado (corazón, hombre, mujer, pareja, familia, niño/a). Puede desmarcar «Mostrar mi mensaje» para que sea privado.
- **Encuentra tu mesa (#mesas):** cuando los novios publican las mesas, cualquier invitado busca su nombre y ve su mesa.
- **Panel de Novios (#admin):** solo para los correos de `CONFIG.admins` y `firestore.rules` (el enlace del menú solo aparece al entrar con uno de ellos). Total real de personas, individuales y familias, descarga a Excel, alta manual (WhatsApp) con número de personas, enlaces de invitación, mensajes completos con nombre (publicar u ocultar), armado de mesas (número, nombre, sillas, quién se sienta), canciones sugeridas y lista de pendientes.

Mientras `CONFIG.firebase.apiKey` esté vacío, la web funciona igual y el formulario usa el modo de respaldo `CONFIG.rsvp.modo` (`"mailto"` o `"googleForm"`).

## 3. Álbum de fotos con código QR

GitHub Pages solo sirve archivos: **no puede recibir fotos**. El QR apunta a un álbum externo. Usaremos **Dropbox «Solicitar archivos»**: los invitados suben fotos y videos **sin necesitar cuenta** y solo los novios las ven.

1. [dropbox.com](https://www.dropbox.com) → crea la carpeta "Boda Cris & Angie".
2. *Solicitar archivos* → *Nueva solicitud* → elige esa carpeta y copia el enlace.
3. Pega el enlace en `CONFIG.albumUrl` (en `assets/js/main.js`). El QR y el enlace «Si no puedes escanear el QR, haz clic aquí para subir tus fotos» se actualizan solos.

Mientras `albumUrl` diga `PEGA_AQUI_EL_ENLACE_DE_DROPBOX`, la web muestra «El enlace del álbum estará listo muy pronto». La web solo muestra el QR desde `CONFIG.albumDesde` (por defecto, el día de la boda; pon `""` para mostrarlo siempre).

El QR se genera **en el navegador** con `assets/js/qrcode.js`. Es estático: el enlace va dentro del dibujo y no caduca. **«Descargar QR»** da un PNG de 1200×1200 px para imprimir.

## 4. Despliegue en GitHub Pages

1. **Settings → Pages** → *Deploy from a branch* → rama **`main`**, carpeta **`/ (root)`** → *Save*.
2. Cada cambio que subas a `main` se publica solo en 1-3 minutos.

> Con una cuenta gratuita de GitHub, Pages solo funciona en repositorios **públicos**. Los datos de invitados **no** están en el repositorio: viven en Firebase, protegidos por las reglas.

## Créditos

- Generador QR: [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) de Kazuhiko Arase (MIT).
- Firebase JS SDK 13.4.0 (Google), cargado desde gstatic.com.
- Tipografías: Cormorant Garamond y Jost (Google Fonts).
