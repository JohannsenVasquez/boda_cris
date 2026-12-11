# Configurar Firebase (confirmaciones, mesas y panel de los novios)

Firebase es un servicio gratuito de Google. Aquí se guardan:

- las **confirmaciones de asistencia** (cada invitado entra con su cuenta de Google, así sabemos que el correo es suyo),
- las **mesas** (los novios las arman y las publican),
- las **canciones sugeridas** y la **lista de pendientes** de los novios.

El plan gratuito (Spark) alcanza de sobra para una boda: 50 000 lecturas y 20 000 escrituras al día, sin tarjeta.

> ¿Por qué entrar con Google y no con un enlace al correo? En el plan gratuito Firebase solo permite enviar
> **5 correos de inicio de sesión al día** ([límites oficiales](https://firebase.google.com/docs/auth/limits)).
> Entrar con Google no tiene ese límite y también comprueba que el correo es del invitado.
> Quien no tenga cuenta de Google puede confirmarles por WhatsApp y ustedes lo añaden a mano en el panel.

## Pasos (unos 10 minutos)

### 1. Crear el proyecto
1. Entra en [console.firebase.google.com](https://console.firebase.google.com) con tu cuenta de Google.
2. **Crear un proyecto** → nombre `boda-cris` → puedes desactivar Google Analytics → **Crear**.

### 2. Registrar la web y copiar la configuración
1. En la página del proyecto, pulsa el icono **`</>`** (Web).
2. Apodo: `web boda`. **No** marques Firebase Hosting. → **Registrar app**.
3. Verás un bloque `const firebaseConfig = { apiKey: "...", authDomain: "...", ... }`.
   Copia los valores de `apiKey`, `authDomain`, `projectId` y `appId` en `assets/js/main.js`:

   ```js
   firebase: {
     apiKey: "AIza...",
     authDomain: "boda-cris.firebaseapp.com",
     projectId: "boda-cris",
     appId: "1:1234567890:web:abc123",
   },
   ```
   La `apiKey` de Firebase **no es secreta**: está pensada para ir en la página. La seguridad la dan las reglas del paso 5.

### 3. Activar el inicio de sesión con Google
1. Menú **Compilación → Authentication → Comenzar**.
2. Pestaña **Método de acceso** → **Google** → **Habilitar** → elige tu correo de asistencia → **Guardar**.
3. Pestaña **Configuración → Dominios autorizados → Agregar dominio** → `johannsenvasquez.github.io` → **Agregar**.

### 4. Crear la base de datos
1. Menú **Compilación → Firestore Database → Crear base de datos**.
2. Ubicación: `southamerica-east1 (São Paulo)` (la más cercana a Perú). No se puede cambiar después.
3. Elige **modo de producción** → **Crear**.

### 5. Poner las reglas de seguridad
1. En Firestore, pestaña **Reglas**.
2. Borra lo que haya y pega todo el contenido del archivo `firebase/firestore.rules` de este repositorio: [ver el archivo](https://github.com/JohannsenVasquez/boda_cris/blob/main/firebase/firestore.rules) · [versión para copiar (texto plano)](https://raw.githubusercontent.com/JohannsenVasquez/boda_cris/main/firebase/firestore.rules).
3. Cambia los 3 correos de `esAdmin()` por los de Cris, Angie y Johannsen, **en minúsculas**.
4. **Publicar**.
5. Pon esos mismos 3 correos en `CONFIG.admins` (`assets/js/main.js`).

### 6. Probar
1. Sube los cambios a GitHub y espera 1-2 minutos.
2. Abre `https://johannsenvasquez.github.io/boda_cris/#rsvp` y confirma con tu cuenta de Google.
3. Abre `https://johannsenvasquez.github.io/boda_cris/#admin` (o el enlace "Novios" del pie) y entra:
   deberías ver tu confirmación en la pestaña **Confirmados**.

## Cómo se usa el panel (#admin)

- **Confirmados**: el total real de personas, cuántos individuales y cuántas familias (con sus personas),
  la tabla completa, **Descargar Excel (CSV)**, **Agregar invitado manualmente** (para quien confirmó por
  WhatsApp o teléfono: tipo, asistencia y número de personas) y **Actualizar lista pública** (vuelve a publicar
  a todos los que asisten; úsalo una vez después de cambiar las reglas, para incluir respuestas antiguas).
- **Invitaciones**: crea un enlace individual o familiar (con el número de personas), cópialo o envíalo por
  WhatsApp. Ves quién ya respondió.
- **Mensajes**: todos los mensajes con el nombre de quien los escribió; puedes publicarlos sin nombre u ocultarlos.
- **Mesas**: **Nueva mesa** → pon el número, un nombre opcional (p. ej. "Familia de la novia") y las sillas.
  Añade personas desde la lista de confirmados (cada acompañante aparece por separado) o escribe otro nombre.
  Cuando una mesa está llena no deja añadir más; aumenta las sillas si hace falta.
  Arriba ves quién queda **sin mesa**. Cuando esté lista, activa **Publicar las mesas para los invitados**:
  desde ese momento cualquier invitado puede buscar su nombre en la sección "Encuentra tu mesa".
  Puedes seguir cambiando mesas después de publicarlas; la web se actualiza al instante.
- **Canciones**: lo que sugieren los invitados.
- **Pendientes**: la lista de tareas de la boda, compartida entre los tres.

## Problemas frecuentes

| Mensaje | Solución |
|---|---|
| "Este dominio no está autorizado" | Paso 3.3: añade `johannsenvasquez.github.io` en Dominios autorizados |
| "Falta activar el acceso con Google" | Paso 3.2 |
| "La cuenta x no tiene acceso a este panel" | Ese correo no está en `CONFIG.admins` |
| "Firebase rechazó el acceso" | El correo está en `CONFIG.admins` pero no en `firestore.rules` (o tiene mayúsculas) |
| No se abre la ventana de Google | El invitado abrió la web desde WhatsApp, Facebook o Instagram: que la abra en Chrome o Safari |
