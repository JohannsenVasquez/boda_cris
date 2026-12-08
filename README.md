# Boda de Cris & Angui 💍

**Lunes 22 de febrero de 2027 · 3:00 pm · Villa Belén Bungalows, Rioja (San Martín)**

Web: https://johannsenvasquez.github.io/boda_cris/

Página estática de una sola página (HTML + CSS + JavaScript vanilla), pensada para publicarse gratis en **GitHub Pages**.

```
.
├── index.html            ← estructura y textos de todas las secciones
├── .nojekyll             ← evita que GitHub Pages procese el sitio con Jekyll
└── assets/
    ├── css/style.css     ← estilos (colores y fuentes en las variables de :root)
    ├── js/main.js        ← CONFIG con los datos de la boda + toda la interactividad
    ├── js/qrcode.js      ← generador de QR (Kazuhiko Arase, licencia MIT, sin dependencias)
    └── images/           ← fotos en WebP
```

## 1. Personalización

### Datos principales (`assets/js/main.js`)
Abre `main.js` y edita el objeto `CONFIG` del principio. Desde ahí se rellenan solos en toda la página:

| Campo | Para qué sirve |
|---|---|
| `novio`, `novia` | Nombres en la portada, el pie, el título y las iniciales del menú |
| `fecha` | Fecha y hora de la ceremonia **con zona horaria**, p. ej. `2027-10-16T17:00:00-05:00` (Lima). Mueve las cuentas regresivas y el evento de calendario |
| `ciudad`, `lugarNombre`, `direccion` | Datos del lugar |
| `mapsLink`, `mapaEmbed` | Enlace a Google Maps y URL del mapa incrustado |
| `email`, `fechaLimiteRsvp` | Contacto y plazo para confirmar |
| `albumUrl` | Enlace del álbum compartido (genera el QR) |
| `regalosUrl` | Enlace a la lista de regalos |
| `rsvp`, `canciones` | Cómo se reciben las respuestas (ver más abajo) |
| `checklistClave`, `tareasIniciales` | Checklist privada de los novios |

### Textos pendientes (`index.html`)
Ya están puestos los novios, los padres, la fecha, el lugar y el programa. Quedan por completar los textos entre corchetes: `[AÑOS]`, `[LUGAR_DONDE_SE_CONOCIERON]`, `[FECHA_LÍMITE]` y `[EMAIL]` (en `main.js`), `[NOMBRE_TIENDA]`, `[BANCO]`, `[NÚMERO DE CUENTA / CCI]` y las respuestas marcadas `[CONFIRMAR]` en Preguntas frecuentes. Cada sección está marcada con un comentario `<!-- ===== N. NOMBRE ===== -->`.

### Fotos (`assets/images/`)
Todas las imágenes actuales son marcadores: cada una lleva escrito «Reemplazar: archivo · tamaño». Sustituye los archivos manteniendo **exactamente el mismo nombre** y no hace falta tocar el código:

- `hero.webp` (portada, horizontal ~1600×1000)
- `novios.webp` (vertical ~900×1100)
- `padre-1.webp` … `padre-4.webp` (cuadradas ~500×500)
- `galeria-1.webp` … `galeria-9.webp` (6–12 fotos; añade o quita `<button class="g">` en el HTML)
- `og-image.jpg` (1200×630, la imagen que aparece al compartir el enlace por WhatsApp)

**Optimízalas a WebP antes de subirlas** (calidad 70–80, máx. ~250 KB cada una). Opciones gratuitas: [Squoosh](https://squoosh.app) en el navegador, o por terminal `cwebp -q 75 foto.jpg -o foto.webp`.

### Colores y tipografías (`assets/css/style.css`)
Todo está en las variables de `:root` (`--sage`, `--gold`, `--deep`, `--serif`, `--sans`…).

## 2. Álbum colaborativo con código QR

GitHub Pages solo sirve archivos: **no puede recibir fotos**. Por eso el QR apunta a un álbum externo.

**Opción A · Google Fotos (recomendada)**
1. Entra en [photos.google.com](https://photos.google.com) → *Nuevo álbum* → ponle nombre.
2. *Compartir* → activa **Colaborar** y **Compartir enlace**.
3. Copia el enlace (`https://photos.app.goo.gl/...`) en `CONFIG.albumUrl`.

**Opción B · Dropbox «Solicitar archivos»** (los invitados suben sin cuenta)
1. [dropbox.com](https://www.dropbox.com) → *Solicitar archivos* → *Nueva solicitud*, sin fecha límite.
2. Copia el enlace (`https://www.dropbox.com/request/...`) en `CONFIG.albumUrl`.

El QR se genera **en el navegador** con `assets/js/qrcode.js`, sin servicios de terceros. Es un QR **estático**: el enlace va dentro del dibujo y no caduca nunca. Con el botón **«Descargar QR»** obtienes un PNG de 1200×1200 px para imprimir en las mesas. Debajo hay un enlace de texto para quien no pueda escanear.

## 3. Confirmaciones (RSVP) y canciones

En `CONFIG.rsvp.modo` elige:

- **`"mailto"`** (por defecto): al enviar, el invitado ve un botón que abre su correo con la respuesta escrita, y otro para copiarla.
- **`"googleForm"`** (recomendado, las respuestas llegan a una hoja de cálculo):
  1. Crea un Google Form con las preguntas: nombre, asistencia, acompañantes, alergias, bus, mensaje.
  2. Menú ⋮ → *Obtener enlace prellenado* → rellena valores de prueba → *Obtener enlace*.
  3. En ese enlace verás `entry.123456789=...` por cada pregunta. Copia cada id en `CONFIG.rsvp.campos`.
  4. Pon en `googleFormAction` la URL del formulario cambiando `/viewform` por `/formResponse`.
- **`"nativo"`**: para Formspree, Getform, etc. Pon su URL en el atributo `action` del `<form id="rsvp-form">` y añade `method="POST"`.

Las canciones (`CONFIG.canciones`) funcionan igual.

## 4. Checklist privada

Abre `https://tu-sitio/#novios` (o el enlace discreto «Novios» del pie) e introduce `CONFIG.checklistClave`. Es una protección **simbólica**: la clave se ve en el código fuente. Las tareas se guardan en el navegador de quien las marca. Si no la necesitas, borra la sección `<section id="novios">`.

## 5. Despliegue en GitHub Pages

1. Crea un repositorio en GitHub:
   - `tu-usuario.github.io` → la web quedará en `https://tu-usuario.github.io/`
   - cualquier otro nombre (p. ej. `boda_cris`) → `https://tu-usuario.github.io/boda_cris/`
2. Sube `index.html`, `.nojekyll` y la carpeta `assets/` a la rama **`main`** (botón *Add file → Upload files* o con `git push`).
3. Ve a **Settings → Pages**. En *Build and deployment* elige *Deploy from a branch*, rama **`main`** y carpeta **`/ (root)`**. Guarda.
4. Espera 1–3 minutos y abre la URL que aparece arriba en esa misma página.

> Con una cuenta gratuita de GitHub, Pages solo funciona en repositorios **públicos**. Si el repositorio es privado, cámbialo en *Settings → General → Danger Zone → Change visibility*.

No hace falta GitHub Actions: es HTML estático. Solo lo necesitarías si en el futuro añades un paso de compilación (por ejemplo, optimizar imágenes automáticamente).

Tras publicar, actualiza `og:image` en `index.html` con la URL absoluta (`https://tu-usuario.github.io/boda_cris/assets/images/og-image.jpg`) para que la vista previa de WhatsApp muestre la foto.

## Créditos

- Generador QR: [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) de Kazuhiko Arase (MIT).
- Tipografías: Cormorant Garamond y Jost (Google Fonts).
