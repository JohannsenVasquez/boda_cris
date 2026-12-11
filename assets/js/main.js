/* ==============================================================
   JAVASCRIPT DE LA BODA (vanilla, sin dependencias salvo qrcode.js)
   --------------------------------------------------------------
   👉 Lo único que necesitas tocar normalmente es el objeto CONFIG.
   ============================================================== */

const CONFIG = {
  // --- Los novios ---
  novio: "Cris",
  novia: "Angui",
  novioCompleto: "Cristopher Ynga Julon",
  noviaCompleto: "Anguely Yanile Ramos Carranza",

  // --- Fecha y hora de la CEREMONIA, con zona horaria (-05:00 = Lima) ---
  fecha: "2027-02-22T15:00:00-05:00",
  zonaHoraria: "America/Lima",
  duracionHoras: 8,                  // para el evento de calendario

  // --- Lugar ---
  ciudad: "Rioja, San Martín",
  lugarNombre: "Villa Belén Bungalows",
  direccion: "Carretera Tambo - San Reátegui (a 10 min de Rioja), Centro Poblado El Porvenir, Rioja",
  // Enlace normal de Google Maps (botón "Compartir" → "Copiar enlace")
  mapsLink: "https://www.google.com/maps/search/?api=1&query=Villa+Bel%C3%A9n+Bungalows+Rioja+San+Mart%C3%ADn",
  // URL del iframe (Compartir → Insertar un mapa → copia solo el src). Vacío = usa el del HTML.
  mapaEmbed: "https://www.google.com/maps?q=Villa+Bel%C3%A9n+Bungalows,+Rioja,+San+Mart%C3%ADn&output=embed",

  // --- Contacto y plazos ---
  email: "[EMAIL]",                  // donde recibirás RSVP y canciones en modo mailto
  fechaLimiteRsvp: "[FECHA_LÍMITE]", // texto libre, p. ej. "15 de agosto"

  // --- Álbum compartido para el QR (ver README, sección "Álbum de fotos") ---
  albumUrl: "https://photos.app.goo.gl/TU-ALBUM-COMPARTIDO",
  // Desde cuándo se muestra el QR en la web. "" = siempre visible.
  albumDesde: "2027-02-22T00:00:00-05:00",

  // --- Galería: archivos dentro de la carpeta fotos/ (añade o quita líneas) ---
  // alta: true ocupa dos filas (úsalo con fotos verticales)
  galeria: [
    { archivo: "galeria-01.jpg", texto: "Cris y Angui entre flores", alta: true },
    { archivo: "galeria-02.jpg", texto: "Un abrazo en el jardín" },
    { archivo: "galeria-03.jpg", texto: "Junto a la laguna", alta: true },
    { archivo: "galeria-04.jpg", texto: "El anillo" },
    { archivo: "galeria-05.jpg", texto: "Nuestro baile" },
    { archivo: "galeria-06.jpg", texto: "La pedida de mano" },
  ],

  // --- Firebase: guarda confirmaciones, mesas y el panel privado ---
  // Pega aquí los datos de firebaseConfig de tu proyecto (guía: firebase/COMO-CONFIGURAR.md).
  // Mientras apiKey esté vacío, la web funciona igual pero el RSVP usa el modo de respaldo (rsvp.modo).
  // OJO: debe quedar como "firebase: { ... }," (no pegues "const firebaseConfig = ...;" aquí dentro)
  firebase: {
    apiKey: "AIzaSyC2FPXNS4ylSj6IRFTYLK8a3R-YlfXqKPU",
    authDomain: "boda-cris-1d590.firebaseapp.com",
    projectId: "boda-cris-1d590",
    storageBucket: "boda-cris-1d590.firebasestorage.app",
    messagingSenderId: "706163944922",
    appId: "1:706163944922:web:dc536d49bc92e4dc78e4e3",
  },
  // Correos que pueden entrar al panel privado (#admin). DEBEN coincidir con firebase/firestore.rules
  admins: [
    "cristoferyngajulon53@gmail.com",
    "CORREO_DE_ANGUI@gmail.com",
    "johann.vc98@gmail.com",
  ],

  // --- Mesa de regalos ---
  regalosUrl: "https://www.ejemplo.com/lista-de-bodas",

  // --- Confirmación de asistencia SIN Firebase (respaldo) ---
  // modo: "mailto" | "googleForm" | "nativo"
  rsvp: {
    modo: "mailto",
    googleFormAction: "https://docs.google.com/forms/d/e/TU_ID/formResponse",
    // Relación campo del formulario → id de la pregunta en Google Forms
    campos: {
      nombre: "entry.1111111111",
      asistencia: "entry.2222222222",
      acompanantes: "entry.3333333333",
      nombresAcompanantes: "entry.9999999999",
      mensaje: "entry.6666666666",
    },
  },

  // --- Canciones sugeridas (mismo funcionamiento que el RSVP) ---
  canciones: {
    modo: "mailto",
    googleFormAction: "",
    campos: { cancion: "entry.7777777777", nombre: "entry.8888888888" },
  },

};

/* Todo el código va dentro de un bloque para no ensuciar el ámbito global */
{
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const boda = new Date(CONFIG.fecha);

  /* ---------- Almacenamiento local seguro (puede no estar disponible) ---------- */
  const store = {
    get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sin almacenamiento */ } },
  };

  /* ---------- Aviso flotante ---------- */
  const toastEl = $(".toast");
  let toastTimer;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (toastEl.hidden = true), 2600);
  }

  /* ---------- Copiar al portapapeles (con alternativa antigua) ---------- */
  async function copy(text) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = Object.assign(document.createElement("textarea"), { value: text });
      document.body.append(ta); ta.select();
      try { document.execCommand("copy"); } catch { /* nada */ }
      ta.remove();
    }
    toast("Copiado");
  }

  const usaFirebase = Boolean(CONFIG.firebase && CONFIG.firebase.apiKey);
  // Herramientas compartidas con datos.js (módulo de Firebase)
  window.boda = { toast, copy, store, usaFirebase };

  /* ---------- 0. Rellenar los datos de CONFIG en el HTML ---------- */
  const fmt = (opts) => new Intl.DateTimeFormat("es-PE", { timeZone: CONFIG.zonaHoraria, ...opts }).format(boda);
  const fechaLarga = fmt({ weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const inicial = (n) => (n.replace(/[^\p{L}]/gu, "")[0] || "N").toUpperCase();
  const datos = {
    ...CONFIG,
    fechaLarga: fechaLarga.charAt(0).toUpperCase() + fechaLarga.slice(1),
    horaCeremonia: fmt({ hour: "numeric", minute: "2-digit", hour12: true }),
    inicialNovio: inicial(CONFIG.novio),
    inicialNovia: inicial(CONFIG.novia),
  };
  $$("[data-cfg]").forEach((el) => {
    const v = datos[el.dataset.cfg];
    if (typeof v === "string") el.textContent = v;
  });
  document.title = `${CONFIG.novio} & ${CONFIG.novia} · Nuestra boda`;
  $$("[data-maps-link]").forEach((a) => (a.href = CONFIG.mapsLink));
  $$("[data-album-link]").forEach((a) => (a.href = CONFIG.albumUrl));
  $$("[data-gift-link]").forEach((a) => (a.href = CONFIG.regalosUrl));
  if (CONFIG.mapaEmbed) $("[data-map-iframe]").src = CONFIG.mapaEmbed;

  /* ---------- Navegación: menú móvil y fondo al hacer scroll ---------- */
  const nav = $(".nav"), menu = $("#menu"), toggle = $(".nav-toggle");
  toggle.addEventListener("click", () => {
    const open = menu.classList.toggle("open");
    toggle.setAttribute("aria-expanded", open);
  });
  menu.addEventListener("click", (e) => {
    if (e.target.closest("a")) { menu.classList.remove("open"); toggle.setAttribute("aria-expanded", false); }
  });
  const onScroll = () => nav.classList.toggle("scrolled", scrollY > 60 || menu.classList.contains("open"));
  addEventListener("scroll", onScroll, { passive: true });
  toggle.addEventListener("click", onScroll);
  onScroll();

  /* ---------- 1 y 3.2. Cuentas regresivas ---------- */
  const units = Object.fromEntries($$("[data-unit]").map((el) => [el.dataset.unit, el]));
  const daysEl = $("[data-days]"), daysMsg = $("[data-days-msg]");
  const pad = (n) => String(n).padStart(2, "0");
  function tick() {
    let ms = Math.max(0, boda - Date.now());
    const d = Math.floor(ms / 864e5); ms -= d * 864e5;
    const h = Math.floor(ms / 36e5); ms -= h * 36e5;
    const m = Math.floor(ms / 6e4); ms -= m * 6e4;
    const s = Math.floor(ms / 1e3);
    units.d.textContent = d; units.h.textContent = pad(h); units.m.textContent = pad(m); units.s.textContent = pad(s);
    daysEl.textContent = d;
    if (boda - Date.now() <= 0) {
      daysEl.textContent = "♥";
      daysMsg.textContent = Date.now() - boda < 864e5 ? "¡Hoy es el gran día!" : "¡Gracias por celebrarlo con nosotros!";
    } else {
      daysMsg.textContent = d === 1 ? "día para el gran día" : "días para el gran día";
    }
  }
  tick();
  setInterval(tick, 1000);

  /* ---------- 3.2. Añadir al calendario (ICS y Google Calendar) ---------- */
  const fin = new Date(boda.getTime() + CONFIG.duracionHoras * 36e5);
  const utc = (d) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, ""); // 20271016T220000Z
  const titulo = `Boda de ${CONFIG.novio} y ${CONFIG.novia}`;
  const lugar = `${CONFIG.lugarNombre}, ${CONFIG.direccion}`;
  const detalles = `¡Te esperamos! Más información: ${location.href.split("#")[0]}`;

  $("[data-gcal]").href = "https://calendar.google.com/calendar/render?" + new URLSearchParams({
    action: "TEMPLATE", text: titulo, dates: `${utc(boda)}/${utc(fin)}`, details: detalles, location: lugar,
  });

  $("[data-ics]").addEventListener("click", () => {
    const esc = (t) => t.replace(/([,;\\])/g, "\\$1");
    const ics = [
      "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Boda//ES", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
      "BEGIN:VEVENT",
      `UID:boda-${utc(boda)}@github.io`, `DTSTAMP:${utc(new Date())}`,
      `DTSTART:${utc(boda)}`, `DTEND:${utc(fin)}`,
      `SUMMARY:${esc(titulo)}`, `LOCATION:${esc(lugar)}`, `DESCRIPTION:${esc(detalles)}`,
      "BEGIN:VALARM", "TRIGGER:-P1D", "ACTION:DISPLAY", `DESCRIPTION:${esc(titulo)} es mañana`, "END:VALARM",
      "END:VEVENT", "END:VCALENDAR",
    ].join("\r\n");
    const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: "boda.ics" });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  /* ---------- 3. Galería (se crea desde CONFIG.galeria) con visor ---------- */
  const galeria = $("[data-gallery]");
  CONFIG.galeria.forEach((f) => {
    const b = Object.assign(document.createElement("button"), { className: "g" + (f.alta ? " g-tall" : ""), type: "button" });
    b.dataset.full = "fotos/" + f.archivo;
    b.append(Object.assign(document.createElement("img"), { src: "fotos/" + f.archivo, alt: f.texto, loading: "lazy" }));
    galeria.append(b);
  });
  const fotos = $$(".gallery .g");
  const lb = $(".lightbox"), lbImg = $(".lightbox img");
  let actual = 0, ultimoFoco = null;
  function abrir(i) {
    actual = (i + fotos.length) % fotos.length;
    const img = $("img", fotos[actual]);
    lbImg.src = fotos[actual].dataset.full; lbImg.alt = img.alt;
    if (lb.hidden) { ultimoFoco = document.activeElement; lb.hidden = false; $(".lb-close").focus(); }
  }
  function cerrar() { lb.hidden = true; ultimoFoco?.focus(); }
  fotos.forEach((b, i) => b.addEventListener("click", () => abrir(i)));
  $(".lb-close").addEventListener("click", cerrar);
  $(".lb-prev").addEventListener("click", () => abrir(actual - 1));
  $(".lb-next").addEventListener("click", () => abrir(actual + 1));
  lb.addEventListener("click", (e) => { if (e.target === lb) cerrar(); });
  addEventListener("keydown", (e) => {
    if (lb.hidden) return;
    if (e.key === "Escape") cerrar();
    if (e.key === "ArrowLeft") abrir(actual - 1);
    if (e.key === "ArrowRight") abrir(actual + 1);
  });

  /* ---------- Envío genérico: Google Forms (sin recargar) ---------- */
  // Google Forms no devuelve CORS, por eso "no-cors": no podemos leer la respuesta,
  // pero los datos llegan. Si falla la red, se lanza un error y avisamos.
  async function enviarGoogleForm(action, campos, valores) {
    const body = new FormData();
    for (const [k, id] of Object.entries(campos)) body.append(id, valores[k] ?? "");
    await fetch(action, { method: "POST", mode: "no-cors", body });
  }
  const mailto = (asunto, cuerpo) =>
    `mailto:${CONFIG.email}?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(cuerpo)}`;

  /* ---------- Tarjeta "¡Gracias, nombre!" (reemplaza al formulario) ----------
     Decisiones de animación:
     · Entrada: opacidad + escala de 0.85 a 1 con una curva tipo "spring"
       (cubic-bezier(.34,1.56,.64,1) se pasa un poco de 1 y vuelve: se siente viva sin rebotar de más).
     · Corazón: se dibuja con stroke-dashoffset (pathLength=1 permite animar de 1 a 0 sin medir el trazo)
       y después se rellena de dorado.
     · Partículas: 8 corazones como máximo, con tamaños, retrasos y recorridos distintos para que no
       se vean en fila; son decorativos (aria-hidden) y se omiten si el usuario pide menos movimiento.
     · Brillo dorado: un degradado que recorre el nombre (background-clip: text).
     La respuesta se guarda en localStorage para que al recargar se vea la tarjeta y no el formulario. */
  const rsvpForm = $("#rsvp-form"), tarjeta = $("#rsvp-done");
  const menosMovimiento = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function mostrarExito(c, { animar = true, porCorreo = false } = {}) {
    const vienes = c.asistencia === "Sí";
    const primerNombre = String(c.nombre || "").trim().split(/\s+/)[0] || "";
    $("[data-exito-nombre]", tarjeta).textContent = primerNombre ? `¡Gracias, ${primerNombre}!` : "¡Gracias!";
    let msg = vienes
      ? `¡Nos hace muy felices contar contigo! Te esperamos el ${datos.fechaLarga.toLowerCase()} a las ${datos.horaCeremonia} en ${CONFIG.lugarNombre}.`
      : "Te vamos a extrañar, pero agradecemos mucho tu respuesta.";
    if (porCorreo) msg += " Falta un paso: envíanos tu respuesta por correo con el botón de abajo.";
    $("[data-done-text]", tarjeta).textContent = msg;

    const filas = [["Asistencia", vienes ? "Sí, asistiré" : "No podré asistir"]];
    if (vienes) filas.push(["Acompañantes", String(c.acompanantes || 0)]);
    const nombres = String(c.nombresAcompanantes || "").split("\n").map((x) => x.trim()).filter(Boolean);
    if (vienes && nombres.length) filas.push(["Con", nombres.join(", ")]);
    if (c.email) filas.push(["Correo", c.email]);
    $("[data-exito-resumen]", tarjeta).replaceChildren(...filas.map(([k, v]) => {
      const li = document.createElement("li");
      li.append(Object.assign(document.createElement("span"), { textContent: k }), Object.assign(document.createElement("strong"), { textContent: v }));
      return li;
    }));

    // Si la tarjeta se acaba de animar (respuesta recién enviada), no la reiniciamos al recargar datos
    if (!animar && !tarjeta.hidden && tarjeta.classList.contains("anim")) return;
    // Partículas: se regeneran en cada confirmación nueva
    const capa = $(".exito-particulas", tarjeta);
    capa.replaceChildren();
    if (animar && !menosMovimiento) {
      for (let i = 0; i < 8; i++) {
        const s = document.createElement("span");
        s.style.cssText = `--x:${8 + i * 11 + Math.random() * 6}%;--s:${8 + Math.random() * 9}px;--t:${(Math.random() * 2.4).toFixed(2)}s;--d:${(4.5 + Math.random() * 3).toFixed(2)}s;--r:${Math.round(Math.random() * 60 - 30)}deg`;
        capa.append(s);
      }
    }
    rsvpForm.hidden = true;
    tarjeta.hidden = false;
    tarjeta.classList.remove("anim");
    if (animar) { void tarjeta.offsetWidth; tarjeta.classList.add("anim"); }
    store.set("boda-rsvp", { nombre: c.nombre, asistencia: c.asistencia, acompanantes: c.acompanantes || 0, nombresAcompanantes: c.nombresAcompanantes || "", email: c.email || "" });
    if (animar) tarjeta.scrollIntoView({ behavior: menosMovimiento ? "auto" : "smooth", block: "center" });
  }
  function volverAlFormulario() {
    tarjeta.hidden = true; rsvpForm.hidden = false; rsvpForm.nombre.focus();
  }
  window.boda.mostrarExito = mostrarExito;
  window.boda.olvidarRsvp = () => { try { localStorage.removeItem("boda-rsvp"); } catch { /* nada */ } };
  // Sin Firebase, el botón "Cambiar mi respuesta" lo maneja este archivo (con Firebase, datos.js)
  if (!usaFirebase) $("[data-edit-rsvp]", tarjeta).addEventListener("click", volverAlFormulario);
  // Al recargar: si ya confirmó en este navegador, mostramos su tarjeta (sin animar)
  const guardado = store.get("boda-rsvp", null);
  if (guardado && guardado.nombre) mostrarExito(guardado, { animar: false });

  /* ---------- 6. RSVP ---------- */
  const rsvp = $("#rsvp-form"), done = $("#rsvp-done"), err = $(".form-error", rsvp), ifYes = $(".if-yes", rsvp);
  const nombresAcomp = $("[data-companions-names]", rsvp);
  const ajustarFormulario = () => {
    ifYes.hidden = rsvp.asistencia.value === "No";
    nombresAcomp.hidden = rsvp.acompanantes.value === "0";
  };
  rsvp.addEventListener("change", ajustarFormulario);
  ajustarFormulario();
  window.boda.ajustarFormulario = ajustarFormulario;
  if (usaFirebase) $$("[data-mail-row]").forEach((el) => (el.hidden = true));
  rsvp.addEventListener("submit", async (e) => {
    if (usaFirebase) {                            // lo gestiona datos.js
      e.preventDefault();
      if (!window.bodaDatosListo) { err.textContent = "Conectando con la base de datos… inténtalo en unos segundos."; err.hidden = false; }
      return;
    }
    if (CONFIG.rsvp.modo === "nativo") return; // lo gestiona el servicio externo del atributo action
    e.preventDefault();
    const v = Object.fromEntries(new FormData(rsvp));
    if (!v.nombre?.trim() || !v.asistencia) {
      err.textContent = "Por favor, indica tu nombre y si vendrás.";
      err.hidden = false;
      return;
    }
    err.hidden = true;
    if (v.asistencia === "No") { v.acompanantes = "0"; v.nombresAcompanantes = ""; }
    const resumen = [
      `Nombre: ${v.nombre.trim()}`, `Asistencia: ${v.asistencia}`,
      `Acompañantes: ${v.acompanantes}`, `Nombres: ${v.nombresAcompanantes || "—"}`,
      `Mensaje: ${v.mensaje || "—"}`,
    ].join("\n");

    if (CONFIG.rsvp.modo === "googleForm") {
      try {
        await enviarGoogleForm(CONFIG.rsvp.googleFormAction, CONFIG.rsvp.campos, v);
        $("[data-done-text]", done).textContent = "Hemos recibido tu respuesta. ¡Nos hace mucha ilusión!";
        $$("[data-mail-row]", done).forEach((x) => (x.hidden = true));
      } catch {
        $("[data-done-text]", done).textContent = "No pudimos enviarla automáticamente. Envíanosla por correo:";
      }
    } else {
      $("[data-done-text]", done).textContent = "Pulsa “Enviar por correo” para mandarnos tu respuesta:";
    }
    $("[data-mail]", done).href = mailto(`RSVP boda · ${v.nombre.trim()}`, resumen);
    $("[data-copy]", done).onclick = () => copy(resumen);
    mostrarExito({ ...v, nombre: v.nombre.trim() }, { porCorreo: CONFIG.rsvp.modo !== "googleForm" });
  });

  /* ---------- 3.3. Canciones sugeridas ---------- */
  const songForm = $("#song-form"), songList = $(".song-list");
  let canciones = store.get("boda-canciones", []);
  const pintarCanciones = () => {
    songList.replaceChildren(...canciones.map((c) => Object.assign(document.createElement("li"), { textContent: "♪ " + c })));
  };
  pintarCanciones();
  songForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (usaFirebase) return;                      // lo gestiona datos.js
    const v = Object.fromEntries(new FormData(songForm));
    if (!v.cancion.trim()) return;
    if (CONFIG.canciones.modo === "googleForm" && CONFIG.canciones.googleFormAction) {
      try { await enviarGoogleForm(CONFIG.canciones.googleFormAction, CONFIG.canciones.campos, v); toast("¡Canción enviada!"); }
      catch { toast("No se pudo enviar. Inténtalo de nuevo."); return; }
    } else {
      location.href = mailto("Canción para la boda", `${v.cancion}\nSugerida por: ${v.nombre || "Anónimo"}`);
      toast(`Si no se abrió tu correo, escríbenos a ${CONFIG.email}`);
    }
    canciones = [...canciones, v.cancion.trim()];
    store.set("boda-canciones", canciones);
    pintarCanciones();
    songForm.reset();
  });

  /* ---------- 3.1. Código QR del álbum ---------- */
  // Dibuja el QR en un canvas: "tam" píxeles de lado, con margen blanco de 4 módulos.
  function dibujarQR(canvas, texto, tam) {
    const qr = qrcode(0, "M");          // 0 = tamaño automático, M = 15 % de corrección
    qr.addData(texto);
    qr.make();
    const n = qr.getModuleCount(), total = n + 8, celda = tam / total;
    canvas.width = canvas.height = tam;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, tam, tam);
    ctx.fillStyle = "#1f2a22";
    for (let r = 0; r < n; r++)
      for (let c = 0; c < n; c++)
        if (qr.isDark(r, c))
          ctx.fillRect(Math.floor((c + 4) * celda), Math.floor((r + 4) * celda), Math.ceil(celda), Math.ceil(celda));
  }
  const albumAbierto = !CONFIG.albumDesde || Date.now() >= new Date(CONFIG.albumDesde).getTime();
  $$("[data-album-only]").forEach((el) => (el.hidden = !albumAbierto));
  $("[data-album-wait]").hidden = albumAbierto;
  const qrCanvas = $("#qr");
  if (window.qrcode) {
    dibujarQR(qrCanvas, CONFIG.albumUrl, 480); // 480 px internos → nítido en pantallas retina
    $("[data-qr-download]").addEventListener("click", () => {
      const grande = document.createElement("canvas");
      dibujarQR(grande, CONFIG.albumUrl, 1200);   // alta resolución para imprimir
      const a = Object.assign(document.createElement("a"), { href: grande.toDataURL("image/png"), download: "qr-album-boda.png" });
      document.body.append(a); a.click(); a.remove();
    });
  } else {
    qrCanvas.replaceWith(Object.assign(document.createElement("p"), { textContent: "No se pudo generar el QR. Usa el enlace de la izquierda." }));
  }

  /* ---------- 8. Copiar número de cuenta ---------- */
  $$("[data-copy-text]").forEach((b) => b.addEventListener("click", () => copy(b.dataset.copyText)));

  /* ---------- 9. FAQ: solo una pregunta abierta a la vez ---------- */
  const faqs = $$(".faq details");
  faqs.forEach((d) => d.addEventListener("toggle", () => {
    if (d.open) faqs.forEach((o) => o !== d && (o.open = false));
  }));

  /* ---------- Panel privado: visible solo con #admin en la dirección ---------- */
  const admin = $("#admin");
  const mostrarAdmin = () => {
    admin.hidden = location.hash !== "#admin";
    if (!admin.hidden) admin.scrollIntoView();
  };
  addEventListener("hashchange", mostrarAdmin);
  mostrarAdmin();

  /* ---------- Ramas decorativas en las esquinas de algunas secciones ---------- */
  ["#historia", "#lugar", "#rsvp", "#fotos", "#faq", "#vestimenta"].forEach((sel, i) => {
    const sec = $(sel);
    if (!sec) return;
    const lado = i % 2 ? "br" : "tl";
    sec.insertAdjacentHTML("afterbegin", `<svg class="esquina ${lado}" aria-hidden="true"><use href="#rama"/></svg>`);
  });

  /* ---------- Aparición suave de secciones al hacer scroll ---------- */
  if ("IntersectionObserver" in window) {
    const revealObs = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("in"); revealObs.unobserve(en.target); } });
    }, { threshold: 0, rootMargin: "0px 0px -8% 0px" });
    $$(".band .wrap").forEach((el) => { el.classList.add("reveal"); revealObs.observe(el); });
  }
}
