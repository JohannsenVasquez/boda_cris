/* ==============================================================
   DATOS DE LA BODA CON FIREBASE (módulo ES)
   --------------------------------------------------------------
   · Confirmación de asistencia guardada en Firestore (el invitado entra con Google).
   · "Encuentra tu mesa" para los invitados.
   · Panel privado #admin: confirmados, mesas, canciones y pendientes.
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
     ============================================================== */
  const form = $("#rsvp-form"), done = $("#rsvp-done"), err = $(".form-error", form);
  const authBar = $("[data-auth-bar]"), authText = $("[data-auth-text]"), authHint = $("[data-auth-hint]");
  const btnEnviar = $("[data-rsvp-submit]");
  let miConfirmacion = null;
  let enviando = false; // evita mostrar la tarjeta sin animación mientras se guarda una respuesta nueva

  function rellenar(c) {
    form.nombre.value = c.nombre || "";
    $$('input[name="asistencia"]', form).forEach((r) => (r.checked = r.value === c.asistencia));
    form.acompanantes.value = String(Math.min(2, c.acompanantes ?? 0));
    form.nombresAcompanantes.value = c.nombresAcompanantes || "";
    form.mensaje.value = c.mensaje || "";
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
    err.hidden = true;
    let user = auth.currentUser;
    enviando = true;
    if (!user) { try { user = await entrar(err); } catch { enviando = false; return; } }
    const vienes = v.asistencia === "Sí";
    const datos = {
      email: user.email,
      nombre: v.nombre.trim().slice(0, 120),
      asistencia: v.asistencia,
      acompanantes: vienes ? Math.min(2, Number(v.acompanantes) || 0) : 0,
      nombresAcompanantes: vienes && v.acompanantes !== "0" ? (v.nombresAcompanantes || "").trim().slice(0, 600) : "",
      // Ya no se preguntan; se envían vacíos por compatibilidad con las reglas anteriores
      alergias: "",
      movilidad: "No",
      mensaje: (v.mensaje || "").trim().slice(0, 1000),
      actualizado: F.serverTimestamp(),
    };
    if (!miConfirmacion) datos.creado = F.serverTimestamp();
    btnEnviar.disabled = true; btnEnviar.textContent = "Guardando…";
    try {
      await F.setDoc(F.doc(db, "confirmaciones", user.uid), datos, { merge: true });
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
      if (snap.exists() && !enviando) { miConfirmacion = snap.data(); rellenar(miConfirmacion); mostrarHecho(miConfirmacion, false); }
      else if (!form.nombre.value) form.nombre.value = user.displayName || "";
    } catch (e) { console.error(e); }
  }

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
  const estado = { confirmaciones: [], mesas: [], canciones: [], pendientes: [], publicadas: false };

  btnEntrarAdmin.addEventListener("click", () => entrar(adminMsg).catch(() => {}));

  // Pestañas
  $$("[data-tab]").forEach((t) => t.addEventListener("click", () => {
    $$("[data-tab]").forEach((x) => x.setAttribute("aria-selected", x === t));
    $$("[data-panel]").forEach((p) => (p.hidden = p.dataset.panel !== t.dataset.tab));
  }));

  function alCambiarSesionAdmin(user) {
    subs.forEach((u) => u()); subs = [];
    const ok = esAdmin(user);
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
    subs.push(F.onSnapshot(F.doc(db, "ajustes", "publico"), (s) => {
      estado.publicadas = s.exists() && s.data().mesasPublicadas === true; pintarAdmin();
    }));
  }

  function pintarAdmin() {
    // Conserva el foco del campo que se esté editando al redibujar
    const activo = document.activeElement?.dataset?.foco;
    pintarConfirmados(); pintarMesasAdmin(); pintarCanciones(); pintarPendientes();
    if (activo) $(`[data-foco="${activo}"]`)?.focus();
  }

  /* ----- 4a. Confirmados: ver, editar y eliminar ----- */
  function pintarConfirmados() {
    const cs = estado.confirmaciones;
    const si = cs.filter((c) => c.asistencia === "Sí"), no = cs.filter((c) => c.asistencia === "No");
    const acomp = si.reduce((t, c) => t + (c.acompanantes || 0), 0);
    $("[data-stats]").replaceChildren(...[
      [si.length + acomp, "personas asistirán"], [si.length, "invitados confirmaron"],
      [acomp, "acompañantes"], [no.length, "no podrán ir"],
    ].map(([n, t]) => el("div", { className: "stat" }, el("b", { textContent: n }), el("span", { textContent: t }))));
    $("[data-guests]").replaceChildren(...(cs.length ? cs.map((c) => el("tr", { className: c.asistencia === "No" ? "is-no" : "" },
      el("td", { textContent: c.nombre }), el("td", { textContent: c.asistencia }),
      el("td", { textContent: c.acompanantes || 0, className: "num" }),
      el("td", { textContent: lineas(c.nombresAcompanantes).join(", ") }),
      el("td", { textContent: c.mensaje || "" }),
      el("td", { textContent: c.email || "(a mano)" }), el("td", { textContent: fechaCorta(c.actualizado || c.creado) }),
      el("td", {}, el("div", { className: "acciones" },
        el("button", { type: "button", className: "edit", textContent: "Editar", onclick: () => abrirEdicion(c) }),
        botonBorrar("Eliminar", () => eliminarConfirmacion(c))))))
      : [el("tr", {}, el("td", { colSpan: 8, textContent: "Todavía no hay confirmaciones." }))]));
    // Etiquetas para la vista de celular (cada fila se muestra como ficha)
    const cab = $$(".guests thead th").map((th) => th.textContent);
    $$("[data-guests] tr").forEach((tr) => [...tr.cells].forEach((td, i) => (td.dataset.l = cab[i] || "")));
  }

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
      await F.deleteDoc(F.doc(db, "confirmaciones", c.id));
      await quitarDeMesas(personasDe(c));
      B.toast(`Eliminado: ${c.nombre}`);
    } catch (e) { console.error(e); B.toast("No se pudo eliminar. Inténtalo de nuevo."); }
  }

  const columnas = ["Nombre", "Asiste", "Acompañantes", "Nombres acompañantes", "Mensaje", "Correo", "Mesa", "Fecha"];
  function filas() {
    const mesaDe = (n) => estado.mesas.find((m) => (m.invitados || []).some((x) => norm(x) === norm(n)))?.numero ?? "";
    return estado.confirmaciones.map((c) => [c.nombre, c.asistencia, c.acompanantes || 0, lineas(c.nombresAcompanantes).join(", "),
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

  // Formulario para añadir a mano o editar una confirmación
  const manual = $("[data-manual-form]");
  let editando = null; // confirmación que se está editando (null = alta nueva)
  function abrirFormulario(c) {
    editando = c;
    manual.reset();
    $("[data-manual-title]").textContent = c ? `Editar a ${c.nombre}` : "Añadir invitado";
    $("[data-manual-note]").hidden = Boolean(c);
    if (c) {
      manual.nombre.value = c.nombre || "";
      manual.asistencia.value = c.asistencia || "Sí";
      manual.acompanantes.value = String(Math.min(2, c.acompanantes || 0));
      manual.nombresAcompanantes.value = c.nombresAcompanantes || "";
    }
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
    const datos = {
      nombre: v.nombre.trim().slice(0, 120), asistencia: v.asistencia,
      acompanantes: vienes ? Math.max(0, Math.min(2, Number(v.acompanantes) || 0)) : 0,
      nombresAcompanantes: vienes ? v.nombresAcompanantes.trim().slice(0, 600) : "",
      actualizado: F.serverTimestamp(),
    };
    try {
      if (editando) {
        const antes = editando;
        await F.updateDoc(F.doc(db, "confirmaciones", antes.id), datos);
        // Si cambió el nombre del invitado, lo actualizamos también en su mesa
        if (antes.nombre !== datos.nombre) {
          const mesa = estado.mesas.find((m) => (m.invitados || []).some((x) => norm(x) === norm(antes.nombre)));
          if (mesa) {
            const viejo = mesa.invitados.find((x) => norm(x) === norm(antes.nombre));
            await F.updateDoc(F.doc(db, "mesas", mesa.id), { invitados: mesa.invitados.map((x) => (x === viejo ? datos.nombre : x)) });
          }
        }
        // Quien ya no viene (el invitado o acompañantes que se quitaron) sale de las mesas
        const ahora = new Set(personasDe({ ...antes, ...datos }).map(norm));
        await quitarDeMesas(personasDe(antes).filter((n) => norm(n) !== norm(antes.nombre) && !ahora.has(norm(n))));
        if (!vienes) await quitarDeMesas([datos.nombre]);
        B.toast("Cambios guardados");
      } else {
        await F.addDoc(F.collection(db, "confirmaciones"), { email: "", mensaje: "", creado: F.serverTimestamp(), ...datos });
        B.toast("Invitado añadido");
      }
      cerrarFormulario();
    } catch (e2) { console.error(e2); B.toast("No se pudo guardar. Inténtalo de nuevo."); }
  });

  /* ----- 4b. Mesas ----- */
  const publish = $("[data-publish]");
  publish.addEventListener("change", () => F.setDoc(F.doc(db, "ajustes", "publico"), { mesasPublicadas: publish.checked }));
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
