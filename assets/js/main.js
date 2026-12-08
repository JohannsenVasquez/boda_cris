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

  // --- Álbum compartido para el QR (ver comentario en la sección #fotos del HTML) ---
  albumUrl: "https://photos.app.goo.gl/TU-ALBUM-COMPARTIDO",

  // --- Mesa de regalos ---
  regalosUrl: "https://www.ejemplo.com/lista-de-bodas",

  // --- Confirmación de asistencia ---
  // modo: "mailto" | "googleForm" | "nativo" (ver comentario en la sección #rsvp)
  rsvp: {
    modo: "mailto",
    googleFormAction: "https://docs.google.com/forms/d/e/TU_ID/formResponse",
    // Relación campo del formulario → id de la pregunta en Google Forms
    campos: {
      nombre: "entry.1111111111",
      asistencia: "entry.2222222222",
      acompanantes: "entry.3333333333",
      alergias: "entry.4444444444",
      bus: "entry.5555555555",
      mensaje: "entry.6666666666",
    },
  },

  // --- Canciones sugeridas (mismo funcionamiento que el RSVP) ---
  canciones: {
    modo: "mailto",
    googleFormAction: "",
    campos: { cancion: "entry.7777777777", nombre: "entry.8888888888" },
  },

  // --- Checklist privada (protección simbólica, se ve en el código) ---
  checklistClave: "crisyangui2027",
  tareasIniciales: [
    "Reservar el lugar", "Contratar fotógrafo", "Enviar invitaciones",
    "Prueba de menú", "Elegir canciones de la ceremonia", "Confirmar bus",
  ],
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

  /* ---------- 3. Galería con visor ---------- */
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

  /* ---------- 6. RSVP ---------- */
  const rsvp = $("#rsvp-form"), done = $("#rsvp-done"), err = $(".form-error", rsvp), ifYes = $(".if-yes", rsvp);
  rsvp.addEventListener("change", () => {
    ifYes.hidden = rsvp.asistencia.value === "No";
  });
  rsvp.addEventListener("submit", async (e) => {
    if (CONFIG.rsvp.modo === "nativo") return; // lo gestiona el servicio externo del atributo action
    e.preventDefault();
    const v = Object.fromEntries(new FormData(rsvp));
    if (!v.nombre?.trim() || !v.asistencia) {
      err.textContent = "Por favor, indica tu nombre y si vendrás.";
      err.hidden = false;
      return;
    }
    err.hidden = true;
    if (v.asistencia === "No") { v.acompanantes = "0"; v.bus = "No"; v.alergias = ""; }
    const resumen = [
      `Nombre: ${v.nombre.trim()}`, `Asistencia: ${v.asistencia}`,
      `Acompañantes: ${v.acompanantes}`, `Alergias / dieta: ${v.alergias || "—"}`,
      `Bus: ${v.bus}`, `Mensaje: ${v.mensaje || "—"}`,
    ].join("\n");

    if (CONFIG.rsvp.modo === "googleForm") {
      try {
        await enviarGoogleForm(CONFIG.rsvp.googleFormAction, CONFIG.rsvp.campos, v);
        $("[data-done-text]", done).textContent = "Hemos recibido tu respuesta. ¡Nos hace mucha ilusión!";
        $(".btn-row", done).hidden = true;
      } catch {
        $("[data-done-text]", done).textContent = "No pudimos enviarla automáticamente. Envíanosla por correo:";
      }
    } else {
      $("[data-done-text]", done).textContent = "Pulsa “Enviar por correo” para mandarnos tu respuesta:";
    }
    $("[data-mail]", done).href = mailto(`RSVP boda · ${v.nombre.trim()}`, resumen);
    $("[data-copy]", done).onclick = () => copy(resumen);
    rsvp.hidden = true;
    done.hidden = false;
    done.focus();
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

  /* ---------- Checklist privada de los novios ---------- */
  const priv = $("#novios"), lockForm = $("#lock-form"), lista = $("#checklist"), tasksEl = $(".tasks");
  let tareas = store.get("boda-tareas", CONFIG.tareasIniciales.map((t) => ({ t, ok: false })));
  const guardarTareas = () => store.set("boda-tareas", tareas);
  function pintarTareas() {
    tasksEl.replaceChildren(...tareas.map((x, i) => {
      const li = document.createElement("li");
      const label = document.createElement("label");
      const cb = Object.assign(document.createElement("input"), { type: "checkbox", checked: x.ok });
      const span = Object.assign(document.createElement("span"), { textContent: x.t, className: x.ok ? "done" : "" });
      cb.addEventListener("change", () => { tareas[i].ok = cb.checked; guardarTareas(); pintarTareas(); });
      label.append(cb, span);
      const del = Object.assign(document.createElement("button"), { textContent: "×", type: "button" });
      del.setAttribute("aria-label", `Borrar “${x.t}”`);
      del.addEventListener("click", () => { tareas.splice(i, 1); guardarTareas(); pintarTareas(); });
      li.append(label, del);
      return li;
    }));
  }
  function mostrarPrivada() { priv.hidden = location.hash !== "#novios"; }
  addEventListener("hashchange", mostrarPrivada);
  mostrarPrivada();
  if (store.get("boda-desbloqueado", false)) { lockForm.hidden = true; lista.hidden = false; pintarTareas(); }
  lockForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const ok = lockForm.clave.value === CONFIG.checklistClave;
    $(".form-error", lockForm).hidden = ok;
    if (!ok) return;
    store.set("boda-desbloqueado", true);
    lockForm.hidden = true; lista.hidden = false; pintarTareas();
  });
  $("#task-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const t = e.target.t.value.trim();
    if (!t) return;
    tareas.push({ t, ok: false }); guardarTareas(); pintarTareas(); e.target.reset();
  });

  /* ---------- Aparición suave de secciones al hacer scroll ---------- */
  if ("IntersectionObserver" in window) {
    const revealObs = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("in"); revealObs.unobserve(en.target); } });
    }, { threshold: 0.12 });
    $$(".band .wrap").forEach((el) => { el.classList.add("reveal"); revealObs.observe(el); });
  }
}
