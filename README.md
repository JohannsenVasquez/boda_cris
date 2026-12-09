# Boda de Cris & Angui 💍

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
| `regalosUrl` | Enlace a la lista de regalos |

### Textos pendientes (`index.html`)
Quedan por completar los textos entre corchetes: `[AÑOS]`, `[LUGAR_DONDE_SE_CONOCIERON]`, `[FECHA_LÍMITE]` y `[EMAIL]` (en `main.js`), `[NOMBRE_TIENDA]`, `[BANCO]`, `[NÚMERO DE CUENTA / CCI]` y las respuestas marcadas `[CONFIRMAR]` en Preguntas frecuentes.

### Fotos (`fotos/`)
Sube cada foto a `fotos/` con el **mismo nombre** que el marcador y aparece en la web en 1-2 minutos. Tamaños recomendados y cómo reducir el peso: [fotos/LEEME.md](fotos/LEEME.md).

## 2. Confirmaciones, mesas y panel de los novios

Configúralo con [firebase/COMO-CONFIGURAR.md](firebase/COMO-CONFIGURAR.md). En resumen:

- **Confirmar asistencia (#rsvp):** el invitado llena el formulario y entra con su cuenta de Google. La respuesta se guarda a su nombre y correo y puede cambiarla cuando quiera.
- **Encuentra tu mesa (#mesas):** cuando los novios publican las mesas, cualquier invitado busca su nombre y ve su mesa.
- **Panel privado (#admin):** solo para los correos de `CONFIG.admins` y `firestore.rules`. Lista de confirmados con cifras y descarga a Excel, alta manual, armado de mesas (número, nombre, sillas, quién se sienta), canciones sugeridas y lista de pendientes.

Mientras `CONFIG.firebase.apiKey` esté vacío, la web funciona igual y el formulario usa el modo de respaldo `CONFIG.rsvp.modo` (`"mailto"` o `"googleForm"`).

## 3. Álbum de fotos con código QR

GitHub Pages solo sirve archivos: **no puede recibir fotos**. El QR apunta a un álbum externo. Ninguna opción gratuita oculta las fotos automáticamente hasta una fecha, así que comparamos:

| | Google Fotos (álbum compartido) | Dropbox «Solicitar archivos» |
|---|---|---|
| ¿El invitado puede borrar o cambiar su foto? | **Sí**, puede quitar las fotos que él subió | **No**, una vez enviada no la ve ni la borra |
| ¿Quién ve las fotos? | Todos los que tengan el enlace | **Solo los novios** |
| ¿Necesita cuenta? | Sí, de Google | No |
| ¿Se pueden ocultar hasta una fecha? | No. Si dejas de compartir el álbum, se borran las fotos que subieron otros | No hace falta: ya son privadas |

**Recomendación: Google Fotos**, porque permite que cada invitado corrija lo que subió.

1. [photos.google.com](https://photos.google.com) → *Nuevo álbum* → "Boda Cris & Angui".
2. *Compartir* → activa **Colaborar** y **Compartir enlace**.
3. Copia el enlace (`https://photos.app.goo.gl/...`) en `CONFIG.albumUrl`.
4. Después de la boda, si quieres que no suban más fotos, desactiva **Colaborar** (las fotos ya subidas se quedan). **No** desactives "Compartir enlace": eso borra las fotos de los invitados.

Para que nadie entre antes de tiempo, la web solo muestra el QR y el enlace desde `CONFIG.albumDesde` (por defecto, el día de la boda). Ojo: si imprimes el QR para las mesas, quien lo tenga podrá entrar desde ese momento.

Si prefieres que **solo los novios** vean las fotos, usa Dropbox: [dropbox.com](https://www.dropbox.com) → *Solicitar archivos* → *Nueva solicitud* y pega el enlace en `CONFIG.albumUrl`.

El QR se genera **en el navegador** con `assets/js/qrcode.js`. Es estático: el enlace va dentro del dibujo y no caduca. **«Descargar QR»** da un PNG de 1200×1200 px para imprimir.

## 4. Despliegue en GitHub Pages

1. **Settings → Pages** → *Deploy from a branch* → rama **`main`**, carpeta **`/ (root)`** → *Save*.
2. Cada cambio que subas a `main` se publica solo en 1-3 minutos.

> Con una cuenta gratuita de GitHub, Pages solo funciona en repositorios **públicos**. Los datos de invitados **no** están en el repositorio: viven en Firebase, protegidos por las reglas.

## Créditos

- Generador QR: [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) de Kazuhiko Arase (MIT).
- Firebase JS SDK 13.4.0 (Google), cargado desde gstatic.com.
- Tipografías: Cormorant Garamond y Jost (Google Fonts).
