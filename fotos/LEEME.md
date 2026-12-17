# Carpeta de fotos

Todas las imágenes de la web salen de esta carpeta. Para cambiar una foto:

1. En GitHub, entra en esta carpeta `fotos/` → **Add file → Upload files**.
2. Arrastra tu foto **con el mismo nombre exacto** que la que quieres reemplazar (por ejemplo `portada.jpg`).
3. **Commit changes**. En 1 o 2 minutos la verás en la web (recarga la página; si no cambia, recarga con Ctrl+Shift+R o en una pestaña de incógnito).

Las fotos actuales son marcadores: cada una lleva escrito su nombre de archivo y su tamaño recomendado.

## Tamaños recomendados para que se vean nítidas

| Archivo | Dónde sale | Tamaño (px) | Forma | Consejo |
|---|---|---|---|---|
| `portada.jpg` | Fondo de la portada | **1920 × 1280** (mínimo 1600 de ancho) | Horizontal 3:2 | Deja las caras en el centro: en el celular se recortan los lados |
| `novios.jpg` | Nuestra historia | **1200 × 1500** | Vertical 4:5 | La parte de arriba se redondea en arco |
| `padre-novio.jpg`, `madre-novio.jpg`, `padre-novia.jpg`, `madre-novia.jpg` | Fotos de los padres | **600 × 600** | Cuadrada | Se muestran en círculo: cara centrada, sin mucho fondo |
| `padrino.jpg`, `madrina.jpg` | Fotos de los padrinos (ahora tienen la inicial) | **600 × 600** | Cuadrada | Igual que las de los padres |
| Fotos del carrusel (`galeria-0X.jpg`, `07.jpeg` … `18.jpeg`, etc.) | Galería en carrusel | **1600 px por el lado más largo** | Cualquiera | El orden y los textos están en `CONFIG.galeria` (main.js). Pon `completa: true` en las verticales para que no se recorten |
| `compartir.jpg` | Vista previa al enviar el enlace por WhatsApp | **1200 × 630** | Horizontal | Pon los nombres y la fecha |

**Peso:** procura que cada foto pese **menos de 400 KB** (la portada hasta 600 KB) para que la web cargue rápido con datos móviles.
Las fotos del celular suelen pesar 3-5 MB: redúcelas gratis en [squoosh.app](https://squoosh.app) (elige *MozJPEG*, calidad 75 y el ancho de la tabla) o en [tinyjpg.com](https://tinyjpg.com).

## Añadir o quitar fotos de la galería

La lista está en `assets/js/main.js`, en `CONFIG.galeria`. Para añadir una foto, súbela aquí (por ejemplo `galeria-10.jpg`) y agrega una línea:

```js
{ archivo: "galeria-10.jpg", texto: "Descripción corta" },
```

Añade `alta: true` si la foto es vertical y quieres que ocupe dos filas. Para quitar una foto, borra su línea.
