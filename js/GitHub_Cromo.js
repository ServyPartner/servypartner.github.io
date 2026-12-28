/*
════════════════════════════════════════════════════════════════════
ARCHIVO:         GitHub_Cromo.js
ESPEJO GITHUB:   js/GitHub_Cromo.js (SOLO-GitHub: no existe en GAS)
PROYECTO:        INGeniusCloud | ServyPartner
RESPONSABILIDAD: Cromo de la página estática: preloader orbital
                 azul (DENTRO del spinner dice «Servy», igual que
                 la pública; la marca de abajo viste Servy +
                 Partner con los colores oficiales) y SHEET
                 «Instalar app» — el proceso PWA del HANDOFF
                 canónico de ServyCloud (R223·R226·R227·R228),
                 replicado para la Partner:
                 · AL CARGAR la app, mientras NO esté instalada, el
                   sheet se ofrece solo: preloader retirado + 2.5 s.
                 · LA CARA APROBADA (modelo Farmatodo, R223+R224):
                   avatar CÍRCULO de 96px con circle crop completo
                   medio fuera del borde superior (el JS lo ancla al
                   borde real), 5 estrellas AMARILLAS #FFC107 FIJO
                   (ya no sigue el primario de la BD), CTA píldora
                   de borde fino con glifo download y el texto
                   botonPWA de la BD, y el AIRE DENTRO (R228: 58px
                   arriba para el avatar · 64px + safe-area abajo —
                   nada de despegar el sheet del piso).
                 · VALIDACIÓN POR SISTEMA OPERATIVO: Android dispara
                   el boleto beforeinstallprompt (WebAPK) y el CTA
                   lo canjea (diálogo nativo); los Androids que
                   NUNCA lo mandan (Go/básicos) y el iOS caen al
                   MODO MANUAL con SUS pasos (Chrome ⋮ · iOS:
                   Compartir → Añadir a pantalla de inicio).
                 · FRECUENCIA NO INVASIVA (R226): las cargas
                   1·2·3 lo ven SIEMPRE y sus cierres NO castigan;
                   desde la 4ª manda el descarte escalonado
                   3 → 7 → 14 → 30 días (claves ingp_*).
                 · TEXTOS DE LA BD (R227): título/subtítulo/botón
                   salen de SISTEMA.root.appPartner (tituloPWA ·
                   subtituloPWA · botonPWA) — cero hardcode.
                 · NACER DESDE LA BASE (R228) con la fila que LLENA
                   EL VIDRIO (inset 0 · flex-end) y LA CURA DEL
                   «TAPADO» (R229): root FIXED en el teléfono —
                   bottom ancla al piso del viewport VISIBLE,
                   encima de la barra de Safari/Chrome — y drag de
                   cierre con la gramática de la casa.
                 · REGISTRO DEL SERVICE WORKER de paso puro
                   (instalabilidad sin caché) y R235: recarga al
                   reanudar el PWA de iOS (bfcache → location.
                   reload — mata el «mundo viejo»).
                 · EL FONDO DEL PRELOADER SE QUEDA PARA EL LOGIN
                   (correcciones 29 + 31): al retirarse, si la app
                   abrió la pantalla de acceso en un TELÉFONO
                   conserva la clase preloader-activo
                   (Login_Script.finAcceso la retira al abrir la
                   sesión) — el canvas queda #ECF1FD (LA FRANJA DE
                   ABAJO DE SAFARI DEJA DE SALIR AZUL) y el
                   degradado azul lo pinta el .area-contenido —
                   SOLO LO VISIBLE. En PC el documento vuelve a su
                   fondo oscuro.
                 SIN GA4 (la Partner P1 no lleva analítica propia)
                 y SIN puente de estado (la Partner no guarda
                 ciudad/vista). Claves de storage con prefijo
                 propio ingp_*.
VERSIÓN:         2.1
DEPENDENCIAS:    index.html (metas PWA · manifest.json · sw.js ·
                 icon-192.png) · js/Iconos.js (pintarGlifos:
                 close/download/estrella) · css/GitHub_Cromo.css ·
                 Global_CSS (la casa .sheet-backdrop) ·
                 Tipografia_CSS (.subtitulo · .textoSecundario ·
                 .textoPrimario). Debe cargarse ÚLTIMO.
════════════════════════════════════════════════════════════════════
*/
      // ═══════════════════════════════════════════════════════════
      // CHROME DE LA PWA (página estática de GitHub Pages). La
      // app vive en ESTA página; la sesión llega POR DATOS.
      // Aquí viven: preloader orbital (con el fondo que el login
      // hereda) y el SHEET de instalación del handoff canónico.
      // Sin iframe, sin escapatorias.
      // ═══════════════════════════════════════════════════════════
      (function () {

          // ═══ 1 · PRELOADER ORBITAL ═══
          // Se retira con la MISMA señal de siempre (app-lista),
          // que Core_Script emite como evento DOM porque no hay
          // padre al que postMessage.
          let preloaderRetirado = false;
          let timerFallback = null;

          function crearPreloader(textoCentralTxt, textoEstado) {
              var wrap = document.createElement('div');
              wrap.className = 'preloader-overlay';
              wrap.innerHTML =
                  '<div class="carga-preloader" role="status" aria-live="polite">' +
                      '<div class="carga-loader">' +
                          '<div class="carga-orbital carga-orbital-1"></div>' +
                          '<div class="carga-orbital carga-orbital-2"></div>' +
                          '<div class="carga-core"><span></span></div>' +
                      '</div>' +
                      '<div class="carga-brand">' +
                          '<span class="carga-brand-servy">Servy</span>' +
                          '<span class="carga-brand-partner">Partner</span>' +
                      '</div>' +
                      '<div class="carga-status">' +
                          '<span class="carga-status-texto"></span>' +
                          '<span class="carga-puntos"><span></span><span></span><span></span></span>' +
                      '</div>' +
                  '</div>';

              wrap.querySelector('.carga-core span').textContent = textoCentralTxt || 'Servy';
              wrap.querySelector('.carga-status-texto').textContent = textoEstado || 'Cargando';

              return wrap;
          }

          const preloader = crearPreloader('Servy', 'Cargando');
          document.body.appendChild(preloader);

          /* FRANJA DEL TELÉFONO: el fondo del DOCUMENTO viste el
             mismo degradado azul del preloader mientras viva. */
          document.documentElement.classList.add('preloader-activo');

          function retirarPreloader() {
              if (preloaderRetirado) return;
              preloaderRetirado = true;
              if (timerFallback) { clearTimeout(timerFallback); timerFallback = null; }

              // EL FONDO DEL PRELOADER SE QUEDA PARA EL LOGIN (orden
              // del dueño: «utiliza la misma pantalla y solo oculta
              // el preloader y monta la caja de login y el footer
              // sobre el mismo fondo»): si la app abrió la pantalla
              // de acceso en un TELÉFONO, el documento conserva la
              // clase preloader-activo (el MISMO degradado, franjas
              // de Safari incluidas) y solo se desmonta el spinner.
              // Login_Script.finAcceso retira la clase al abrir la
              // sesión. En PC el documento vuelve a su fondo oscuro
              // de siempre y el degradado vive dentro del marco.
              var enAcceso = document.body &&
                             document.body.classList.contains('en-acceso');
              var movil = document.body &&
                          document.body.classList.contains('is-mobile');
              if (!(enAcceso && movil)) {
                  document.documentElement.classList.remove('preloader-activo');
              }

              // Aviso para el sheet "Instalar app": aquí arranca su
              // cuenta de 2.5 seg antes de evaluarse.
              document.dispatchEvent(new Event('preloader-retirado'));

              preloader.classList.add('saliendo');
              setTimeout(function () {
                  if (preloader.parentNode) preloader.parentNode.removeChild(preloader);
              }, 340);
          }

          document.addEventListener('app-lista', retirarPreloader);

          // Red de seguridad (12 s): si la app no avisó (error de
          // JS interno, por ejemplo), el preloader se retira igual.
          timerFallback = setTimeout(retirarPreloader, 12000);

          // ═══ 2 · SHEET «INSTALAR APP» (handoff canónico) ═══
          // La cara aprobada por el dueño (modelo Farmatodo,
          // estructura pura): avatar del ICONO LOCAL flotando medio
          // fuera del borde superior, título/subtítulo de la BD
          // (root.appPartner.tituloPWA / subtituloPWA) con la
          // tipografía centralizada del Core, 5 estrellas
          // decorativas (glifo estrella, color primario) y el CTA
          // píldora de borde fino con el glifo download y el texto
          // botonPWA de la BD.
          //
          // DISPARO: no instalada + preloader retirado + 2.5 s.
          // FRECUENCIA (R226): cargas 1·2·3 SIEMPRE (cierres sin
          // castigo); desde la 4ª, descarte escalonado
          // 3 → 7 → 14 → 30 días (claves ingp_*).
          // POR SISTEMA OPERATIVO: Android con boleto
          // (beforeinstallprompt) canjea el diálogo nativo; Android
          // Go/básicos y iOS abren en MODO MANUAL con SUS pasos
          // (Chrome ⋮ · iOS: Compartir → Añadir a pantalla de
          // inicio). Gracia de 4 s en Android (por si el SW tarda
          // en habilitar); iOS no espera boleto que jamás llegará.
          // NACER DESDE LA BASE (R228): el sheet SUBE animado como
          // los demás sheets de la casa. Cierre con descarte (desde
          // la 4ª carga): X, backdrop y drag; el appinstalled cierra
          // SIN descarte. JAMÁS un botón muerto: sin boleto, los
          // pasos entran solos.
          (function () {

              /* Registro del service worker de paso puro
                 (instalabilidad; sin caché). */
              if ('serviceWorker' in navigator) {
                  window.addEventListener('load', function () {
                      navigator.serviceWorker.register('./sw.js').catch(function () {});
                  });
              }

              /* R235 · el PWA de iOS reanuda la página desde memoria
                 (snapshot del sistema) tras horas en segundo plano:
                 el usuario veía el mundo VIEJO (CSS antiguo) aunque
                 el site ya estuviera actualizado. pageshow con
                 persisted=true = la página volvió de bfcache → una
                 recarga trae el html/css/js de hoy. El estado vive
                 en localStorage y sobrevive. */
              window.addEventListener('pageshow', function (evento) {
                  if (evento && evento.persisted) { location.reload(); }
              });

              const esAndroid = /android/i.test(navigator.userAgent);
              const esIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) ||
                            (navigator.platform === 'MacIntel' &&
                             navigator.maxTouchPoints > 1);
              if (!esAndroid && !esIOS) return;   // escritorio: sin sheet

              let eventoInstalacion = null;
              let preloaderCerro = false;
              let abierto = false;
              var graciaManual = null;

              /* ── Visitas y descarte escalonado (R226) — claves
                 ingp_* · prefijo propio de la Partner ── */
              const PRIMERAS_CARGAS = 3;
              const VENTANAS_DIAS = [3, 7, 14, 30];

              const visitas = parseInt(localStorage.getItem('ingp_visitas') || '0', 10) + 1;
              try { localStorage.setItem('ingp_visitas', String(visitas)); } catch (_) {}

              function descartesAcumulados() {
                  var n = parseInt(localStorage.getItem('ingp_descartes') || '0', 10);
                  if (!n && localStorage.getItem('ingp_descarte')) n = 1;
                  return n;
              }
              function diasDeSilencio() {
                  var n = descartesAcumulados();
                  if (n <= 0) return 0;
                  return VENTANAS_DIAS[Math.min(n, VENTANAS_DIAS.length) - 1];
              }
              function descartadoReciente() {
                  var dias = diasDeSilencio();
                  if (!dias) return false;
                  var t = parseInt(localStorage.getItem('ingp_descarte') || '0', 10);
                  return t && (Date.now() - t) < dias * 24 * 60 * 60 * 1000;
              }
              function marcarDescarte() {
                  /* Gracia de las primeras cargas: los cierres de
                     las cargas 1·2·3 NO alimentan el descarte — la
                     secuencia escalonada arranca desde la 4ª. */
                  if (visitas <= PRIMERAS_CARGAS) return;
                  try {
                      localStorage.setItem('ingp_descartes', String(descartesAcumulados() + 1));
                      localStorage.setItem('ingp_descarte', String(Date.now()));
                  } catch (_) {}
              }

              function yaInstalada() {
                  try {
                      if (window.matchMedia &&
                          window.matchMedia('(display-mode: standalone)').matches) return true;
                      if (window.navigator && window.navigator.standalone === true) return true; // iOS
                  } catch (_) {}
                  return false;
              }

              /* ── Textos de la BD (root.appPartner — la rama de la
                 Partner). R227 · orden del dueño en la pública:
                 «el texto botonPWA no debe ser harcodeado en
                 ninguna parte»: el CTA lee appPartner.botonPWA y
                 bajo página responde el título — cero literales del
                 botón en el código. ── */
              function textosPwa() {
                  var app = {};
                  try {
                      app = (window.SISTEMA && window.SISTEMA.root &&
                             window.SISTEMA.root.appPartner) || {};
                  } catch (_) { app = {}; }
                  return {
                      titulo:    String(app.tituloPWA    || 'Instalar la app').trim(),
                      subtitulo: String(app.subtituloPWA || 'Agrega la app a tu pantalla de inicio y ábrela como una aplicación.').trim(),
                      boton:     String(app.botonPWA     || '').trim()
                  };
              }

              /* ── EL BOLETO VIVO: compartido primero
                 (window.__servyBoleto — EL MISMO que consume el
                 menú global), privado de respaldo; sin boleto
                 válido, modo manual — jamás un botón muerto. ── */
              function boletoVivo() {
                  var b = null;
                  try { b = window.__servyBoleto || null; } catch (_) { b = null; }
                  if (!b || typeof b.prompt !== 'function') b = eventoInstalacion;
                  return (b && typeof b.prompt === 'function') ? b : null;
              }
              function cobrarBoleto(boleto) {
                  eventoInstalacion = null;
                  window.__servyBoleto = null;   // consumido
                  try {
                      boleto.prompt();
                      if (boleto.userChoice && boleto.userChoice.then) {
                          boleto.userChoice.then(function () {}, function () {});
                      }
                      return true;
                  } catch (err) {
                      return false;   // vencido o canjeado: cae al modo manual
                  }
              }

              /* ── DOM del sheet (lazy, una sola vez) — montado
                 sobre .area-contenido. El avatar cuelga de la FILA
                 (no del sheet: el sheet recorta) y el JS lo ancla
                 al borde superior real del sheet. ── */
              var raiz = null, fila = null, sheetEl = null, contenido = null;
              var avatar = null, btnCta = null, elTitulo = null, elSub = null;

              /* PASOS POR SISTEMA OPERATIVO (R227 · los textos del
                 gancho son de la BD; los pasos SON del sistema):
                 Android sin boleto = los 3 pasos del menú de
                 Chrome; iOS = Compartir → Añadir a pantalla de
                 inicio (el A2HS nativo — iOS no dispara boleto). */
              function pasosDelSistema() {
                  if (esIOS) {
                      return [
                          'Abre la página en Safari y toca el botón <b>Compartir</b> (el cuadrito con la flecha, abajo).',
                          'Toca <b>Añadir a pantalla de inicio</b>.',
                          'Confirma con <b>Añadir</b> (arriba a la derecha).'
                      ];
                  }
                  return [
                      'Abre el menú de Chrome (⋮ arriba a la derecha).',
                      'Toca <b>Añadir a pantalla de inicio</b>.',
                      'Confirma con <b>Añadir</b> o <b>Instalar</b>.'
                  ];
              }

              function construir() {
                  if (raiz) return raiz;
                  var area = document.querySelector('.area-contenido');
                  if (!area) return null;

                  raiz = document.createElement('div');
                  raiz.className = 'pwa-root';
                  raiz.innerHTML =
                      '<div class="sheet-backdrop"></div>' +
                      '<div class="pwa-fila">' +
                          '<div class="pwa-sheet">' +
                              '<div class="sheet-handle-area"><div class="sheet-handle"></div></div>' +
                              '<button class="sheet-close" type="button" aria-label="Cerrar" data-glifo="close"></button>' +
                              '<div class="pwa-contenido">' +
                                  '<h2 class="subtitulo pwa-titulo"></h2>' +
                                  '<p class="textoSecundario pwa-sub"></p>' +
                                  '<div class="pwa-estrellas" aria-hidden="true">' +
                                      '<span data-glifo="estrella"></span>' +
                                      '<span data-glifo="estrella"></span>' +
                                      '<span data-glifo="estrella"></span>' +
                                      '<span data-glifo="estrella"></span>' +
                                      '<span data-glifo="estrella"></span>' +
                                  '</div>' +
                                  /* CTA = el botón instalar del MENÚ
                                     GLOBAL (R226): píldora de borde
                                     fino, glifo download a la
                                     IZQUIERDA y letra centralizada
                                     .botonSecundario del Core. El
                                     texto es botonPWA (BD). */
                                  '<button class="pwa-cta" type="button">' +
                                      '<span class="pwa-cta-icono" data-glifo="download" aria-hidden="true"></span>' +
                                      '<span class="pwa-cta-texto botonSecundario"></span>' +
                                  '</button>' +
                                  '<ol class="pwa-pasos"></ol>' +
                              '</div>' +
                          '</div>' +
                          '<div class="pwa-avatar" aria-hidden="true">' +
                              '<img src="./icon-192.png" alt="">' +
                          '</div>' +
                      '</div>';

                  area.appendChild(raiz);
                  if (typeof window.pintarGlifos === 'function') window.pintarGlifos(raiz);

                  fila      = raiz.querySelector('.pwa-fila');
                  sheetEl   = raiz.querySelector('.pwa-sheet');
                  contenido = raiz.querySelector('.pwa-contenido');
                  avatar    = raiz.querySelector('.pwa-avatar');
                  btnCta    = raiz.querySelector('.pwa-cta');
                  elTitulo  = raiz.querySelector('.pwa-titulo');
                  elSub     = raiz.querySelector('.pwa-sub');

                  raiz.querySelector('.sheet-backdrop').addEventListener('click', function () { cerrar(true); });
                  raiz.querySelector('.sheet-close').addEventListener('click', function () { cerrar(true); });

                  btnCta.addEventListener('click', function () {
                      var boleto = boletoVivo();
                      if (boleto && cobrarBoleto(boleto)) return;
                      // Sin boleto y sin padre: los pasos entran
                      // solos. JAMÁS un botón muerto.
                      if (raiz) raiz.classList.add('modo-manual');
                  });

                  engancharDrag();
                  return raiz;
              }

              /* El avatar cruza el borde superior del sheet (modelo
                 Farmatodo): top = el borde real del sheet dentro de
                 la fila. Dos pasadas rAF cubren el intercambio de
                 fuentes tras pintar. */
              function anclarAvatar() {
                  if (!fila || !sheetEl || !avatar) return;
                  avatar.style.top = sheetEl.offsetTop + 'px';
                  requestAnimationFrame(function () {
                      if (fila && sheetEl && avatar) {
                          avatar.style.top = sheetEl.offsetTop + 'px';
                      }
                  });
              }

              /* ── Drag de cierre — misma gramática de la casa, pero
                 sobre .pwa-fila para que el avatar baje CON el
                 sheet ── */
              var UMBRAL_DRAG = 6, UMBRAL_VELOCIDAD = 0.5;
              var dragActivo = false, dragMoved = false, dragPointerId = null;
              var dragStartY = 0, dragUltimoY = 0, dragUltimoT = 0, dragVelocidad = 0;

              function engancharDrag() {
                  var handleArea = raiz.querySelector('.sheet-handle-area');
                  handleArea.addEventListener('pointerdown', iniciarDrag);
                  contenido.addEventListener('pointerdown', function (e) {
                      if (contenido.scrollTop > 0) return;
                      iniciarDrag(e);
                  });
              }
              function iniciarDrag(e) {
                  if (!abierto) return;
                  if (e.button !== undefined && e.button !== 0) return;
                  dragActivo = true;
                  dragMoved = false;
                  dragPointerId = e.pointerId;
                  dragStartY = dragUltimoY = e.clientY;
                  dragUltimoT = performance.now();
                  dragVelocidad = 0;
                  var zona = e.currentTarget;
                  zona.addEventListener('pointermove', onDragMove);
                  zona.addEventListener('pointerup', onDragEnd);
                  zona.addEventListener('pointercancel', onDragEnd);
              }
              function onDragMove(e) {
                  if (!dragActivo || e.pointerId !== dragPointerId) return;
                  var dy = e.clientY - dragStartY;
                  if (!dragMoved) {
                      if (Math.abs(dy) < UMBRAL_DRAG) return;
                      dragMoved = true;
                      fila.classList.add('sin-transicion');
                      if (dy < 0) { soltarDrag(e.currentTarget); cancelarDrag(); return; }
                      try { e.currentTarget.setPointerCapture(e.pointerId); } catch (_) {}
                  }
                  var pct = Math.max(0, Math.min(100, (dy / Math.max(fila.offsetHeight, 1)) * 100));
                  e.preventDefault();
                  fila.style.transform = 'translateY(' + pct + '%)';
                  var ahora = performance.now();
                  var dt = ahora - dragUltimoT;
                  if (dt > 0) {
                      dragVelocidad = dragVelocidad * 0.7 + ((e.clientY - dragUltimoY) / dt) * 0.3;
                      dragUltimoY = e.clientY;
                      dragUltimoT = ahora;
                  }
              }
              function onDragEnd(e) {
                  if (!dragActivo || e.pointerId !== dragPointerId) return;
                  soltarDrag(e.currentTarget);
                  dragActivo = false;
                  dragPointerId = null;
                  if (!dragMoved) return;
                  dragMoved = false;
                  fila.classList.remove('sin-transicion');
                  var m = (fila.style.transform || '').match(/translateY\(([\d.]+)%\)/);
                  var pct = m ? parseFloat(m[1]) : 0;
                  if (dragVelocidad > UMBRAL_VELOCIDAD || pct > 30) cerrar(true);
                  else fila.style.transform = '';
              }
              function soltarDrag(zona) {
                  zona.removeEventListener('pointermove', onDragMove);
                  zona.removeEventListener('pointerup', onDragEnd);
                  zona.removeEventListener('pointercancel', onDragEnd);
              }
              function cancelarDrag() {
                  dragActivo = false;
                  dragMoved = false;
                  dragPointerId = null;
                  fila.classList.remove('sin-transicion');
                  fila.style.transform = '';
              }

              /* ── Abrir / cerrar ── */
              function abrir() {
                  if (abierto) return;
                  if (!construir()) return;
                  abierto = true;
                  var t = textosPwa();
                  elTitulo.textContent = t.titulo;
                  elSub.textContent    = t.subtitulo;
                  btnCta.querySelector('.pwa-cta-texto').textContent = t.boton;
                  /* PASOS DEL SISTEMA: Android sin boleto → menú de
                     Chrome; iOS → Compartir/A2HS. */
                  var pasos = raiz.querySelector('.pwa-pasos');
                  pasos.innerHTML = pasosDelSistema().map(function (txt, i) {
                      return '<li><span class="pwa-paso-num" aria-hidden="true">' + (i + 1) + '</span>' +
                             '<span class="pwa-paso-txt textoPrimario">' + txt + '</span></li>';
                  }).join('');
                  /* Modo manual: sin boleto vivo no hay CTA — los
                     pasos son el contenido (iOS SIEMPRE: no hay
                     boleto que llegue; Android Go/básicos). */
                  raiz.classList.toggle('modo-manual', !boletoVivo());
                  /* R228 · NACER DESDE LA BASE: el reflow pinta
                     primero el estado guardado (translateY 100%) y
                     la transición corre — el sheet SUBE desde la
                     base, igual que los demás sheets de la casa. */
                  void fila.offsetHeight;
                  raiz.classList.add('abierto');
                  anclarAvatar();
              }
              function cerrar(registraDescarte) {
                  if (!abierto || !raiz) return;
                  abierto = false;
                  fila.classList.remove('sin-transicion');
                  fila.style.transform = '';
                  raiz.classList.remove('abierto');
                  if (registraDescarte) marcarDescarte();
              }

              function decidirSiMostrar() {
                  if (yaInstalada() || !preloaderCerro) return;
                  /* R226 · las PRIMERAS CARGAS mandan: en las
                     cargas 1·2·3 el sheet aparece SIEMPRE (el
                     descarte todavía no cuenta); desde la 4ª carga
                     manda la secuencia escalonada. */
                  if (visitas > PRIMERAS_CARGAS && descartadoReciente()) return;
                  if (abierto) return;

                  if (eventoInstalacion) { abrir(); return; }

                  /* iOS: no hay boleto que llegue — el sheet abre en
                     MODO MANUAL sin espera. Android: sin boleto no
                     hay diálogo nativo; tras una espera de gracia
                     (por si el service worker tarda en habilitar la
                     instalación) abre en MODO MANUAL — el gancho
                     manda y los pasos van dentro. */
                  if (graciaManual) return;
                  if (esIOS) { abrir(); return; }
                  graciaManual = setTimeout(function () {
                      graciaManual = null;
                      if (!eventoInstalacion && !yaInstalada()) abrir();
                  }, 4000);
              }

              window.addEventListener('beforeinstallprompt', function (e) {
                  e.preventDefault();                 // JAMÁS dejar que Chrome lo dispare solo
                  eventoInstalacion = e;
                  window.__servyBoleto = e;   // compartido con el menú global
                  /* sheet abierto en modo manual + boleto tardío →
                     los pasos vuelven a ser botón. */
                  if (abierto && raiz) raiz.classList.remove('modo-manual');
                  decidirSiMostrar();
              });

              document.addEventListener('preloader-retirado', function () {
                  preloaderCerro = true;
                  setTimeout(decidirSiMostrar, 2500);
              });

              window.addEventListener('appinstalled', function () {
                  cerrar(false);              // sin descarte: instaló
                  eventoInstalacion = null;
                  window.__servyBoleto = null;   // ya no hay nada que canjear
              });

          })();

      })();
