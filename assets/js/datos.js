/* ==============================================================
   DATOS DE LA BODA CON FIREBASE (módulo ES)
   --------------------------------------------------------------
   · Confirmación de asistencia guardada en Firestore (el invitado entra con Google).
     Invitación individual o familiar según el enlace (?inv=CÓDIGO) que crean los novios.
   · Lista pública de confirmados y dedicatorias (mensajes sin nombre).
   · "Encuentra tu mesa" para los invitados.
   · Panel de Novios (#admin): totales, invitaciones, mensajes, mesas, canciones y pendientes.
   Solo se activa si CONFIG.firebase.apiKey tiene valor (ver firebase/COMO-CONFIGURAR.md).
   La seguridad real está en firebase/firestore.rules.
   ============================================================== */

const VERSION = "13.4.0"; // versión del SDK de Firebase (gstatic.com)
const B = window.boda;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

/* Crea elementos de forma segura (el texto nunca se interpreta como HTML) */
function el(tag, props = {}, ...hijos) {
  const n = Object.assign(document.createElement(tag), props);
  for (const h of hijos) if (h != null) n.append(h);
  return n;
}
/* Normaliza para buscar sin tildes ni mayúsculas */
const norm = (t) => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
const lineas = (t) => String(t || "").split("\n").map((x) => x.trim()).filter(Boolean);
const admins = CONFIG.admins.map((x) => x.toLowerCase());
const esAdmin = (u) => Boolean(u && u.email && admins.includes(u.email.toLowerCase()));
// Iconos permitidos para firmar las dedicatorias (los mismos que en firestore.rules)
const ICONOS = ["corazon", "hombre", "mujer", "pareja", "familia", "nino"];
const fechaCorta = (ts) => (ts && ts.toDate ? ts.toDate().toLocaleString("es-PE", { dateStyle: "short", timeStyle: "short" }) : "");

/* Botón que pide un segundo clic para borrar (evita borrados por error) */
function botonBorrar(texto, alConfirmar) {
  const b = el("button", { type: "button", className: "del", textContent: texto });
  let timer;
  b.addEventListener("click", () => {
    if (b.dataset.armado) { clearTimeout(timer); alConfirmar(); return; }
    b.dataset.armado = "1"; b.textContent = "¿Seguro?";
    timer = setTimeout(() => { delete b.dataset.armado; b.textContent = texto; }, 3000);
  });
  return b;
}

/* Lista de personas que asisten: invitado + acompañantes (con nombre o genérico) */
function personasDe(c) {
  if (c.asistencia !== "Sí") return [];
  const nombres = lineas(c.nombresAcompanantes);
  const extra = [];
  for (let i = 0; i < (c.acompanantes || 0); i++) extra.push(nombres[i] || `Acompañante ${i + 1} de ${c.nombre}`);
  return [c.nombre, ...extra];
}

async function iniciar() {
  // Sin Firebase configurado: avisamos en el panel y no hacemos nada más.
  if (!B || !B.usaFirebase) {
    $("[data-admin-msg]").textContent = "El panel necesita que configures Firebase (guía en firebase/COMO-CONFIGURAR.md).";
    $("[data-admin-signin]").hidden = true;
    return;
  }

  let A, F, app;
  try {
    const base = `https://www.gstatic.com/firebasejs/${VERSION}/`;
    const [M, Au, Fs] = await Promise.all([
      import(base + "firebase-app.js"), import(base + "firebase-auth.js"), import(base + "firebase-firestore.js"),
    ]);
    A = Au; F = Fs; app = M.initializeApp(CONFIG.firebase);
  } catch (e) {
    console.error(e);
    $("[data-admin-msg]").textContent = "No se pudo conectar con la base de datos. Revisa tu conexión y recarga.";
    return;
  }
  const auth = A.getAuth(app);
  const db = F.getFirestore(app);
  // Solo para pruebas locales con los emuladores de Firebase (proyectos "demo-...")
  if (location.hostname === "localhost" && CONFIG.firebase.projectId.startsWith("demo-")) {
    A.connectAuthEmulator(auth, "http://localhost:9099", { disableWarnings: true });
    F.connectFirestoreEmulator(db, "localhost", 8080);
  }
  window.bodaDatosListo = true;
  // Datos compartidos entre la parte pública y el Panel de Novios
  const estado = { esAdmin: false, confirmaciones: [], invitaciones: [], lista: [], dedicatorias: [], mesas: [], canciones: [], pendientes: [], publicadas: false, fotos: false };
  const proveedor = new A.GoogleAuthProvider();
  proveedor.setCustomParameters({ prompt: "select_account" });

  /* ---------- Entrar con Google (ventana emergente) ---------- */
  async function entrar(zonaError) {
    try {
      return (await A.signInWithPopup(auth, proveedor)).user;
    } catch (e) {
      const enApp = /FBAN|FBAV|Instagram|Line\/|; wv\)/i.test(navigator.userAgent);
      const msg = {
        "auth/popup-blocked": "Tu navegador bloqueó la ventana de Google. Permite ventanas emergentes e inténtalo otra vez.",
        "auth/popup-closed-by-user": "Cerraste la ventana de Google antes de terminar.",
        "auth/cancelled-popup-request": "",
        "auth/unauthorized-domain": "Este dominio no está autorizado en Firebase (Authentication → Configuración → Dominios autorizados).",
        "auth/operation-not-allowed": "Falta activar el acceso con Google en Firebase (Authentication → Método de acceso).",
      }[e.code] ?? "No pudimos iniciar sesión con Google. Inténtalo de nuevo.";
      const texto = msg + (enApp ? " Si abriste la página desde WhatsApp, Facebook o Instagram, ábrela en Chrome o Safari." : "");
      if (zonaError && texto) { zonaError.textContent = texto; zonaError.hidden = false; }
      throw e;
    }
  }
  $$("[data-logout]").forEach((b) => b.addEventListener("click", () => { B.olvidarRsvp(); A.signOut(auth); }));

  /* ==============================================================
     1. CONFIRMACIÓN DE ASISTENCIA
     --------------------------------------------------------------
     Se guardan 3 documentos en un mismo lote (o todos o ninguno):
     · confirmaciones/{uid}: la respuesta completa (privada: invitado + novios).
     · lista/{uid}: nombre, tipo y nº de personas para la lista pública (solo si asiste).
     · dedicatorias/{uid}: el mensaje SIN nombre, con el icono elegido (si quiere publicarlo).
     ============================================================== */
  const form = $("#rsvp-form"), done = $("#rsvp-done"), err = $(".form-error", form);
  const authBar = $("[data-auth-bar]"), authText = $("[data-auth-text]"), authHint = $("[data-auth-hint]");
  const btnEnviar = $("[data-rsvp-submit]");
  let miConfirmacion = null;
  let enviando = false; // evita mostrar la tarjeta sin animación mientras se guarda una respuesta nueva

  /* ----- Invitación (enlace ?inv=CÓDIGO): individual o familiar ----- */
  async function cargarInvitacion(codigo, desdeEnlace) {
    if (!codigo) return;
    try {
      const snap = await F.getDoc(F.doc(db, "invitaciones", codigo));
      if (snap.exists()) B.ponerInvitacion({ codigo, ...snap.data() });
      else if (desdeEnlace) B.olvidarInvitacion(); // enlace borrado o mal copiado
    } catch (e) { console.error(e); }
  }
  cargarInvitacion(B.codigoInvitacion(), true);

  function rellenar(c) {
    form.nombre.value = c.nombre || "";
    $$('input[name="asistencia"]', form).forEach((r) => (r.checked = r.value === c.asistencia));
    form.nombresAcompanantes.value = c.nombresAcompanantes || "";
    form.mensaje.value = c.mensaje || "";
    const ico = ICONOS.includes(c.icono) ? c.icono : "corazon";
    $$('input[name="icono"]', form).forEach((r) => (r.checked = r.value === ico));
    form.publicarMensaje.checked = c.publicarMensaje !== false;
    B.ajustarFormulario();
  }
  // La tarjeta animada vive en main.js; aquí solo decidimos si se anima (respuesta nueva) o no (al volver)
  const mostrarHecho = (c, recien) => B.mostrarExito(c, { animar: recien });
  $("[data-edit-rsvp]", done).addEventListener("click", () => { done.hidden = true; form.hidden = false; form.nombre.focus(); });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const v = Object.fromEntries(new FormData(form));
    if (!v.nombre?.trim() || !v.asistencia) {
      err.textContent = "Por favor, indica tu nombre y si vendrás."; err.hidden = false; return;
    }
    const inv = B.invitacion;
    const esFamiliar = inv.tipo === "familia";
    const vienes = v.asistencia === "Sí";
    // Solo una invitación familiar puede anotar más personas (una por línea)
    const familia = vienes && esFamiliar ? lineas(v.nombresAcompanantes).map((n) => n.slice(0, 80)) : [];
    if (familia.length > inv.miembros - 1) {
      err.textContent = `Tu invitación es para ${inv.miembros} personas contándote a ti: anota como máximo ${inv.miembros - 1} nombres.`;
      err.hidden = false; return;
    }
    err.hidden = true;
    let user = auth.currentUser;
    enviando = true;
    if (!user) { try { user = await entrar(err); } catch { enviando = false; return; } }
    const mensaje = (v.mensaje || "").trim().slice(0, 1000);
    const icono = ICONOS.includes(v.icono) ? v.icono : "corazon";
    const publicar = Boolean(mensaje) && v.publicarMensaje === "si";
    const datos = {
      email: user.email,
      nombre: v.nombre.trim().slice(0, 120),
      asistencia: v.asistencia,
      esFamiliar,
      invitacion: inv.codigo || "",
      acompanantes: familia.length,
      nombresAcompanantes: familia.join("\n").slice(0, 600),
      mensaje, icono, publicarMensaje: publicar,
      actualizado: F.serverTimestamp(),
    };
    if (!miConfirmacion) datos.creado = F.serverTimestamp();
    btnEnviar.disabled = true; btnEnviar.textContent = "Guardando…";
    try {
      const lote = F.writeBatch(db);
      lote.set(F.doc(db, "confirmaciones", user.uid), datos, { merge: true });
      // Lista pública: solo nombre, tipo y número de personas (nunca el correo)
      if (vienes) lote.set(F.doc(db, "lista", user.uid), { nombre: datos.nombre, tipo: esFamiliar ? "familia" : "individual", miembros: familia.length + 1, actualizado: F.serverTimestamp() });
      else lote.delete(F.doc(db, "lista", user.uid));
      // Dedicatoria pública: solo el texto y el icono
      if (publicar) lote.set(F.doc(db, "dedicatorias", user.uid), { texto: mensaje, icono, actualizado: F.serverTimestamp() });
      else lote.delete(F.doc(db, "dedicatorias", user.uid));
      await lote.commit();
      miConfirmacion = { ...miConfirmacion, ...datos };
      mostrarHecho(miConfirmacion, true);
    } catch (e2) {
      console.error(e2);
      err.textContent = "No pudimos guardar tu respuesta. Inténtalo de nuevo en un momento."; err.hidden = false;
    } finally {
      enviando = false;
      btnEnviar.disabled = false; btnEnviar.textContent = "Enviar confirmación";
    }
  });

  async function alCambiarSesionInvitado(user) {
    authBar.hidden = !user; authHint.hidden = Boolean(user);
    miConfirmacion = null;
    if (!user) {
      // Si ya confirmó en este navegador, se queda su tarjeta; si no, el formulario vacío
      if (!B.store.get("boda-rsvp", null)) { done.hidden = true; form.hidden = false; form.reset(); B.ajustarFormulario(); }
      return;
    }
    authText.textContent = `Confirmando como ${user.email}`;
    try {
      const snap = await F.getDoc(F.doc(db, "confirmaciones", user.uid));
      if (snap.exists() && !enviando) {
        miConfirmacion = snap.data();
        // Si confirmó con un enlace familiar desde otro dispositivo, recuperamos su invitación
        if (miConfirmacion.invitacion && miConfirmacion.invitacion !== B.invitacion.codigo) await cargarInvitacion(miConfirmacion.invitacion, false);
        rellenar(miConfirmacion); mostrarHecho(miConfirmacion, false);
      } else if (!form.nombre.value) form.nombre.value = user.displayName || "";
    } catch (e) { console.error(e); }
  }

  /* ==============================================================
     1b. LISTA PÚBLICA DE CONFIRMADOS (sin total para los invitados)
     ============================================================== */
  const listaUl = $("[data-lista]"), listaEstado = $("[data-lista-estado]"), listaBuscar = $("[data-lista-buscar]");
  let listaPublica = [];
  function pintarLista() {
    const q = norm(listaBuscar.value);
    let hits = 0;
    listaUl.replaceChildren(...listaPublica.map((p) => {
      const fam = p.tipo === "familia";
      const hit = q.length >= 2 && norm(p.nombre).includes(q);
      if (hit) hits++;
      return el("li", { className: (fam ? "familia" : "individual") + (hit ? " hit" : "") },
        B.icono(fam ? "familia" : "persona"),
        el("span", { className: "quien" }, el("b", { textContent: p.nombre }), el("small", { textContent: fam ? "Familia" : "Invitado" })),
        fam ? el("span", { className: "miembros", textContent: `${p.miembros} integrantes` }) : null);
    }));
    if (!listaPublica.length) listaEstado.textContent = "Todavía no hay confirmados. ¡Sé el primero!";
    else if (q.length < 2) listaEstado.textContent = "";
    else listaEstado.textContent = hits ? "¡Ahí estás! Tu confirmación llegó." : "No encontramos ese nombre. Si aún no confirmaste, hazlo con el botón de abajo.";
    if (hits) $(".hit", listaUl)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }
  listaBuscar.addEventListener("input", pintarLista);
  F.onSnapshot(F.collection(db, "lista"), (qs) => {
    listaPublica = qs.docs.map((d) => ({ id: d.id, ...d.data() }))
      .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
    estado.lista = listaPublica;
    pintarLista();
  }, (e) => { console.error(e); listaEstado.textContent = "No pudimos cargar la lista en este momento."; });

  /* ==============================================================
     1c. DEDICATORIAS (mensajes públicos sin nombre)
     ============================================================== */
  // Muro compacto: burbujas pequeñas con un icono ANIMADO según el tipo de invitado
  // (distinto al icono que eligió en el formulario): corazón que late, moño que se mueve,
  // flor que gira, anillos que brindan, casita que salta y globo que flota.
  const dedCaja = $("[data-dedicatorias]"), dedEstado = $("[data-ded-estado]"), dedMas = $("[data-ded-mas]");
  const animado = { corazon: "latido", hombre: "mono", mujer: "flor", pareja: "anillos", familia: "casa", nino: "globo" };
  const quien = { corazon: "Con cariño", hombre: "De un invitado", mujer: "De una invitada", pareja: "De una pareja", familia: "De una familia", nino: "De un niño o niña" };
  const VISIBLES = 12;
  let verTodos = false, dedicatorias = [];
  function pintarDedicatorias() {
    dedEstado.hidden = dedicatorias.length > 0;
    dedMas.hidden = verTodos || dedicatorias.length <= VISIBLES;
    dedMas.textContent = `Ver más mensajes (${Math.max(0, dedicatorias.length - VISIBLES)})`;
    const lista = verTodos ? dedicatorias : dedicatorias.slice(0, VISIBLES);
    dedCaja.replaceChildren(...lista.map((d, i) => {
      const tipo = ICONOS.includes(d.icono) ? d.icono : "corazon";
      const burbuja = el("button", { type: "button", className: "burbuja", title: quien[tipo] },
        B.icono("a-" + animado[tipo], "ani ani-" + animado[tipo]),
        el("span", { className: "burbuja-txt", textContent: d.texto }));
      burbuja.style.setProperty("--i", i % 12); // desfase de la animación para que no se muevan todos a la vez
      burbuja.setAttribute("aria-label", `${quien[tipo]}: ${d.texto}`);
      // Toca para leer completo un mensaje largo (y otra vez para recogerlo)
      burbuja.addEventListener("click", () => burbuja.classList.toggle("abierta"));
      return burbuja;
    }));
    // Solo se puede abrir si el texto de verdad está cortado
    requestAnimationFrame(() => $$(".burbuja", dedCaja).forEach((b) => {
      const t = $(".burbuja-txt", b);
      b.classList.toggle("larga", t.scrollHeight > t.clientHeight + 2);
    }));
  }
  dedMas.addEventListener("click", () => { verTodos = true; pintarDedicatorias(); });
  F.onSnapshot(F.collection(db, "dedicatorias"), (qs) => {
    dedicatorias = qs.docs.map((d) => ({ id: d.id, ...d.data() }))
      .sort((a, b) => (b.actualizado?.seconds || 0) - (a.actualizado?.seconds || 0));
    estado.dedicatorias = dedicatorias;
    pintarDedicatorias();
    if (estado.esAdmin) pintarAdmin();
  }, (e) => console.error(e));

  /* ==============================================================
     2. CANCIONES (se guardan en Firestore; las leen los novios)
     ============================================================== */
  const songForm = $("#song-form"), songList = $(".song-list");
  songForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const v = Object.fromEntries(new FormData(songForm));
    if (!v.cancion.trim()) return;
    try {
      await F.addDoc(F.collection(db, "canciones"), {
        cancion: v.cancion.trim().slice(0, 150), nombre: (v.nombre || "").trim().slice(0, 80), creado: F.serverTimestamp(),
      });
      songList.append(el("li", { textContent: "♪ " + v.cancion.trim() }));
      B.toast("¡Gracias! Canción enviada");
      songForm.reset();
    } catch (e2) { console.error(e2); B.toast("No se pudo enviar. Inténtalo de nuevo."); }
  });

  /* ==============================================================
     3. MESAS PÚBLICAS: "Encuentra tu mesa"
     ============================================================== */
  const mesasStatus = $("[data-mesas-status]"), mesasPublic = $("[data-mesas-public]");
  const mesasGrid = $("[data-mesas-grid]"), buscar = $("[data-mesa-search]"), resultado = $("[data-mesa-result]");
  let mesasPublicas = [], unsubMesasPublicas = null;

  function pintarMesasPublicas() {
    const q = norm(buscar.value);
    const hits = [];
    mesasGrid.replaceChildren(...mesasPublicas.map((m) => {
      const lis = (m.invitados || []).map((n) => {
        const hit = q.length >= 2 && norm(n).includes(q);
        if (hit) hits.push([n, m]);
        return el("li", { textContent: n, className: hit ? "hit" : "" });
      });
      return el("article", { className: "mesa" + (lis.some((x) => x.className) ? " mesa-hit" : "") },
        el("h3", { textContent: `Mesa ${m.numero}` }),
        m.nombre ? el("p", { className: "small", textContent: m.nombre }) : null,
        el("ul", {}, ...lis));
    }));
    if (q.length < 2) resultado.textContent = "";
    else if (!hits.length) resultado.textContent = "No encontramos ese nombre. Prueba solo con tu nombre o tu apellido.";
    else resultado.textContent = hits.slice(0, 4).map(([n, m]) => `${n}: mesa ${m.numero}`).join(" · ");
  }
  buscar.addEventListener("input", pintarMesasPublicas);

  F.onSnapshot(F.doc(db, "ajustes", "publico"), (snap) => {
    const publicadas = snap.exists() && snap.data().mesasPublicadas === true;
    // Sección "Comparte tus fotos": visible solo cuando los novios la activan
    B.mostrarFotos(snap.exists() && snap.data().fotosVisibles === true);
    mesasPublic.hidden = !publicadas;
    mesasStatus.textContent = publicadas
      ? "Busca tu nombre para ver en qué mesa te sentarás."
      : "La distribución de mesas se publicará unos días antes de la boda.";
    if (publicadas && !unsubMesasPublicas) {
      unsubMesasPublicas = F.onSnapshot(F.collection(db, "mesas"), (qs) => {
        mesasPublicas = qs.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => a.numero - b.numero);
        pintarMesasPublicas();
      }, (e) => console.error(e));
    } else if (!publicadas && unsubMesasPublicas) {
      unsubMesasPublicas(); unsubMesasPublicas = null;
    }
  }, (e) => console.error(e));

  /* ==============================================================
     4. PANEL PRIVADO DE LOS NOVIOS (#admin)
     ============================================================== */
  const login = $("[data-admin-login]"), panel = $("[data-admin-panel]"), adminBar = $("[data-admin-bar]");
  const adminMsg = $("[data-admin-msg]"), btnEntrarAdmin = $("[data-admin-signin]");
  let subs = [];

  btnEntrarAdmin.addEventListener("click", () => entrar(adminMsg).catch(() => {}));

  // Pestañas
  $$("[data-tab]").forEach((t) => t.addEventListener("click", () => {
    $$("[data-tab]").forEach((x) => x.setAttribute("aria-selected", x === t));
    $$("[data-panel]").forEach((p) => (p.hidden = p.dataset.panel !== t.dataset.tab));
  }));

  function alCambiarSesionAdmin(user) {
    subs.forEach((u) => u()); subs = [];
    const ok = esAdmin(user);
    estado.esAdmin = ok;
    // El enlace "Panel de Novios" del menú solo aparece para los administradores
    $$("[data-nav-admin]").forEach((a) => (a.hidden = !ok));
    adminBar.hidden = !user;
    if (user) $("[data-admin-who]").textContent = user.email;
    login.hidden = ok; panel.hidden = !ok;
    btnEntrarAdmin.hidden = Boolean(user);
    adminMsg.textContent = !user
      ? "Entra con tu cuenta de Google. Solo los correos autorizados pueden ver este panel."
      : ok ? "" : `La cuenta ${user.email} no tiene acceso a este panel.`;
    if (!ok) return;
    const escuchar = (ruta, clave, orden) => subs.push(F.onSnapshot(F.collection(db, ruta), (qs) => {
      estado[clave] = qs.docs.map((d) => ({ id: d.id, ...d.data() })).sort(orden);
      pintarAdmin();
    }, (e) => { console.error(e); adminMsg.textContent = "Firebase rechazó el acceso. Revisa que tu correo esté en firestore.rules."; login.hidden = false; }));
    const porFecha = (a, b) => (b.creado?.seconds || 0) - (a.creado?.seconds || 0);
    escuchar("confirmaciones", "confirmaciones", porFecha);
    escuchar("mesas", "mesas", (a, b) => a.numero - b.numero);
    escuchar("canciones", "canciones", porFecha);
    escuchar("pendientes", "pendientes", (a, b) => (a.creado?.seconds || 0) - (b.creado?.seconds || 0));
    escuchar("invitaciones", "invitaciones", porFecha);
    subs.push(F.onSnapshot(F.doc(db, "ajustes", "publico"), (s) => {
      estado.publicadas = s.exists() && s.data().mesasPublicadas === true;
      estado.fotos = s.exists() && s.data().fotosVisibles === true;
      pintarAdmin();
    }));
  }

  function pintarAdmin() {
    // Conserva el foco del campo que se esté editando al redibujar
    const activo = document.activeElement?.dataset?.foco;
    if (!estado.esAdmin) return;
    pintarConfirmados(); pintarInvitaciones(); pintarMensajes(); pintarMesasAdmin(); pintarFotosAdmin(); pintarCanciones(); pintarPendientes();
    if (activo) $(`[data-foco="${activo}"]`)?.focus();
  }

  /* ----- 4a. Confirmados: ver, editar y eliminar -----
     El TOTAL real de personas solo se ve aquí (los invitados ven la lista sin números). */
  const tipoDe = (c) => (c.esFamiliar ?? (c.acompanantes || 0) > 0) ? "familia" : "individual";
  const personasDeConf = (c) => 1 + (c.acompanantes || 0);
  function pintarConfirmados() {
    const cs = estado.confirmaciones;
    const si = cs.filter((c) => c.asistencia === "Sí"), no = cs.filter((c) => c.asistencia === "No");
    const familias = si.filter((c) => tipoDe(c) === "familia");
    const total = si.reduce((t, c) => t + personasDeConf(c), 0);
    const enFamilias = familias.reduce((t, c) => t + personasDeConf(c), 0);
    $("[data-stats]").replaceChildren(...[
      [total, "personas en total", "total"], [si.length - familias.length, "invitados individuales"],
      [familias.length, `familias (${enFamilias} personas)`], [no.length, "no podrán ir"],
    ].map(([n, t, cl]) => el("div", { className: "stat" + (cl ? " " + cl : "") }, el("b", { textContent: n }), el("span", { textContent: t }))));
    $("[data-guests]").replaceChildren(...(cs.length ? cs.map((c) => el("tr", { className: c.asistencia === "No" ? "is-no" : "" },
      el("td", { textContent: c.nombre }),
      el("td", { textContent: tipoDe(c) === "familia" ? "Familia" : "Individual" }),
      el("td", { textContent: c.asistencia }),
      el("td", { textContent: c.asistencia === "Sí" ? personasDeConf(c) : 0, className: "num" }),
      el("td", { textContent: lineas(c.nombresAcompanantes).join(", ") }),
      el("td", { textContent: c.mensaje || "" }),
      el("td", { textContent: c.email || "(a mano)" }), el("td", { textContent: fechaCorta(c.actualizado || c.creado) }),
      el("td", {}, el("div", { className: "acciones" },
        el("button", { type: "button", className: "edit", textContent: "Editar", onclick: () => abrirEdicion(c) }),
        botonBorrar("Eliminar", () => eliminarConfirmacion(c))))))
      : [el("tr", {}, el("td", { colSpan: 9, textContent: "Todavía no hay confirmaciones." }))]));
    // Etiquetas para la vista de celular (cada fila se muestra como ficha)
    const cab = $$(".guests thead th").map((th) => th.textContent);
    $$("[data-guests] tr").forEach((tr) => [...tr.cells].forEach((td, i) => (td.dataset.l = cab[i] || "")));
  }

  // Línea de la lista pública que corresponde a una confirmación
  const lineaPublica = (c) => ({ nombre: c.nombre, tipo: tipoDe(c), miembros: personasDeConf(c), actualizado: F.serverTimestamp() });
  // Rehace la lista pública a partir de las confirmaciones (útil para respuestas antiguas)
  $("[data-sync-lista]").addEventListener("click", async () => {
    try {
      const lote = F.writeBatch(db);
      const ids = new Set();
      for (const c of estado.confirmaciones) {
        if (c.asistencia === "Sí") { lote.set(F.doc(db, "lista", c.id), lineaPublica(c)); ids.add(c.id); }
        else lote.delete(F.doc(db, "lista", c.id));
      }
      for (const p of estado.lista) if (!ids.has(p.id)) lote.delete(F.doc(db, "lista", p.id));
      await lote.commit();
      B.toast("Lista pública actualizada");
    } catch (e) { console.error(e); B.toast("No se pudo actualizar. Revisa las reglas de Firestore."); }
  });

  // Quita a una o varias personas de cualquier mesa donde estén
  async function quitarDeMesas(nombres) {
    const quitar = new Set(nombres.map(norm));
    for (const m of estado.mesas) {
      const fuera = (m.invitados || []).filter((n) => quitar.has(norm(n)));
      if (fuera.length) await F.updateDoc(F.doc(db, "mesas", m.id), { invitados: F.arrayRemove(...fuera) });
    }
  }
  async function eliminarConfirmacion(c) {
    try {
      const lote = F.writeBatch(db);
      lote.delete(F.doc(db, "confirmaciones", c.id));
      lote.delete(F.doc(db, "lista", c.id));
      lote.delete(F.doc(db, "dedicatorias", c.id));
      await lote.commit();
      await quitarDeMesas(personasDe(c));
      B.toast(`Eliminado: ${c.nombre}`);
    } catch (e) { console.error(e); B.toast("No se pudo eliminar. Inténtalo de nuevo."); }
  }

  const columnas = ["Nombre", "Tipo", "Asiste", "Personas", "Integrantes", "Mensaje", "Correo", "Mesa", "Fecha"];
  function filas() {
    const mesaDe = (n) => estado.mesas.find((m) => (m.invitados || []).some((x) => norm(x) === norm(n)))?.numero ?? "";
    return estado.confirmaciones.map((c) => [c.nombre, tipoDe(c) === "familia" ? "Familia" : "Individual", c.asistencia,
      c.asistencia === "Sí" ? personasDeConf(c) : 0, lineas(c.nombresAcompanantes).join(", "),
      c.mensaje || "", c.email || "", mesaDe(c.nombre), fechaCorta(c.actualizado || c.creado)]);
  }
  $("[data-csv]").addEventListener("click", () => {
    const q = (x) => `"${String(x).replace(/"/g, '""')}"`;
    const csv = "\ufeff" + [columnas, ...filas()].map((f) => f.map(q).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = el("a", { href: url, download: "confirmados-boda.csv" });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  // Formulario para agregar a mano (WhatsApp, llamada) o editar una confirmación
  const manual = $("[data-manual-form]"), manualFamilia = $("[data-manual-familia]");
  let editando = null; // confirmación que se está editando (null = alta nueva)
  const ajustarManual = () => { manualFamilia.hidden = manual.tipo.value !== "familia"; };
  manual.tipo.addEventListener("change", ajustarManual);
  function abrirFormulario(c) {
    editando = c;
    manual.reset();
    $("[data-manual-title]").textContent = c ? `Editar a ${c.nombre}` : "Agregar invitado";
    $("[data-manual-note]").hidden = Boolean(c);
    if (c) {
      manual.nombre.value = c.nombre || "";
      manual.tipo.value = tipoDe(c);
      manual.asistencia.value = c.asistencia || "Sí";
      manual.personas.value = String(personasDeConf(c));
      manual.nombresAcompanantes.value = c.nombresAcompanantes || "";
      manual.mensaje.value = c.mensaje || "";
    }
    ajustarManual();
    manual.hidden = false;
    manual.scrollIntoView({ block: "center" });
    manual.nombre.focus();
  }
  const abrirEdicion = (c) => abrirFormulario(c);
  const cerrarFormulario = () => { manual.hidden = true; editando = null; manual.reset(); };
  $("[data-manual-toggle]").addEventListener("click", () => (manual.hidden || editando ? abrirFormulario(null) : cerrarFormulario()));
  $("[data-manual-cancel]").addEventListener("click", cerrarFormulario);
  manual.addEventListener("submit", async (e) => {
    e.preventDefault();
    const v = Object.fromEntries(new FormData(manual));
    if (!v.nombre.trim()) return;
    const vienes = v.asistencia === "Sí";
    const esFamiliar = v.tipo === "familia";
    const integrantes = esFamiliar ? lineas(v.nombresAcompanantes).map((n) => n.slice(0, 80)) : [];
    // Personas en total: lo que indiquen (por WhatsApp a veces solo dicen "vamos 5"),
    // nunca menos que los nombres escritos + el representante.
    const personas = esFamiliar ? Math.max(integrantes.length + 1, Math.min(30, Number(v.personas) || 1)) : 1;
    const datos = {
      nombre: v.nombre.trim().slice(0, 120), asistencia: v.asistencia, esFamiliar,
      acompanantes: personas - 1,
      nombresAcompanantes: integrantes.join("\n").slice(0, 600),
      mensaje: (v.mensaje || "").trim().slice(0, 1000),
      actualizado: F.serverTimestamp(),
    };
    try {
      const lote = F.writeBatch(db);
      const ref = editando ? F.doc(db, "confirmaciones", editando.id) : F.doc(F.collection(db, "confirmaciones"));
      if (editando) lote.update(ref, datos);
      else lote.set(ref, { email: "", invitacion: "", icono: "corazon", publicarMensaje: false, creado: F.serverTimestamp(), ...datos });
      if (vienes) lote.set(F.doc(db, "lista", ref.id), lineaPublica(datos));
      else lote.delete(F.doc(db, "lista", ref.id));
      // Si la dedicatoria estaba publicada y cambió el mensaje, se actualiza (o se quita si quedó vacío)
      if (estado.dedicatorias.some((d) => d.id === ref.id)) {
        if (datos.mensaje) lote.update(F.doc(db, "dedicatorias", ref.id), { texto: datos.mensaje, actualizado: F.serverTimestamp() });
        else lote.delete(F.doc(db, "dedicatorias", ref.id));
      }
      await lote.commit();
      if (editando) {
        const antes = editando;
        // Si cambió el nombre del invitado, lo actualizamos también en su mesa
        if (antes.nombre !== datos.nombre) {
          const mesa = estado.mesas.find((m) => (m.invitados || []).some((x) => norm(x) === norm(antes.nombre)));
          if (mesa) {
            const viejo = mesa.invitados.find((x) => norm(x) === norm(antes.nombre));
            await F.updateDoc(F.doc(db, "mesas", mesa.id), { invitados: mesa.invitados.map((x) => (x === viejo ? datos.nombre : x)) });
          }
        }
        // Quien ya no viene (el invitado o integrantes que se quitaron) sale de las mesas
        const ahora = new Set(personasDe({ ...antes, ...datos }).map(norm));
        await quitarDeMesas(personasDe(antes).filter((n) => norm(n) !== norm(antes.nombre) && !ahora.has(norm(n))));
        if (!vienes) await quitarDeMesas([datos.nombre]);
        B.toast("Cambios guardados");
      } else {
        B.toast("Invitado agregado");
      }
      cerrarFormulario();
    } catch (e2) { console.error(e2); B.toast("No se pudo guardar. Inténtalo de nuevo."); }
  });

  /* ----- 4a-bis. Invitaciones: un enlace por invitado o familia ----- */
  const invForm = $("[data-inv-form]");
  const ajustarInvForm = () => { $("[data-inv-miembros]").hidden = invForm.tipo.value !== "familia"; };
  invForm.tipo.addEventListener("change", ajustarInvForm);
  ajustarInvForm();
  // Código corto y difícil de adivinar (sin letras que se confunden: 0/O, 1/l)
  function nuevoCodigo() {
    const abc = "abcdefghijkmnpqrstuvwxyz23456789";
    const r = crypto.getRandomValues(new Uint32Array(8));
    return [...r].map((x) => abc[x % abc.length]).join("");
  }
  const urlInvitacion = (codigo) => `${location.origin}${location.pathname}?inv=${codigo}#rsvp`;
  invForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const v = Object.fromEntries(new FormData(invForm));
    if (!v.nombre.trim()) return;
    const fam = v.tipo === "familia";
    const codigo = nuevoCodigo();
    invForm.reset(); ajustarInvForm(); // listo para la siguiente invitación
    try {
      await F.setDoc(F.doc(db, "invitaciones", codigo), {
        nombre: v.nombre.trim().slice(0, 80), tipo: fam ? "familia" : "individual",
        miembros: fam ? Math.max(2, Math.min(30, Number(v.miembros) || 2)) : 1, creado: F.serverTimestamp(),
      });
      B.copy(urlInvitacion(codigo), "Enlace creado y copiado");
    } catch (e2) { console.error(e2); B.toast("No se pudo crear. Revisa las reglas de Firestore."); }
  });
  function pintarInvitaciones() {
    const invs = estado.invitaciones;
    const confirmadas = (codigo) => estado.confirmaciones.filter((c) => c.invitacion === codigo);
    $("[data-inv-resumen]").textContent = invs.length
      ? `${invs.length} enlaces creados · ${invs.filter((i) => confirmadas(i.id).length).length} ya respondieron.`
      : "Aún no hay enlaces. Crea el primero arriba.";
    $("[data-inv-list]").replaceChildren(...invs.map((i) => {
      const fam = i.tipo === "familia";
      const resp = confirmadas(i.id);
      const url = urlInvitacion(i.id);
      const texto = `¡Hola! ${CONFIG.novio} y ${CONFIG.novia} te invitamos a nuestra boda. Confirma tu asistencia aquí: ${url}`;
      return el("li", {},
        el("div", { className: "inv-top" },
          el("b", { textContent: i.nombre }),
          el("span", { className: "etq " + (fam ? "fam" : "ind"), textContent: fam ? `Familiar · ${i.miembros} personas` : "Individual" }),
          resp.length
            ? el("span", { className: "etq ok", textContent: resp.map((c) => `${c.asistencia === "Sí" ? "Asiste" : "No asiste"}${c.esFamiliar ? ` (${personasDeConf(c)})` : ""}`).join(" · ") })
            : el("span", { className: "etq pend", textContent: "Pendiente" })),
        el("span", { className: "inv-url", textContent: url }),
        el("div", { className: "inv-acc" },
          el("button", { type: "button", className: "btn btn-small", textContent: "Copiar enlace", onclick: () => B.copy(url) }),
          el("a", { className: "btn btn-outline btn-small", href: "https://wa.me/?text=" + encodeURIComponent(texto), target: "_blank", rel: "noopener", textContent: "Enviar por WhatsApp" }),
          botonBorrar("Borrar", () => F.deleteDoc(F.doc(db, "invitaciones", i.id)))));
    }));
  }

  /* ----- 4a-ter. Mensajes completos (con nombre) y qué se publica ----- */
  function pintarMensajes() {
    const conMsg = estado.confirmaciones.filter((c) => (c.mensaje || "").trim());
    const publicadas = new Set(estado.dedicatorias.map((d) => d.id));
    $("[data-admin-msgs]").replaceChildren(...(conMsg.length ? conMsg.map((c) => {
      const pub = publicadas.has(c.id);
      const ico = ICONOS.includes(c.icono) ? c.icono : "corazon";
      return el("li", {},
        el("div", { className: "msg-top" }, B.icono(ico), el("b", { textContent: c.nombre }),
          el("span", { className: "etq " + (pub ? "ok" : "pend"), textContent: pub ? "Publicado" : "Privado" })),
        el("p", { textContent: c.mensaje }),
        el("div", { className: "inv-acc" }, pub
          ? el("button", { type: "button", className: "btn btn-outline btn-small", textContent: "Ocultar de la web", onclick: () => F.deleteDoc(F.doc(db, "dedicatorias", c.id)) })
          : el("button", { type: "button", className: "btn btn-small", textContent: "Publicar sin nombre", onclick: () => F.setDoc(F.doc(db, "dedicatorias", c.id), { texto: c.mensaje.slice(0, 1000), icono: ico, actualizado: F.serverTimestamp() }) })));
    }) : [el("li", { textContent: "Todavía no hay mensajes." })]));
  }

  /* ----- 4b. Mesas ----- */
  const publish = $("[data-publish]");
  publish.addEventListener("change", () => F.setDoc(F.doc(db, "ajustes", "publico"), { mesasPublicadas: publish.checked }, { merge: true }));

  /* ----- 4b-bis. Fotos: interruptor de la sección "Comparte tus fotos" ----- */
  const fotosSwitch = $("[data-fotos-switch]");
  fotosSwitch.addEventListener("change", () => F.setDoc(F.doc(db, "ajustes", "publico"), { fotosVisibles: fotosSwitch.checked }, { merge: true })
    .then(() => B.toast(fotosSwitch.checked ? "Sección de fotos visible" : "Sección de fotos oculta"))
    .catch((e) => { console.error(e); B.toast("No se pudo cambiar. Inténtalo de nuevo."); }));
  function pintarFotosAdmin() {
    fotosSwitch.checked = estado.fotos;
    $("[data-fotos-note]").textContent = estado.fotos
      ? "Visible: los invitados ven la sección con el QR y el enlace para subir fotos."
      : "Oculta: la sección y el enlace «Fotos» del menú no se muestran a los invitados.";
  }
  $("[data-add-mesa]").addEventListener("click", () => {
    const numero = Math.max(0, ...estado.mesas.map((m) => m.numero || 0)) + 1;
    F.addDoc(F.collection(db, "mesas"), { numero, nombre: "", capacidad: 8, invitados: [] });
  });

  function pintarMesasAdmin() {
    publish.checked = estado.publicadas;
    $("[data-publish-note]").textContent = estado.publicadas
      ? "Publicadas: los invitados ya pueden buscar su mesa en la web."
      : "Sin publicar: solo ustedes ven las mesas.";
    const asignados = new Set(estado.mesas.flatMap((m) => (m.invitados || []).map(norm)));
    const todas = estado.confirmaciones.flatMap(personasDe);
    const libres = todas.filter((n) => !asignados.has(norm(n)));
    const totalSentados = estado.mesas.reduce((t, m) => t + (m.invitados || []).length, 0);
    const capacidad = estado.mesas.reduce((t, m) => t + (m.capacidad || 0), 0);

    $("[data-unassigned]").replaceChildren(
      el("p", { className: "small", textContent: `${totalSentados} personas sentadas de ${todas.length} que asistirán · ${capacidad} sillas en ${estado.mesas.length} mesas` }),
      libres.length ? el("p", {}, el("strong", { textContent: `Sin mesa (${libres.length}): ` }), libres.join(", ")) : null);

    $("[data-admin-mesas]").replaceChildren(...estado.mesas.map((m) => {
      const ref = F.doc(db, "mesas", m.id);
      const inv = m.invitados || [];
      const lleno = inv.length >= (m.capacidad || 0);
      const num = el("input", { type: "number", min: 1, value: m.numero, className: "mesa-num", ariaLabel: "Número de mesa" });
      num.dataset.foco = m.id + "-n";
      num.addEventListener("change", () => F.updateDoc(ref, { numero: Math.max(1, Number(num.value) || 1) }));
      const nom = el("input", { value: m.nombre || "", placeholder: "Nombre (opcional)", ariaLabel: "Nombre de la mesa" });
      nom.dataset.foco = m.id + "-t";
      nom.addEventListener("change", () => F.updateDoc(ref, { nombre: nom.value.trim().slice(0, 60) }));
      const cap = el("input", { type: "number", min: 1, max: 30, value: m.capacidad || 8, ariaLabel: "Sillas" });
      cap.dataset.foco = m.id + "-c";
      cap.addEventListener("change", () => F.updateDoc(ref, { capacidad: Math.max(1, Math.min(30, Number(cap.value) || 1)) }));

      const sel = el("select", { ariaLabel: "Añadir persona a la mesa" },
        el("option", { value: "", textContent: lleno ? "Mesa llena" : "Añadir persona…" }),
        ...libres.map((n) => el("option", { value: n, textContent: n })),
        el("option", { value: "__otra", textContent: "Otra persona (escribir)…" }));
      sel.disabled = lleno;
      const otra = el("input", { placeholder: "Nombre y apellido", hidden: true });
      const agregar = (n) => {
        n = n.trim(); if (!n) return;
        if (inv.length >= (m.capacidad || 0)) { B.toast("La mesa está llena: aumenta las sillas"); return; }
        F.updateDoc(ref, { invitados: F.arrayUnion(n) });
      };
      sel.addEventListener("change", () => {
        if (sel.value === "__otra") { otra.hidden = false; otra.focus(); return; }
        agregar(sel.value);
      });
      otra.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); agregar(otra.value); } });

      return el("article", { className: "mesa mesa-admin" + (inv.length > (m.capacidad || 0) ? " over" : "") },
        el("div", { className: "mesa-top" },
          el("label", { className: "mesa-label" }, "Mesa ", num),
          el("span", { className: "badge" + (lleno ? " full" : ""), textContent: `${inv.length}/${m.capacidad || 0}` })),
        nom,
        el("label", { className: "mesa-cap" }, "Sillas ", cap),
        el("ul", { className: "chips" }, ...inv.map((n) => el("li", {}, n,
          el("button", { type: "button", textContent: "×", ariaLabel: `Quitar a ${n}`, onclick: () => F.updateDoc(ref, { invitados: F.arrayRemove(n) }) })))),
        sel, otra,
        botonBorrar("Borrar mesa", () => F.deleteDoc(ref)));
    }));
  }

  /* ----- 4c. Canciones ----- */
  function pintarCanciones() {
    const ul = $("[data-admin-songs]");
    ul.replaceChildren(...(estado.canciones.length ? estado.canciones.map((c) => el("li", {},
      el("span", {}, el("strong", { textContent: c.cancion }), c.nombre ? ` · ${c.nombre}` : ""),
      botonBorrar("Borrar", () => F.deleteDoc(F.doc(db, "canciones", c.id)))))
      : [el("li", { textContent: "Aún no hay canciones sugeridas." })]));
  }

  /* ----- 4d. Pendientes (compartidos entre los administradores) ----- */
  function pintarPendientes() {
    $("[data-tasks]").replaceChildren(...estado.pendientes.map((t) => {
      const ref = F.doc(db, "pendientes", t.id);
      const cb = el("input", { type: "checkbox", checked: Boolean(t.ok) });
      cb.addEventListener("change", () => F.updateDoc(ref, { ok: cb.checked }));
      return el("li", {}, el("label", {}, cb, el("span", { textContent: t.t, className: t.ok ? "done" : "" })),
        el("button", { type: "button", textContent: "×", ariaLabel: `Borrar ${t.t}`, onclick: () => F.deleteDoc(ref) }));
    }));
  }
  $("[data-task-form]").addEventListener("submit", (e) => {
    e.preventDefault();
    const t = e.target.t.value.trim(); if (!t) return;
    F.addDoc(F.collection(db, "pendientes"), { t: t.slice(0, 200), ok: false, creado: F.serverTimestamp() });
    e.target.reset();
  });

  /* ---------- Cambios de sesión ---------- */
  A.onAuthStateChanged(auth, (user) => {
    alCambiarSesionInvitado(user);
    alCambiarSesionAdmin(user);
  });
}

iniciar();
