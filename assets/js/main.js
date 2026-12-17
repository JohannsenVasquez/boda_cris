/* ==============================================================
   JAVASCRIPT DE LA BODA (vanilla, sin dependencias salvo qrcode.js)
   --------------------------------------------------------------
   👉 Lo único que necesitas tocar normalmente es el objeto CONFIG.
   ============================================================== */

const CONFIG = {
  // --- Los novios ---
  novio: "Cris",
  novia: "Angie",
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
  fechaLimiteRsvp: "2 de enero de 2027", // texto libre

  // --- Álbum compartido para el QR y el enlace "haz clic aquí" ---
  // 👉 Cuando crees el álbum en Dropbox ("Solicitar archivos"), pega aquí su enlace.
  //    Mientras diga PEGA_AQUI..., la web muestra "El enlace estará listo muy pronto".
  albumUrl: "https://www.dropbox.com/request/hbh8ereox63t1y2xyxwb",
  // Desde cuándo se muestra el QR en la web. "" = siempre visible.
  albumDesde: "2027-02-22T00:00:00-05:00",

  // --- Galería en carrusel: archivos dentro de la carpeta fotos/, en el orden en que se muestran ---
  // texto: pie de foto (también es la descripción para lectores de pantalla).
  // completa: true → la foto se ve ENTERA (sin recortar) sobre un fondo difuminado de ella misma.
  //                  Úsalo en fotos verticales o en las que no quieras cortar cabezas.
  // posicion: qué parte se conserva al recortar (por defecto "50% 35%": centro, un poco arriba).
  carruselMs: 7000, // cambio automático cada 7 segundos
  galeria: [
    { archivo: "galeria-01.jpg", texto: "Cris y Angie entre flores", completa: true },
    { archivo: "galeria-04.jpg", texto: "El anillo" },
    { archivo: "galeria-03.jpg", texto: "Junto a la laguna", completa: true },
    { archivo: "galeria-06.jpg", texto: "La pedida de mano" },
    { archivo: "galeria-05.jpg", texto: "Nuestro baile", completa: true },
    { archivo: "galeria-02.jpg", texto: "Un abrazo en el jardín", completa: true },
    { archivo: "novio_niño.jpeg", texto: "Cris de pequeño", completa: true },
    { archivo: "novia_niña.jpeg", texto: "Angie de pequeña", completa: true },
    { archivo: "07.jpeg", texto: "Nuestros comienzos", completa: true },
    { archivo: "08.jpeg", texto: "Siempre juntos", completa: true },
    { archivo: "09.jpeg", texto: "Momentos compartidos" },
    { archivo: "10.jpeg", texto: "Con nuestros engreídos", completa: true },
    { archivo: "11.jpeg", texto: "Un día para recordar" },
    { archivo: "12.jpeg", texto: "Celebrando logros" },
    { archivo: "13.jpeg", texto: "De paseo" },
    { archivo: "14.jpeg", texto: "En el camino" },
    { archivo: "15.jpeg", texto: "Cumpleaños" },
    { archivo: "16.jpeg", texto: "Cumpleaños" },
    { archivo: "17.jpeg", texto: "Con alegría" },
    { archivo: "18.jpeg", texto: "En el campo", completa: true },
    { archivo: "papás_novia.jpeg", texto: "Los papás de Angie", completa: true },
    { archivo: "padre-novio.jpg", texto: "Atilano, papá de Cris", completa: true },
    { archivo: "madre-novio.jpg", texto: "Martha, mamá de Cris", completa: true },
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
    "angieramoscarranza72@gmail.com",
    "johann.vc98@gmail.com",
  ],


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
  async function copy(text, aviso = "Copiado") {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = Object.assign(document.createElement("textarea"), { value: text });
      document.body.append(ta); ta.select();
      try { document.execCommand("copy"); } catch { /* nada */ }
      ta.remove();
    }
    toast(aviso);
  }

  /* ---------- Icono SVG desde los <symbol id="i-..."> del HTML ---------- */
  function icono(nombre, clase = "ico") {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("class", clase); svg.setAttribute("aria-hidden", "true");
    const use = document.createElementNS(ns, "use");
    use.setAttribute("href", "#" + (nombre.startsWith("a-") ? nombre : "i-" + nombre)); // "a-..." = iconos animados
    svg.append(use);
    return svg;
  }

  const usaFirebase = Boolean(CONFIG.firebase && CONFIG.firebase.apiKey);
  // Herramientas compartidas con datos.js (módulo de Firebase)
  window.boda = { toast, copy, store, usaFirebase, icono };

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

  /* ---------- 3. Galería en CARRUSEL (se crea desde CONFIG.galeria) ----------
     · Avanza solo cada CONFIG.carruselMs; la barra fina de abajo muestra el tiempo.
     · Flechas, puntos, teclado (← →) y deslizar con el dedo.
     · Se pausa con el mouse encima, al tocarlo, cuando no está en pantalla o la pestaña está oculta,
       y se reanuda solo. Con "reducir movimiento" activado no avanza solo.
     · Solo la primera foto se carga de inmediato; las demás cuando les toca (y la siguiente por adelantado).
     · Tocar la foto la abre en grande (visor). */
  const menosMovimiento = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ruta = (f) => "fotos/" + encodeURI(f.archivo);
  const carrusel = $("[data-carrusel]"), pista = $("[data-car-pista]"), puntosCaja = $("[data-car-puntos]");
  const textoCar = $("[data-car-texto]"), contador = $("[data-car-contador]"), barra = $("[data-car-barra]");
  const lista = CONFIG.galeria;
  const slides = lista.map((f, i) => {
    const li = document.createElement("li");
    li.className = "car-slide" + (f.completa ? " completa" : "");
    li.setAttribute("role", "group"); li.setAttribute("aria-roledescription", "foto");
    li.setAttribute("aria-label", `${i + 1} de ${lista.length}`);
    const img = Object.assign(document.createElement("img"), { alt: f.texto || "", decoding: "async", draggable: false });
    if (f.posicion) img.style.objectPosition = f.posicion;
    // Primera foto: carga inmediata. Las demás guardan su dirección y se cargan al acercarse.
    if (i === 0) { img.src = ruta(f); img.fetchPriority = "high"; } else { img.loading = "lazy"; img.dataset.src = ruta(f); }
    li.append(img);
    pista.append(li);
    return li;
  });
  const cargar = (i) => {
    const li = slides[(i + slides.length) % slides.length]; if (!li) return;
    const img = $("img", li);
    if (img.dataset.src) { img.src = img.dataset.src; delete img.dataset.src; }
    if (li.classList.contains("completa")) li.style.setProperty("--fondo", `url("${img.src}")`);
  };
  const puntos = lista.map((f, i) => {
    const b = Object.assign(document.createElement("button"), { type: "button", className: "car-punto" });
    b.setAttribute("role", "tab"); b.setAttribute("aria-label", `Ver foto ${i + 1}: ${f.texto || ""}`);
    b.addEventListener("click", () => { ir(i); interaccion(); });
    puntosCaja.append(b);
    return b;
  });

  let actualCar = 0;
  let ir = function (i) {
    actualCar = (i + slides.length) % slides.length;
    pista.style.transform = `translateX(${-100 * actualCar}%)`;
    slides.forEach((s, k) => { s.classList.toggle("activa", k === actualCar); s.setAttribute("aria-hidden", k !== actualCar); });
    puntos.forEach((p, k) => p.setAttribute("aria-selected", k === actualCar));
    // Los puntos se desplazan para que el activo quede a la vista (hay más de 20)
    const p = puntos[actualCar];
    puntosCaja.scrollTo({ left: p.offsetLeft - puntosCaja.clientWidth / 2 + p.offsetWidth / 2, behavior: menosMovimiento ? "auto" : "smooth" });
    textoCar.textContent = lista[actualCar].texto || "";
    contador.textContent = `${actualCar + 1} / ${slides.length}`;
    cargar(actualCar); cargar(actualCar + 1); cargar(actualCar - 1);
    reiniciarBarra();
  };

  /* --- Avance automático con pausa --- */
  const ESPERA = CONFIG.carruselMs || 7000;
  let timer = null, pausas = new Set(), reanudar = null;
  function reiniciarBarra() {
    barra.style.transition = "none"; barra.style.transform = "scaleX(0)";
    if (pausas.size || menosMovimiento) return;
    void barra.offsetWidth;
    barra.style.transition = `transform ${ESPERA}ms linear`; barra.style.transform = "scaleX(1)";
  }
  function programar() {
    clearTimeout(timer);
    if (pausas.size || menosMovimiento) { reiniciarBarra(); return; }
    timer = setTimeout(() => ir(actualCar + 1), ESPERA);
    reiniciarBarra();
  }
  const pausar = (motivo) => { pausas.add(motivo); clearTimeout(timer); reiniciarBarra(); };
  const seguir = (motivo) => { if (pausas.delete(motivo) && !pausas.size) programar(); };
  // Tras tocar flechas, puntos o deslizar: pausa corta y luego sigue solo
  function interaccion() {
    pausar("toque"); clearTimeout(reanudar);
    reanudar = setTimeout(() => seguir("toque"), ESPERA);
  }
  const irOriginal = ir;
  ir = (i) => { irOriginal(i); if (!pausas.size) programar(); };

  carrusel.addEventListener("mouseenter", () => pausar("mouse"));
  carrusel.addEventListener("mouseleave", () => seguir("mouse"));
  carrusel.addEventListener("focusin", () => pausar("foco"));
  carrusel.addEventListener("focusout", (e) => { if (!carrusel.contains(e.relatedTarget)) seguir("foco"); });
  document.addEventListener("visibilitychange", () => (document.hidden ? pausar("oculta") : seguir("oculta")));
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([en]) => (en.isIntersecting ? seguir("fuera") : pausar("fuera")), { threshold: 0.25 }).observe(carrusel);
  }

  $("[data-car-prev]").addEventListener("click", () => { ir(actualCar - 1); interaccion(); });
  $("[data-car-next]").addEventListener("click", () => { ir(actualCar + 1); interaccion(); });
  carrusel.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") { ir(actualCar - 1); interaccion(); }
    if (e.key === "ArrowRight") { ir(actualCar + 1); interaccion(); }
  });

  /* --- Deslizar con el dedo (o arrastrar con el mouse) --- */
  let x0 = null, y0 = 0, dx = 0, arrastrando = false;
  const marco = $(".car-marco", carrusel);
  marco.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button")) return;
    x0 = e.clientX; y0 = e.clientY; dx = 0; arrastrando = false;
    pausar("toque"); clearTimeout(reanudar);
  });
  marco.addEventListener("pointermove", (e) => {
    if (x0 === null) return;
    dx = e.clientX - x0;
    // Si el gesto es sobre todo vertical, dejamos que la página haga scroll
    if (!arrastrando && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(e.clientY - y0)) {
      arrastrando = true; pista.classList.add("arrastre"); marco.setPointerCapture?.(e.pointerId);
    }
    if (arrastrando) pista.style.transform = `translateX(calc(${-100 * actualCar}% + ${dx}px))`;
  });
  const soltar = () => {
    if (x0 === null) return;
    pista.classList.remove("arrastre");
    const umbral = Math.min(80, marco.clientWidth * 0.18);
    if (arrastrando && Math.abs(dx) > umbral) ir(actualCar + (dx < 0 ? 1 : -1));
    else if (arrastrando) ir(actualCar);
    else if (Math.abs(dx) < 6) abrir(actualCar); // toque simple: abre la foto en grande
    x0 = null; interaccion();
  };
  marco.addEventListener("pointerup", soltar);
  marco.addEventListener("pointercancel", () => { pista.classList.remove("arrastre"); ir(actualCar); x0 = null; interaccion(); });

  /* --- Visor de foto ampliada --- */
  const lb = $(".lightbox"), lbImg = $(".lightbox img");
  let actual = 0, ultimoFoco = null;
  function abrir(i) {
    actual = (i + lista.length) % lista.length;
    lbImg.src = ruta(lista[actual]); lbImg.alt = lista[actual].texto || "";
    if (lb.hidden) { ultimoFoco = document.activeElement; lb.hidden = false; pausar("visor"); $(".lb-close").focus(); }
  }
  function cerrar() { lb.hidden = true; ir(actual); seguir("visor"); ultimoFoco?.focus(); }
  $(".lb-close").addEventListener("click", cerrar);
  $(".lb-prev").addEventListener("click", () => abrir(actual - 1));
  $(".lb-next").addEventListener("click", () => abrir(actual + 1));
  lb.addEventListener("click", (e) => { if (e.target === lb) cerrar(); });
  ir(0); // muestra la primera foto y arranca el avance automático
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
    const nombres = String(c.nombresAcompanantes || "").split("\n").map((x) => x.trim()).filter(Boolean);
    if (vienes && c.esFamiliar) filas.push(["Familia", `${1 + (c.acompanantes || 0)} personas`]);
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
    store.set("boda-rsvp", { nombre: c.nombre, asistencia: c.asistencia, esFamiliar: Boolean(c.esFamiliar), acompanantes: c.acompanantes || 0, nombresAcompanantes: c.nombresAcompanantes || "", email: c.email || "" });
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

  /* ---------- 6. RSVP ----------
     Tipo de invitación:
     · Sin enlace, o con enlace individual → solo nombre y asistencia (sin acompañantes).
     · Con enlace familiar (?inv=CÓDIGO) → aparece el campo para los nombres de la familia.
     El código se guarda en este navegador para que siga valiendo aunque se recargue sin él.
     datos.js lee la invitación de Firestore y llama a boda.ponerInvitacion(). */
  const rsvp = $("#rsvp-form"), done = $("#rsvp-done"), err = $(".form-error", rsvp);
  const familiaCampos = $("[data-familia-campos]", rsvp), firma = $("[data-firma]", rsvp);
  const invitacion = { codigo: "", tipo: "individual", nombre: "", miembros: 1 };
  const paramInv = new URLSearchParams(location.search).get("inv");
  if (paramInv && /^[A-Za-z0-9_-]{4,40}$/.test(paramInv)) store.set("boda-inv", paramInv);
  window.boda.invitacion = invitacion;
  window.boda.codigoInvitacion = () => store.get("boda-inv", null);
  window.boda.olvidarInvitacion = () => { try { localStorage.removeItem("boda-inv"); } catch { /* nada */ } };
  window.boda.ponerInvitacion = (inv) => {
    Object.assign(invitacion, { codigo: inv.codigo || "", tipo: inv.tipo === "familia" ? "familia" : "individual", nombre: inv.nombre || "", miembros: Number(inv.miembros) || 1 });
    const fam = invitacion.tipo === "familia";
    $("[data-inv-banner]").hidden = !invitacion.nombre;
    $("[data-inv-tipo]").textContent = fam ? "Invitación familiar" : "Invitación individual";
    $("[data-inv-nombre]").textContent = invitacion.nombre;
    $("[data-inv-icono]").setAttribute("href", fam ? "#i-familia" : "#i-persona");
    $("[data-inv-detalle]").textContent = fam
      ? `Válida para ${invitacion.miembros} personas, contándote a ti.`
      : "Esta invitación es solo para ti.";
    $("[data-familia-max]").textContent = fam ? `Puedes anotar hasta ${invitacion.miembros - 1} personas además de ti.` : "";
    $("[data-nombre-label]").textContent = fam ? "Tu nombre y apellidos (quien confirma por la familia)" : "Nombre y apellidos";
    ajustarFormulario();
  };
  const ajustarFormulario = () => {
    familiaCampos.hidden = !(invitacion.tipo === "familia" && rsvp.asistencia.value !== "No");
    firma.hidden = !rsvp.mensaje.value.trim();
  };
  rsvp.addEventListener("change", ajustarFormulario);
  rsvp.mensaje.addEventListener("input", ajustarFormulario);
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
    // Sin Firebase solo hay invitación individual: no se envían acompañantes
    v.nombresAcompanantes = ""; v.acompanantes = 0;
    const resumen = [
      `Nombre: ${v.nombre.trim()}`, `Asistencia: ${v.asistencia}`,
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
  // Sin Firebase: el QR aparece desde CONFIG.albumDesde.
  // Con Firebase: lo deciden los novios con el interruptor del Panel de Novios → Fotos
  // (la sección queda oculta hasta que lo activen; ver boda.mostrarFotos más abajo).
  const albumAbierto = !CONFIG.albumDesde || Date.now() >= new Date(CONFIG.albumDesde).getTime();
  const albumListo = /^https?:\/\//.test(CONFIG.albumUrl || "");
  $$("[data-album-only]").forEach((el) => (el.hidden = !albumAbierto));
  window.boda.mostrarFotos = (visible) => {
    $("#fotos").hidden = !visible;
    $$("[data-nav-fotos]").forEach((a) => (a.hidden = !visible));
    if (visible) { $$("[data-album-only]").forEach((el) => (el.hidden = false)); $("[data-album-wait]").hidden = true; }
  };
  if (usaFirebase) window.boda.mostrarFotos(false);
  // Mientras no se pegue el enlace real de Dropbox, se oculta el enlace y se avisa
  $$("[data-album-link]").forEach((a) => (a.hidden = !albumListo));
  $("[data-album-pendiente]").hidden = albumListo;
  $("[data-album-wait]").hidden = albumAbierto;
  const qrCanvas = $("#qr");
  if (!albumListo) {
    qrCanvas.hidden = true; $("[data-qr-download]").hidden = true;
  } else if (window.qrcode) {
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
  ["#historia", "#lugar", "#rsvp", "#dedicatorias", "#fotos", "#faq", "#vestimenta"].forEach((sel, i) => {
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
