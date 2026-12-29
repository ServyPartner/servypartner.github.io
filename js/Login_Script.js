  /* ============================================================
     LOGIN · pantalla de ACCESO + recuperación + cambio
     obligatorio. La pintura y el flujo viven AQUÍ; la SESIÓN
     vive en window.Partner (Core_Script): el éxito del login le
     entrega el token ligado y él abre el esqueleto.
     ============================================================ */
  window.Login = (function () {

    var el = {};
    var accesoEnCurso = false;
    /* LA PAUSA DEL VERDE (orden del dueño R35): el éxito deja
       VER la píldora con el check y «Usuario verificado» antes
       de abrir el lienzo. */
    var PAUSA_VERDE_MS = 900;
    var cambioEnCurso = false;
    var recupEnCurso  = false;
    var recupCorreo   = '';   /* el correo del flujo de recuperación */
    /* EL TOKEN RESTRINGIDO del primer ingreso: SOLO vive en
       memoria — nunca en sessionStorage ni localStorage. Si la
       app se recarga a mitad del cambio, el flujo vuelve a
       empezar desde el acceso. */
    var tokenPrimer = '';
    var correoPrimer = '';   /* el correo del flujo del cambio */

    /* LAS FRANJAS · EL CHROME SIGUE AL FONDO DEL PRELOADER:
       el login NO toca el meta theme-color — el chrome lo
       pinta el navegador con el fondo del documento (el MISMO
       degradado del preloader). Al abrir la sesión sí vuelve
       el blanco azulado de la Partner (#ECF1FD — TEMA_APP). */
    var TEMA_APP = '#ECF1FD';

    function _tema_(color) {
      var meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute('content', color);
    }

    function _esc_(texto) {
      return String(texto == null ? '' : texto)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    /* EL PARTNERJSON vive en SISTEMA.root (03 Constantes.gs —
       el contenido de la tabla Partner). De aquí salen la
       EMPRESA del © (main.marca), la VERSIÓN del footer
       (appPartner.version) y el canal de
       WhatsApp del soporte (admin.whatsapp + appPartner.
       mesajeSoporte). */
    function _root_() {
      return (window.SISTEMA && window.SISTEMA.root) || {};
    }
    function _nombre_() {
      return (window.SISTEMA && window.SISTEMA.identidad &&
              window.SISTEMA.identidad.nombreApp) || '';
    }
    function _version_() {
      var r = _root_();
      return (r.appPartner && r.appPartner.version) || '';
    }
    function _whatsapp_() {
      /* EL ENLACE DE SOPORTE: número del admin con la MISMA
         normalización de la app (window.limpiarTelefono — Global
         quita el 0 inicial y antepone el prefijo 58 del país;
         sin esa forma el número no existe en WhatsApp) y el
         texto PRELLENADO del chat sale de root.appPartner.
         mesajeSoporte. Fallback honesto: el mensaje del admin,
         como el resto de la app. */
      var r = _root_();
      var admin = r.admin || {};
      var numero = (typeof window.limpiarTelefono === 'function')
        ? window.limpiarTelefono(admin.whatsapp)
        : '';
      if (!numero || numero.length < 10) return '#';
      var mensaje = String((r.appPartner && r.appPartner.mesajeSoporte) ||
                           admin.mensajeWhatsapp || '');
      return 'https://wa.me/' + numero + '?text=' + encodeURIComponent(mensaje);
    }

    /* ============================================================
       EL SHEET LEGAL. El contenido vive EN EL POOL
       (SISTEMA.contenidoLegal — terminos · privacidad · cookies,
       con sus secciones y párrafos y los placeholders
       {marcaApp}·{marcaEmpresa}·{correo}·{whatsapp}) — el MISMO
       contenido que muestra el menú global de la app. El sheet
       se pinta AQUÍ MISMO con las clases locales .acceso-sheet-*
       (mismo look del sistema: overlay oscuro + caja blanca que
       sube desde abajo, scroll interno) porque el login NO monta
       el esqueleto y las clases del menú no cargan. Cierre: el
       botón close, el clic en el overlay y la tecla ESC. Al
       insertar el DOM corre pintarGlifos (los iconos del
       sistema). Si una clave falta, el sheet avisa
       «Próximamente» como la app.
       ============================================================ */
    function _interpolarLegal_(texto) {
      var r = _root_();
      var main = r.main || {};
      var app = r.app || {};
      var admin = r.admin || {};
      var marca = String((window.SISTEMA && window.SISTEMA.identidad &&
        window.SISTEMA.identidad.nombreApp) || 'ServyPartner').trim();
      var empresa = String(main.marca || '').trim() || marca;
      return String(texto == null ? '' : texto)
        .replace(/\{marcaApp\}/g, marca)
        .replace(/\{marcaEmpresa\}/g, empresa)
        .replace(/\{correo\}/g, String(app.correo || '').trim() || '—')
        .replace(/\{whatsapp\}/g, String(admin.whatsapp || '').trim() || '—');
    }

    function _legalHTML_(clave) {
      var sistema = window.SISTEMA || {};
      var legal = sistema.contenidoLegal || _root_().contenidoLegal || {};
      var contenido = legal[clave];
      if (!contenido) {
        return '<h3 class="acceso-sheet-proximamente">Próximamente</h3>';
      }
      var html = '<div class="acceso-sheet-cuerpo textoPrimario">';
      if (contenido.ultimaActualizacion) {
        html += '<p class="acceso-sheet-fecha">Última actualización · ' +
          _esc_(_interpolarLegal_(contenido.ultimaActualizacion)) + '</p>';
      }
      var secciones = contenido.secciones || [];
      secciones.forEach(function (s) {
        html += '<h3>' + _esc_(_interpolarLegal_(s.titulo)) + '</h3>';
        if (s.intro) {
          html += '<p>' + _esc_(_interpolarLegal_(s.intro)) + '</p>';
        }
        (s.parrafos || []).forEach(function (p) {
          html += '<p>' + _esc_(_interpolarLegal_(p)) + '</p>';
        });
      });
      html += '</div>';
      return html;
    }

    function _cerrarLegal_() {
      var vivo = document.querySelector('.acceso-sheet-overlay');
      if (!vivo) return;
      vivo.classList.remove('abierto');   /* la salida animada */
      setTimeout(function () {
        if (vivo.parentNode) vivo.parentNode.removeChild(vivo);
      }, 220);
      document.removeEventListener('keydown', _legalEsc_);
    }

    function _legalEsc_(e) {
      if (e && e.key === 'Escape') _cerrarLegal_();
    }

    function _abrirLegal_(tipo) {
      var arranque = _arranque_();
      var sistema = window.SISTEMA || {};
      var legal = sistema.contenidoLegal || _root_().contenidoLegal || {};
      var contenido = legal[tipo] || {};
      var titulo = contenido.titulo ||
        (tipo === 'terminos' ? (arranque.legalTerminos || 'Términos')
                             : (arranque.legalPrivacidad || 'Privacidad'));

      _cerrarLegal_();   /* por si uno vive */
      var overlay = document.createElement('div');
      overlay.className = 'acceso-sheet-overlay';
      overlay.innerHTML =
        '<div class="acceso-sheet" role="dialog" aria-modal="true">' +
          '<button type="button" class="acceso-sheet-cerrar" data-glifo="close" aria-label="Cerrar"></button>' +
          '<div class="acceso-sheet-cabecera">' +
            '<span class="icono"><span data-glifo="' +
              _esc_(contenido.icono || 'book') + '"></span></span>' +
            '<span class="titulo">' + _esc_(titulo) + '</span>' +
          '</div>' +
          _legalHTML_(tipo) +
        '</div>';
      document.body.appendChild(overlay);

      overlay.addEventListener('click', function (e) {
        if (e.target === overlay ||
            (e.target.closest &&
             e.target.closest('.acceso-sheet-cerrar'))) {
          _cerrarLegal_();
        }
      });
      document.addEventListener('keydown', _legalEsc_);
      if (typeof window.pintarGlifos === 'function') {
        try { window.pintarGlifos(overlay); } catch (_) {}
      }
      requestAnimationFrame(function () {
        overlay.classList.add('abierto');
      });
    }

    /* ============================================================
       EL TÍTULO · el wordmark .tituloApp del Core. Las mitades
       visten EL MISMO COLOR de la cabecera: .header-marca-servy
       (azul oficial) + .header-marca-partner (gris) — cero
       colores nuevos. Pintado desde SISTEMA.identidad (cero
       texto duro).
       ============================================================ */
    function _marcaTitulo_() {
      var identidad = (window.SISTEMA && window.SISTEMA.identidad) || {};
      var marca = String(identidad.nombreApp || 'ServyPartner');
      var idxCola  = marca.lastIndexOf('Partner');
      var idxCloud = marca.lastIndexOf('Cloud');

      var html = '<span class="header-marca-servy">' +
        _esc_(marca.substring(0, idxCola > 0 ? idxCola : (idxCloud > 0 ? idxCloud : marca.length))) +
        '</span>';
      if (idxCola > 0) {
        html += '<span class="header-marca-partner">' + _esc_(marca.substring(idxCola)) + '</span>';
      } else if (idxCola <= 0 && idxCloud > 0) {
        html += '<span class="header-marca-partner">' + _esc_(marca.substring(idxCloud)) + '</span>';
      }
      return html;
    }

    /* ============================================================
       VISTAS · acceso · rec1 (correo) · rec2 (código) · rec3
       (clave nueva) · cambio obligatorio. Una sola visible.
       ============================================================ */
    var VISTAS = ['vistaAcceso', 'vistaRecup1', 'vistaRecup2',
                  'vistaRecup3', 'vistaCambio'];

    function mostrarVista(id) {
      if (id !== 'vistaAcceso') {
        /* Al abandonar la vista del acceso, el aviso del error
           muere con su temporizador: no limpia campos ni roba el
           foco mientras el usuario está en otro paso. */
        _apagarErrorAcceso_();
      }
      if (id !== 'vistaRecup2') {
        /* Al salir del paso 2 el CRONÓMETRO muere — el
           conteo de un código anterior no vive en otro paso. */
        _cronoApagar_();
      }
      for (var i = 0; i < VISTAS.length; i++) {
        var v = document.getElementById(VISTAS[i]);
        if (v) v.hidden = (VISTAS[i] !== id);
      }
    }

    /* LA PANTALLA ESTÁTICA: el foco de
       cualquier campo NO empuja la vista (el
       foco en Clave y en el código OTP movía la pantalla en el
       teléfono real): el tope se sostiene EN VIVO mientras un
       campo del login viva enfocado — al focusin la vista vuelve
       al tope (ahora + doble rAF + el ajuste tardío del teclado)
       y CADA evento scroll del navegador se devuelve mientras
       haya un campo vivo (guard en focusout); el resize (el
       ajuste del teclado) también vuelve al tope. Los listeners
       viven en el ÁREA del login (guard dataset — un solo
       enganche aunque el login se repinte) y el guard global
       solo actúa en modo en-acceso. */
    function _engancharEstatica_() {
      var area = document.getElementById('pantallaArea');
      if (!area || area.dataset.estatica === '1') return;
      area.dataset.estatica = '1';

      var sostener = function () {
        window.scrollTo(0, 0);
        document.documentElement.scrollTop = 0;
        document.body.scrollTop = 0;
        var wrap = document.querySelector('.acceso-wrap');
        if (wrap) wrap.scrollTop = 0;
      };

      var focoVivo = null;
      area.addEventListener('focusin', function (e) {
        if (e.target && e.target.tagName &&
            (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) {
          focoVivo = e.target;
          sostener();
          requestAnimationFrame(sostener);
          setTimeout(sostener, 60);
          setTimeout(sostener, 160);
        }
      });
      area.addEventListener('focusout', function () {
        focoVivo = null;
      });
      /* EL GUARD EN VIVO: el navegador empuja para revelar el
         campo, cada scroll se devuelve — la pantalla QUEDA
         ESTÁTICA (el dueño: «no se debe mover con el foco»). */
      window.addEventListener('scroll', function () {
        if (!focoVivo || !document.body.classList.contains('en-acceso')) return;
        if (window.scrollY !== 0) sostener();
      }, { passive: true });
      window.addEventListener('resize', function () {
        if (!document.body.classList.contains('en-acceso')) return;
        sostener();
      });
    }

    /* OJITO SOSTENIDO: pointerdown muestra,
       soltar/salir/cancelar oculta. Sin toggle: ver mientras
       presionas. El long-press del móvil no abre menú ni
       selección. RE-MASCARILLAS: la clave vuelve a ocultarse
       aunque el pointerup se pierda — al salir el foco del campo,
       al ocultarse la pestaña/app y al volver la ventana. El
       estado natural del campo es OCULTO. */
    function _engancharOjito_(btn, input) {
      if (!btn || !input || btn.dataset.bound === '1') return;
      btn.dataset.bound = '1';

      var mostrar = function (e) {
        e.preventDefault();
        btn.classList.add('presionado');
        input.setAttribute('type', 'text');
      };
      var ocultar = function () {
        btn.classList.remove('presionado');
        input.setAttribute('type', 'password');
      };

      btn.addEventListener('pointerdown', mostrar);
      ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) {
        btn.addEventListener(ev, ocultar);
      });
      btn.addEventListener('contextmenu', function (e) { e.preventDefault(); });

      input.addEventListener('blur', ocultar);
      window.addEventListener('blur', ocultar);
      document.addEventListener('visibilitychange', function () {
        if (document.hidden) ocultar();
      });
    }

    /* Ciclo del botón principal: .procesando con spinner →
       volver; el check de éxito lo usan el cambio obligatorio y
       el paso 3 de la recuperación. */
    function _ciclo_(btn, encender) {
      if (!btn) return;
      if (encender) {
        btn.disabled = true;
        btn.classList.add('procesando');
      } else {
        btn.classList.remove('procesando', 'exito');
        var check = btn.querySelector('.form-submit-check');
        if (check) check.hidden = true;
      }
    }

    /* ÉXITO del botón: píldora verde con el check cortado
       (clase del Core) — el momento feliz de guardar. */
    function _exitoBoton_(btn) {
      if (!btn) return;
      btn.classList.remove('procesando');
      btn.classList.add('exito');
      var check = btn.querySelector('.form-submit-check');
      if (check) check.hidden = false;
    }

    /* EL BOTÓN VOLVER de la recuperación: chevron A LA
       IZQUIERDA del texto + etiqueta
       «Volver». */
    function _botonVolver_(id) {
      return '<button type="button" class="enlacesOpciones acceso-volver" id="' + id + '">' +
        '<span class="acceso-volver-glifo" data-glifo="volver" aria-hidden="true"></span>' +
        _esc_(_rec_().volver || 'Volver') +
      '</button>';
    }

    /* EL PIE DEL LOGIN:
       UN HIJO DEL CONTENEDOR .acceso-wrap — FUERA de la etiqueta
       footer y del posicionamiento absoluto que Safari tapaba
       (el lienzo a 100vh se extendía bajo la barra; el flujo con
       margin-top:auto lo deja SIEMPRE visible encima). DOS LÍNEAS
       centradas: los legales Privacidad · Términos (abren el
       sheet legal propio del login) y la línea de crédito .cita
       «v{versión} · © {año} {nombreApp}» (versión del PARTNERJSON
       SISTEMA.root.appPartner · nombreApp de SISTEMA.identidad).
       La línea de ayuda ya no vive aquí: la tarjeta cierra con
       ella bajo el botón Entrar (_ayudaHTML_). Textos de
       SISTEMA.arranque — cero texto suelto. */
    function _pieHTML_() {
      var arranque = _arranque_();
      var version = _version_();
      /* FALLBACKS REALES: cero cadenas vacías — si el pool no
         trae el texto, lo muestra el fallback del propio flujo. */
      return '<div class="acceso-pie">' +

        '<div class="acceso-pie-linea">' +
          '<button type="button" class="acceso-legal-enlace" id="legalPrivacidad">' +
            _esc_(arranque.legalPrivacidad || 'Privacidad') +
          '</button>' +
          ' · ' +
          '<button type="button" class="acceso-legal-enlace" id="legalTerminos">' +
            _esc_(arranque.legalTerminos || 'Términos') +
          '</button>' +
        '</div>' +

        '<div class="acceso-legal cita">' +
          (version ? 'v' + _esc_(version) + ' · ' : '') +
          '© ' + new Date().getFullYear() + ' ' + _esc_(_nombre_() || 'ServyPartner') +
        '</div>' +

      '</div>';
    }

    /* LA LÍNEA DE AYUDA · cierra la tarjeta bajo el botón Entrar:
       «¿Necesitas ayuda?» en
       .textoPrimario y «Contáctanos» en el MISMO AZUL de ¿Olvidaste
       tu clave? (var --color-enlaces — lo único que cambia). El
       enlace abre el canal de WhatsApp de la central (_whatsapp_:
       número normalizado 58 + mensaje prellenado). */
    function _ayudaHTML_() {
      var arranque = _arranque_();
      return '<div class="acceso-ayuda textoPrimario">' +
        _esc_(arranque.soportePregunta || '¿Necesitas ayuda?') + ' ' +
        '<a class="acceso-ayuda-enlace" id="btnSoporteContacto" ' +
           'href="' + _esc_(_whatsapp_()) + '" target="_top" rel="noopener">' +
          _esc_(arranque.soporteEnlace || 'Contáctanos') +
        '</a>' +
      '</div>';
    }

    /* ============================================================
       PINTAR EL ACCESO · UN SOLO CONTENEDOR: la TARJETA BLANCA
       abre con el wordmark DENTRO y debajo las cinco vistas, la
       línea de AYUDA cierra la tarjeta y al piso del azul va EL
       PIE del dueño. Se enciende el modo login (body.en-acceso
       — Login_CSS) y la pantalla queda ESTÁTICA al foco. EL FONDO
       ES EL DEL PRELOADER, SOLO LO VISIBLE: en el teléfono el
       documento conserva la clase
       preloader-activo (canvas #ECF1FD — la franja de abajo de
       Safari DEJA DE SALIR AZUL) y el degradado azul lo pinta el
       .area-contenido (la caja del viewport VISIBLE), donde la
       tarjeta y el pie montan encima; en PC el documento conserva
       su fondo oscuro de siempre y el degradado vive DENTRO del
       marco (Login_CSS). El meta theme-color NO se toca.
       Textos de SISTEMA.arranque — cero texto suelto.
       ============================================================ */
    function pintarAcceso() {
      var area = document.getElementById('pantallaArea');
      if (!area) return;

      document.body.classList.add('en-acceso');
      document.documentElement.classList.add('en-acceso');
      /* EL FONDO DEL PRELOADER SE QUEDA: en el
         teléfono el login usa el MISMO fondo del preloader — el
         documento conserva preloader-activo (Pages lo deja puesto
         al retirar el preloader; aquí se re-asegura por si el
         preloader ya se fue antes de montar la pantalla, como en
         la página de GAS, que no tiene preloader). La clase la
         retira finAcceso al abrir la sesión. En PC no se añade:
         el documento mantiene su fondo oscuro. */
      if (document.body.classList.contains('is-mobile')) {
        document.documentElement.classList.add('preloader-activo');
      }

      var arranque = (window.SISTEMA && window.SISTEMA.arranque) || {};
      var rec = arranque.recuperar || {};

      area.innerHTML =
        '<div class="acceso-wrap">' +

          /* EL CONTENEDOR ÚNICO · LA TARJETA BLANCA. */
          '<div class="acceso-caja">' +

            /* EL WORDMARK DENTRO de la tarjeta, primer hijo. */
            '<div class="acceso-marca tituloApp" id="accesoMarca" role="heading" aria-level="1">' +
              _marcaTitulo_() +
            '</div>' +

            /* ---------- VISTA ACCESO · correo + frase ----------
               LA CABECERA: «Iniciar sesión» + subtítulo. SIN
               checks de fuerza — la política la exige el
               backend. */
            '<form class="acceso-vista" id="vistaAcceso" novalidate>' +
              '<div class="acceso-cabecera">' +
                '<h2 class="acceso-titulo titulo">' +
                  _esc_(arranque.tituloAcceso || 'Iniciar sesión') +
                '</h2>' +
                '<p class="acceso-subtitulo textoSecundario">' +
                  _esc_(arranque.subtituloAcceso || '') +
                '</p>' +
              '</div>' +
              '<div class="form-bloque">' +

                '<div class="form-field" id="fieldAccesoCorreo">' +
                  '<input type="email" id="inputAccesoCorreo" placeholder=" " class="form-input campoEditable" maxlength="100" autocomplete="email">' +
                  '<label for="inputAccesoCorreo" class="tituloCampo">' + _esc_(arranque.correo || 'Correo Electrónico') + '</label>' +
                '</div>' +

                /* LA CLAVE nace INACTIVA: la puerta la abre
                   _puertaClave_() si y solo si el correo es
                   válido — el input nace disabled. */
                '<div class="form-field" id="fieldAccesoClave">' +
                  '<input type="password" id="inputAccesoClave" placeholder=" " class="form-input campoEditable con-ojo" maxlength="64" autocomplete="current-password" disabled>' +
                  '<label for="inputAccesoClave" class="tituloCampo">' + _esc_(arranque.clave || 'Clave') + '</label>' +
                  '<button type="button" class="ojito" id="ojitoAcceso" data-glifo="ojo" aria-label="' + _esc_(arranque.ojo || 'Mostrar la clave mientras se mantiene presionado') + '"></button>' +

                  /* EL ERROR DEL ACCESO, DENTRO DEL CAMPO CLAVE:
                     nace pegado al borde inferior del campo. El
                     ESPACIO del mensaje vive
                     SIEMPRE reservado — el texto solo se muestra o
                     se oculta dentro (opacidad), la pantalla no
                     salta. El texto sale del pool y el aviso muere
                     SOLO con el temporizador (arranque.tiempoError)
                     o al reintentar. En VERDE (.avisoVerde) el mismo
                     slot anuncia el éxito de la recuperación. */
                  '<div class="acceso-error" id="errorAcceso"></div>' +
                '</div>' +

                /* LA RECUPERACIÓN POR OTP: el enlace abre los
                   tres pasos dentro de la tarjeta. */
                '<div class="acceso-enlace-fila">' +
                  '<button type="button" class="enlacesOpciones" id="btnRecuperar">' +
                    _esc_(rec.enlace || arranque.olvidaste || '¿Olvidaste tu clave?') +
                  '</button>' +
                '</div>' +

                '<button type="submit" class="form-submit botonPrimario" id="btnAccesoEntrar" disabled>' +
                  '<span class="form-submit-spinner" aria-hidden="true"></span>' +
                  '<span class="form-submit-check" data-glifo="check" aria-hidden="true" hidden></span>' +
                  '<span class="form-submit-texto">' + _esc_(arranque.entrar || 'Entrar') + '</span>' +
                '</button>' +

                /* LA LÍNEA DE AYUDA cierra la tarjeta:
                   «¿Necesitas ayuda? Contáctanos» — bajo el botón
                   Entrar. */
                _ayudaHTML_() +

              '</div>' +
            '</form>' +

            /* ---------- RECUPERACIÓN · PASO 1 · el correo
               registrado ---------- */
            '<form class="acceso-vista" id="vistaRecup1" hidden novalidate>' +
              '<div class="acceso-cabecera">' +
                '<h2 class="acceso-titulo titulo">' +
                  _esc_(rec.titulo1 || 'Recuperar clave') +
                '</h2>' +
              '</div>' +
              '<div class="form-bloque">' +

                '<div class="form-field" id="fieldRecupCorreo">' +
                  '<input type="email" id="inputRecupCorreo" placeholder=" " class="form-input campoEditable" maxlength="100" autocomplete="email">' +
                  '<label for="inputRecupCorreo" class="tituloCampo">' + _esc_(arranque.correo || 'Correo Electrónico') + '</label>' +
                  /* EL SLOT DEL MENSAJE: espacio reservado
                     bajo el campo — el error solo aparece/desaparece
                     dentro, sin salto. */
                  '<div class="acceso-error" id="errorRecupCorreo"></div>' +
                '</div>' +

                '<button type="submit" class="form-submit botonPrimario" id="btnRecupEnviar" disabled>' +
                  '<span class="form-submit-spinner" aria-hidden="true"></span>' +
                  '<span class="form-submit-texto">' + _esc_(rec.enviarCodigo || 'Solicitar código') + '</span>' +
                '</button>' +

                '<div class="acceso-enlace-fila">' +
                  _botonVolver_('btnVolver1') +
                '</div>' +

              '</div>' +
            '</form>' +

            /* ---------- RECUPERACIÓN · PASO 2 · el código.
               EL CRONÓMETRO REGRESIVO —
               el código vive 10 minutos (el TTL del motor OTP,
               03 OTP.gs) y la pantalla LO CUENTA en VERDE bajo el
               campo (#errorRecupCodigo, texto crono del pool); al
               llegar a cero el código se BLOQUEA y el flujo
               vuelve al paso 1 listo para pedir uno nuevo. EL
               MISMO slot viste los ERRORES del código en rojo. */
            '<form class="acceso-vista" id="vistaRecup2" hidden novalidate>' +
              '<div class="acceso-cabecera">' +
                '<h2 class="acceso-titulo titulo">' +
                  _esc_(rec.titulo2 || 'Código enviado') +
                '</h2>' +
                '<p class="acceso-subtitulo textoSecundario" id="recupNota">' +
                  _esc_(rec.nota2 || 'Enviamos un código de 6 dígitos a {correo}.') +
                '</p>' +
              '</div>' +
              '<div class="form-bloque">' +

                '<div class="form-field" id="fieldRecupCodigo">' +
                  '<input type="text" id="inputRecupCodigo" placeholder=" " class="form-input campoEditable" maxlength="6" inputmode="numeric" autocomplete="one-time-code">' +
                  '<label for="inputRecupCodigo" class="tituloCampo">' + _esc_(rec.codigo || 'Ingresar Código') + '</label>' +
                  /* EL SLOT DEL MENSAJE: verde con el
                     CRONÓMETRO, rojo con el error del código. */
                  '<div class="acceso-error" id="errorRecupCodigo"></div>' +
                '</div>' +

                '<button type="submit" class="form-submit botonPrimario" id="btnRecupVerificar" disabled>' +
                  '<span class="form-submit-spinner" aria-hidden="true"></span>' +
                  '<span class="form-submit-texto">' + _esc_(rec.verificar || 'Verificar código') + '</span>' +
                '</button>' +

                '<div class="acceso-enlace-fila">' +
                  _botonVolver_('btnVolver2') +
                '</div>' +

              '</div>' +
            '</form>' +

            /* ---------- RECUPERACIÓN · PASO 3 · la clave nueva.
               Aquí el usuario ya VERIFICÓ el código (está
               autenticado): la nota SÍ muestra la política — el
               MISMO texto del cambio obligatorio (cero texto
               nuevo). SIN checks. */
            '<form class="acceso-vista" id="vistaRecup3" hidden novalidate>' +
              '<div class="acceso-cabecera">' +
                '<h2 class="acceso-titulo titulo">' +
                  _esc_(rec.titulo3 || 'Nueva clave') +
                '</h2>' +
                '<p class="acceso-subtitulo textoSecundario">' +
                  _esc_(arranque.cambioNota || '') +
                '</p>' +
              '</div>' +
              '<div class="form-bloque">' +

                '<div class="form-field" id="fieldRecupClave">' +
                  '<input type="password" id="inputRecupClave" placeholder=" " class="form-input campoEditable con-ojo" maxlength="64" autocomplete="new-password">' +
                  '<label for="inputRecupClave" class="tituloCampo">' + _esc_(rec.nuevaClave || 'Nueva clave') + '</label>' +
                  '<button type="button" class="ojito" id="ojitoRecup" data-glifo="ojo" aria-label="' + _esc_(arranque.ojo || 'Mostrar la clave mientras se mantiene presionado') + '"></button>' +
                  /* EL SLOT DEL MENSAJE: espacio reservado. */
                  '<div class="acceso-error" id="errorRecupClave"></div>' +
                '</div>' +

                '<button type="submit" class="form-submit botonPrimario" id="btnRecupGuardar" disabled>' +
                  '<span class="form-submit-spinner" aria-hidden="true"></span>' +
                  '<span class="form-submit-texto">' + _esc_(rec.guardar || 'Guardar clave') + '</span>' +
                  '<span class="form-submit-check" data-glifo="check" aria-hidden="true" hidden></span>' +
                '</button>' +

                '<div class="acceso-enlace-fila">' +
                  _botonVolver_('btnVolver3') +
                '</div>' +

              '</div>' +
            '</form>' +

            /* ---------- VISTA CAMBIO · clave nueva del primer
               ingreso ---------- */
            /* La MISMA tarjeta, OTRO contenido. La nota SÍ
               muestra la política: el usuario ya está
               autenticado con la frase temporal. El token
               restringido viaja desde memoria. */
            '<form class="acceso-vista" id="vistaCambio" hidden novalidate>' +
              '<div class="acceso-cabecera">' +
                '<h2 class="acceso-titulo titulo">' +
                  _esc_(arranque.cambioTitulo || 'Crea tu clave nueva') +
                '</h2>' +
                '<p class="acceso-subtitulo textoSecundario">' +
                  _esc_(arranque.cambioNota || '') +
                '</p>' +
              '</div>' +
              '<div class="form-bloque">' +

                '<div class="form-field" id="fieldCambioClave">' +
                  '<input type="password" id="inputCambioClave" placeholder=" " class="form-input campoEditable con-ojo" maxlength="64" autocomplete="new-password">' +
                  '<label for="inputCambioClave" class="tituloCampo">' + _esc_(arranque.clave || 'Clave') + '</label>' +
                  '<button type="button" class="ojito" id="ojitoCambio" data-glifo="ojo" aria-label="' + _esc_(arranque.ojo || 'Mostrar la clave mientras se mantiene presionado') + '"></button>' +
                  /* EL SLOT DEL MENSAJE: espacio reservado. */
                  '<div class="acceso-error" id="errorCambioClave"></div>' +
                '</div>' +

                '<button type="submit" class="form-submit botonPrimario" id="btnCambioGuardar" disabled>' +
                  '<span class="form-submit-spinner" aria-hidden="true"></span>' +
                  '<span class="form-submit-texto">' + _esc_(arranque.cambioGuardar || 'Guardar clave') + '</span>' +
                  '<span class="form-submit-check" data-glifo="check" aria-hidden="true" hidden></span>' +
                '</button>' +

              '</div>' +
            '</form>' +

          '</div>' +

          /* EL PIE · legales + crédito — un HIJO del contenedor
             (fuera de la etiqueta footer y del posicionamiento
             absoluto — Safari lo tapaba; en el flujo, empujado al
             piso del lienzo, nunca queda tapado). */
          _pieHTML_() +

        '</div>';

      if (typeof window.pintarGlifos === 'function') window.pintarGlifos(area);
      _engancharEstatica_();
      enganchar();
    }

    /* ============================================================
       ENGANCHES · un solo pase para las cinco vistas + footer.
       ============================================================ */
    function enganchar() {
      var area = document.getElementById('pantallaArea');
      if (!area) return;

      el = {
        vistaAcceso: area.querySelector('#vistaAcceso'),
        fCorreo:  area.querySelector('#fieldAccesoCorreo'),
        fClave:   area.querySelector('#fieldAccesoClave'),
        iCorreo:  area.querySelector('#inputAccesoCorreo'),
        iClave:   area.querySelector('#inputAccesoClave'),
        ojitoAcceso: area.querySelector('#ojitoAcceso'),
        btnEntrar:area.querySelector('#btnAccesoEntrar'),
        errorAcceso: area.querySelector('#errorAcceso'),
        errorRecCorreo: area.querySelector('#errorRecupCorreo'),
        errorRecCodigo: area.querySelector('#errorRecupCodigo'),
        errorRecClave:  area.querySelector('#errorRecupClave'),
        errorCambio:    area.querySelector('#errorCambioClave'),
        btnRecuperar: area.querySelector('#btnRecuperar'),
        vistaRecup1: area.querySelector('#vistaRecup1'),
        fRecCorreo:  area.querySelector('#fieldRecupCorreo'),
        iRecCorreo:  area.querySelector('#inputRecupCorreo'),
        btnRecEnviar:area.querySelector('#btnRecupEnviar'),
        btnVolver1:  area.querySelector('#btnVolver1'),
        vistaRecup2: area.querySelector('#vistaRecup2'),
        fRecCodigo:  area.querySelector('#fieldRecupCodigo'),
        iRecCodigo:  area.querySelector('#inputRecupCodigo'),
        btnRecVerificar: area.querySelector('#btnRecupVerificar'),
        btnVolver2:  area.querySelector('#btnVolver2'),
        vistaRecup3: area.querySelector('#vistaRecup3'),
        recupNota:   area.querySelector('#recupNota'),
        fRecClave:   area.querySelector('#fieldRecupClave'),
        iRecClave:   area.querySelector('#inputRecupClave'),
        ojitoRecup:  area.querySelector('#ojitoRecup'),
        btnRecGuardar: area.querySelector('#btnRecupGuardar'),
        btnVolver3:  area.querySelector('#btnVolver3'),
        vistaCambio: area.querySelector('#vistaCambio'),
        fCambio:  area.querySelector('#fieldCambioClave'),
        iCambio:  area.querySelector('#inputCambioClave'),
        ojitoCambio: area.querySelector('#ojitoCambio'),
        btnGuardar: area.querySelector('#btnCambioGuardar'),
        legalPrivacidad: area.querySelector('#legalPrivacidad'),
        legalTerminos: area.querySelector('#legalTerminos')
      };

      /* La letra del campo habla por estados: .activo cuando
         vive escrito (el CSS de Login_CSS viste los colores del
         Core). Los errores viajan en el SLOT bajo su campo
         (.acceso-error — espacio reservado). */
      var vigiar = function (input, field, extra) {
        input.addEventListener('input', function () {
          field.classList.toggle('activo', !!String(input.value || '').trim());
          if (extra) extra();
        });
      };

      /* ---------- ACCESO ---------- */
      /* LA PUERTA: cada tecla del CORREO abre o cierra la CLAVE;
         nace cerrada (correo vacío). Cada tecla reevalúa TAMBIÉN
         EL GOBIERNO del botón Entrar (_puertaEntrar_). */
      vigiar(el.iCorreo, el.fCorreo, function () {
        _puertaClave_();
        _puertaEntrar_();
      });
      vigiar(el.iClave, el.fClave, function () {
        _puertaEntrar_();
      });
      _engancharOjito_(el.ojitoAcceso, el.iClave);
      _puertaClave_();   /* estado inicial: correo vacío → CERRADA */
      _puertaEntrar_();  /* estado inicial: botón INACTIVO */

      el.vistaAcceso.addEventListener('submit', function (e) {
        e.preventDefault();
        iniciarSesion();
      });

      /* EL ENLACE DE RECUPERACIÓN: abre el paso 1 dentro de la
         tarjeta; el correo ya escrito en el login viaja
         prellenado. */
      el.btnRecuperar.addEventListener('click', function () {
        el.iRecCorreo.value = String(el.iCorreo.value || '').trim();
        el.fRecCorreo.classList.toggle('activo', !!el.iRecCorreo.value);
        _puertaRecEnviar_();
        mostrarVista('vistaRecup1');
        try { el.iRecCorreo.focus(); } catch (_) {}
      });

      /* ---------- RECUPERACIÓN · PASO 1 ---------- */
      vigiar(el.iRecCorreo, el.fRecCorreo, function () {
        _puertaRecEnviar_();
      });
      _puertaRecEnviar_();  /* estado inicial: botón INACTIVO */

      el.vistaRecup1.addEventListener('submit', function (e) {
        e.preventDefault();
        recupSolicitar();
      });

      el.btnVolver1.addEventListener('click', function () {
        mostrarVista('vistaAcceso');
        _puertaEntrar_();
      });

      /* ---------- RECUPERACIÓN · PASO 2 ---------- */
      vigiar(el.iRecCodigo, el.fRecCodigo, function () {
        _puertaRecVerificar_();
      });
      _puertaRecVerificar_();  /* estado inicial: botón INACTIVO */

      el.vistaRecup2.addEventListener('submit', function (e) {
        e.preventDefault();
        recupVerificar();
      });

      el.btnVolver2.addEventListener('click', function () {
        mostrarVista('vistaAcceso');
        _puertaEntrar_();
      });

      /* ---------- RECUPERACIÓN · PASO 3 ---------- */
      vigiar(el.iRecClave, el.fRecClave, function () {
        _puertaRecGuardar_();
      });
      _engancharOjito_(el.ojitoRecup, el.iRecClave);
      _puertaRecGuardar_();  /* estado inicial: botón INACTIVO */

      el.vistaRecup3.addEventListener('submit', function (e) {
        e.preventDefault();
        recupGuardar();
      });

      el.btnVolver3.addEventListener('click', function () {
        mostrarVista('vistaAcceso');
        _puertaEntrar_();
      });

      /* ---------- CAMBIO OBLIGATORIO ---------- */
      vigiar(el.iCambio, el.fCambio, function () {
        _puertaGuardar_();
      });
      _engancharOjito_(el.ojitoCambio, el.iCambio);
      _puertaGuardar_();  /* estado inicial: botón INACTIVO */

      el.vistaCambio.addEventListener('submit', function (e) {
        e.preventDefault();
        cambiarClavePrimera();
      });

      /* ---------- FOOTER · LOS LEGALES ---------- */
      /* Privacidad y Términos abren el SHEET LEGAL PROPIO del
         login (.acceso-sheet-* — Login_CSS), siempre disponible:
         el login no monta el esqueleto del menú. */
      if (el.legalPrivacidad) {
        el.legalPrivacidad.addEventListener('click', function () {
          _abrirLegal_('privacidad');
        });
      }
      if (el.legalTerminos) {
        el.legalTerminos.addEventListener('click', function () {
          _abrirLegal_('terminos');
        });
      }
    }

    /* El correo pasa por el MISMO validador del backend
       (validarEmail de Seguridad.gs — vive en el módulo
       centralizado Validaciones_Script). */
    function _correoValido_(correo) {
      return !!(window.Validaciones && window.Validaciones.email(correo));
    }

    /* LA PUERTA DE LA CLAVE: el campo CLAVE está INACTIVO hasta
       que el CORREO es válido — si y solo si. Si el correo
       vuelve a invalidarse, la puerta se cierra (el campo
       conserva lo escrito). El OJITO acompaña a la puerta:
       inactivo mientras esté cerrada. */
    function _puertaClave_() {
      if (!el.iClave || !el.ojitoAcceso) return;
      var abierta = _correoValido_(String(el.iCorreo.value || '').trim());
      el.iClave.disabled = !abierta;
      el.ojitoAcceso.disabled = !abierta;
    }

    /* EL GOBIERNO DEL BOTÓN ENTRAR: nace INACTIVO y despierta
       con correo válido + puerta abierta + frase escrita. Es TODO
       lo que la pantalla revela; la política (12–64) la exige el
       backend y al fallo responde EL MISMO aviso genérico. Vive a
       nivel del módulo: las teclas lo llaman y los retornos de
       error lo REEVALÚAN. */
    function _puertaEntrar_() {
      if (!el.btnEntrar || !el.iClave) return;
      el.btnEntrar.disabled = !(_correoValido_(el.iCorreo.value) &&
                                !el.iClave.disabled &&
                                String(el.iClave.value || '').length > 0);
    }

    /* LAS PUERTAS DE LA RECUPERACIÓN: botones INACTIVOS hasta
       que su dato pasa (correo válido · código de 6 dígitos ·
       frase que pasa la política — aquí el usuario ya verificó
       el código, así que la política se evalúa en vivo con el
       validador central). */
    function _puertaRecEnviar_() {
      if (!el.btnRecEnviar || !el.iRecCorreo) return;
      el.btnRecEnviar.disabled = !(
        !recupEnCurso && _correoValido_(String(el.iRecCorreo.value || '').trim()));
    }

    function _puertaRecVerificar_() {
      if (!el.btnRecVerificar || !el.iRecCodigo) return;
      el.btnRecVerificar.disabled = !(
        !recupEnCurso && /^\d{6}$/.test(String(el.iRecCodigo.value || '').trim()));
    }

    function _puertaRecGuardar_() {
      if (!el.btnRecGuardar || !el.iRecClave) return;
      var ok = false;
      if (recupCorreo && !recupEnCurso) {
        ok = !!window.Validaciones.validarClaveNueva(
          el.iRecClave.value, recupCorreo).ok;
      }
      el.btnRecGuardar.disabled = !ok;
    }

    /* EL GOBIERNO DEL BOTÓN GUARDAR (vista cambio): el usuario
       ya está autenticado — aquí la política se evalúa en vivo
       (mínimo 12 · no trivial · no igual al correo · no
       prohibida) con el validador central. El botón nace
       INACTIVO y despierta cuando la frase pasa. */
    function _puertaGuardar_() {
      if (!el.btnGuardar || !el.iCambio) return;
      var ok = false;
      if (tokenPrimer) {
        var res = window.Validaciones.validarClaveNueva(
          el.iCambio.value, correoPrimer);
        ok = !!res.ok;
      }
      el.btnGuardar.disabled = !ok;
    }

    /* LA LIMPIEZA DEL ACCESO: los errores del ACCESO se pintan
       bajo el campo clave; al cerrar/reintentar, la limpieza
       vacía el texto, los campos y las puertas. */
    function _limpiarAcceso_() {
      if (!el.iCorreo || !el.iClave) return;
      _apagarErrorAcceso_();   /* el aviso y su temporizador mueren */
      el.iCorreo.value = '';
      el.iClave.value  = '';
      el.fCorreo.classList.remove('activo');
      el.fClave.classList.remove('activo');
      if (el.errorAcceso) {
        el.errorAcceso.textContent = '';
        el.errorAcceso.classList.remove('visible', 'avisoVerde');
      }
      _puertaClave_();      /* puerta cerrada + ojito apagado */
      _puertaEntrar_();     /* botón INACTIVO de nuevo */
      try { el.iCorreo.focus(); } catch (_) {}
    }

    /* EL CANAL DE ERROR DEL ACCESO: el texto se pinta BAJO EL
       CAMPO CLAVE (rojo #dc2626 — CSS .acceso-error) y el
       ESPACIO vive SIEMPRE reservado: el mensaje solo se
       muestra y se oculta dentro (opacidad) — la pantalla no
       salta. La píldora .avisoError no vive en el login: TODO
       aviso de la pantalla de acceso vive en el slot de su
       campo. */
    var timerError = null;

    /* EL CANAL DE ERROR DEL ACCESO: el texto pinta DENTRO del
       campo clave, pegado al borde inferior del campo. Vive
       visible el TIEMPO del pool (arranque.tiempoError,
       4 s por defecto) y al desaparecer LIMPIA correo y clave y
       devuelve el foco al correo. Solo limpia si el usuario
       sigue en la vista del acceso. */
    function _apagarErrorAcceso_() {
      if (timerError) { clearTimeout(timerError); timerError = null; }
      if (el && el.errorAcceso) {
        el.errorAcceso.classList.remove('visible', 'avisoVerde');
        el.errorAcceso.textContent = '';
      }
    }

    function _errorAcceso_(texto) {
      if (!el.errorAcceso || !texto) return;
      if (timerError) { clearTimeout(timerError); timerError = null; }

      el.errorAcceso.classList.remove('visible', 'avisoVerde');
      el.errorAcceso.textContent = String(texto);
      /* Un frame con el aviso en pantalla antes de encender la
         opacidad: la transición de entrada corre siempre. */
      requestAnimationFrame(function () {
        if (el.errorAcceso) el.errorAcceso.classList.add('visible');
      });

      var ms = parseInt(_arranque_().tiempoError, 10);
      if (!isFinite(ms) || ms <= 0) ms = 4000;
      timerError = setTimeout(function () {
        timerError = null;
        /* LA SALIDA: desvanecer (CSS .visible → 0) y al acabar,
           limpiar los campos y devolver el foco al correo. */
        if (el.errorAcceso) el.errorAcceso.classList.remove('visible');
        setTimeout(function () {
          _apagarErrorAcceso_();
          if (el.vistaAcceso && el.vistaAcceso.hidden) return;
          if (el.iCorreo) {
            el.iCorreo.value = '';
            el.fCorreo.classList.remove('activo');
          }
          if (el.iClave) {
            el.iClave.value = '';
            el.fClave.classList.remove('activo');
          }
          _puertaClave_();
          _puertaEntrar_();
          try { el.iCorreo.focus(); } catch (_) {}
        }, 320);
      }, ms);
    }

    /* EL VERDE DEL ÉXITO: la clave actualizada por la
       recuperación se anuncia en el MISMO slot del acceso
       (#errorAcceso) en verde — mismo espacio reservado, cero
       salto. NO limpia campos ni roba el foco: solo se apaga a
       su tiempo. */
    function _exitoAcceso_(texto) {
      if (!el.errorAcceso || !texto) return;
      if (timerError) { clearTimeout(timerError); timerError = null; }

      el.errorAcceso.classList.remove('visible', 'avisoVerde');
      el.errorAcceso.textContent = String(texto);
      el.errorAcceso.classList.add('avisoVerde');
      requestAnimationFrame(function () {
        if (el.errorAcceso) el.errorAcceso.classList.add('visible');
      });

      var ms = parseInt(_arranque_().tiempoError, 10);
      if (!isFinite(ms) || ms <= 0) ms = 4000;
      timerError = setTimeout(function () {
        timerError = null;
        if (el.errorAcceso) el.errorAcceso.classList.remove('visible');
        setTimeout(_apagarErrorAcceso_, 320);
      }, ms);
    }

    /* EL CANAL DE MENSAJE DE CADA CAMPO: el espacio debajo del
       campo vive SIEMPRE reservado. Cada slot (.acceso-error,
       alto reservado)
       muestra su texto con opacidad y lo apaga a su tiempo —
       la pantalla NO salta. La recuperación y el cambio
       obligatorio visten SU slot: correo (paso 1), código
       (paso 2 — compartido con el cronómetro verde), clave
       nueva (paso 3) y clave del cambio obligatorio. */
    function _avisoEn_(slot, texto, verde) {
      if (!slot || !texto) return;
      if (slot._timerAviso) { clearTimeout(slot._timerAviso); slot._timerAviso = null; }
      slot.classList.remove('visible', 'avisoVerde');
      slot.textContent = String(texto);
      if (verde) slot.classList.add('avisoVerde');
      requestAnimationFrame(function () {
        slot.classList.add('visible');
      });
      var ms = parseInt(_arranque_().tiempoError, 10);
      if (!isFinite(ms) || ms <= 0) ms = 4000;
      slot._timerAviso = setTimeout(function () {
        slot._timerAviso = null;
        slot.classList.remove('visible');
        setTimeout(function () {
          if (slot._timerAviso) return;
          slot.textContent = '';
          slot.classList.remove('avisoVerde');
        }, 320);
      }, ms);
    }

    /* ============================================================
       EL CRONÓMETRO DEL OTP: el código
       vive 10 minutos — el TTL del motor (OTPMAIL_TTL_SEG,
       03 OTP.gs) — y la pantalla LO CUENTA en VERDE bajo el
       campo (#errorRecupCodigo, formato mm:ss, texto crono del
       pool). Al llegar a cero el código queda BLOQUEADO y el
       flujo vuelve al PASO 1 con el correo conservado, listo
       para Solicitar código de nuevo. El MISMO slot viste los
       ERRORES del código en rojo por su tiempo y luego devuelve
       el verde con lo que queda.
       ============================================================ */
    var CRONO_SEGUNDOS = 600;   /* 10 minutos · el TTL del motor */
    var cronoTimer = null;
    var cronoErrorTimer = null;
    var cronoRestante = 0;
    var cronoErrorVivo = false;

    function _cronoPintar_(primera) {
      var slot = el.errorRecCodigo;
      if (!slot || cronoRestante <= 0) return;
      var m = Math.floor(cronoRestante / 60);
      var s = cronoRestante % 60;
      var reloj = (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
      var texto = String(_rec_().crono || 'El código expira en {tiempo}')
                    .replace('{tiempo}', reloj);
      if (!primera) {
        /* Segundo a segundo: SOLO el texto cambia — las clases
           no se tocan (cero parpadeo). */
        slot.textContent = texto;
        return;
      }
      slot.classList.remove('visible', 'avisoVerde');
      slot.textContent = texto;
      slot.classList.add('avisoVerde');
      requestAnimationFrame(function () {
        slot.classList.add('visible');
      });
    }

    /* El error del código: rojo por su tiempo y luego el verde
       regresa con lo que queda (si el código sigue vivo). */
    function _cronoError_(texto) {
      var slot = el.errorRecCodigo;
      if (!slot || !texto) return;
      if (cronoErrorTimer) { clearTimeout(cronoErrorTimer); cronoErrorTimer = null; }
      cronoErrorVivo = true;
      slot.classList.remove('visible', 'avisoVerde');
      slot.textContent = String(texto);
      requestAnimationFrame(function () {
        slot.classList.add('visible');
      });
      var ms = parseInt(_arranque_().tiempoError, 10);
      if (!isFinite(ms) || ms <= 0) ms = 4000;
      cronoErrorTimer = setTimeout(function () {
        cronoErrorTimer = null;
        cronoErrorVivo = false;
        if (cronoRestante > 0) {
          _cronoPintar_(true);
        } else {
          slot.classList.remove('visible');
        }
      }, ms);
    }

    function _cronoApagar_() {
      if (cronoTimer) { clearInterval(cronoTimer); cronoTimer = null; }
      if (cronoErrorTimer) { clearTimeout(cronoErrorTimer); cronoErrorTimer = null; }
      cronoRestante = 0;
      cronoErrorVivo = false;
      if (el && el.errorRecCodigo) {
        el.errorRecCodigo.classList.remove('visible', 'avisoVerde');
        el.errorRecCodigo.textContent = '';
      }
    }

    /* EL CERO: el código se BLOQUEA — el conteo desaparece, el
       campo se limpia y el paso 1 queda listo para pedir otro
       (correo conservado, botón Solicitar código despierto). */
    function _cronoExpirar_() {
      _cronoApagar_();
      if (el.iRecCodigo) el.iRecCodigo.value = '';
      if (el.fRecCodigo) el.fRecCodigo.classList.remove('activo');
      _puertaRecVerificar_();
      mostrarVista('vistaRecup1');
      _puertaRecEnviar_();
    }

    function _cronoIniciar_() {
      _cronoApagar_();
      cronoRestante = CRONO_SEGUNDOS;
      _cronoPintar_(true);
      cronoTimer = setInterval(function () {
        cronoRestante--;
        if (cronoRestante <= 0) { _cronoExpirar_(); return; }
        if (!cronoErrorVivo) _cronoPintar_(false);
      }, 1000);
    }
    function _claves_() {
      return (window.SISTEMA && window.SISTEMA.claves) || {};
    }
    function _arranque_() {
      return (window.SISTEMA && window.SISTEMA.arranque) || {};
    }
    function _rec_() {
      return _arranque_().recuperar || {};
    }

    /* ============================================================
       EL LOGIN · correo + frase → iniciarSesion. El backend
       verifica (02 Datos.gs): el fallo es SIEMPRE el mismo aviso
       genérico; el éxito trae O el TOKEN LIGADO (sesión) O el
       TOKEN RESTRINGIDO del primer ingreso (primerLogin) y la
       identidad.
       ============================================================ */
    function iniciarSesion() {
      if (accesoEnCurso) return;
      var correo = String(el.iCorreo.value || '').trim();
      var clave  = String(el.iClave.value || '');

      /* El botón solo despierta con datos presentes (correo +
         frase + puerta abierta); si igual llegara un submit
         raro, muere aquí sin texto suelto. */
      if (!_correoValido_(correo) || !clave) return;

      accesoEnCurso = true;
      _ciclo_(el.btnEntrar, true);

      var inicioRed = performance.now();
      postBackend('iniciarSesion', { correo: correo, clave: clave })
        .then(function (data) {
          /* EL RELOJ (orden del dueño R35): tiempo de red + el
             desglose del servidor (lecturaMs/hashMs/totalMs) a la
             consola del campo — la optimización se decide con
             números, no con suposiciones. */
          console.info('[login] red ' +
            Math.round(performance.now() - inicioRed) + 'ms · servidor ' +
            JSON.stringify((data && data.tiempos) || {}));

          var p = (data && data.partner) || {};
          if (!data || !data.token || !p.id) {
            throw new Error('ACCESO_INVALIDO');
          }

          /* PRIMERLOGIN=TRUE (el cambio obligatorio): el backend
             trae el TOKEN RESTRINGIDO — la app abre la vista del
             cambio DENTRO de la misma tarjeta. El token vive SOLO
             en memoria; la sesión NO abre aún. */
          if (data.primerLogin) {
            accesoEnCurso = false;
            _ciclo_(el.btnEntrar, false);
            tokenPrimer  = String(data.token || '');
            correoPrimer = correo;
            if (!tokenPrimer) throw new Error('ACCESO_INVALIDO');

            el.iCambio.value = '';
            el.fCambio.classList.remove('activo');
            _puertaGuardar_();
            _limpiarAcceso_();
            mostrarVista('vistaCambio');
            try { el.iCambio.focus(); } catch (_) {}
            return;
          }

          /* EL ÉXITO SE VISTE (orden del dueño R35): la sesión
             se guarda YA (local, instantáneo — si el usuario
             cierra durante la pausa, ya quedó dentro); el botón
             viste el VERDE del sistema (.exito) con el check y
             «Usuario verificado», la pausa deja VER el momento
             feliz y el lienzo abre. El texto «Entrar» vuelve
             solo: pintarAcceso repinta la vista. */
          window.Partner.guardarSesion(data);
          _exitoBoton_(el.btnEntrar);
          var texto = el.btnEntrar.querySelector('.form-submit-texto');
          if (texto) {
            texto.textContent = _arranque_().usuarioVerificado || 'Usuario verificado';
          }
          setTimeout(function () {
            accesoEnCurso = false;
            window.Partner.abrirEsqueleto();
          }, PAUSA_VERDE_MS);
        })
        .catch(function (err) {
          accesoEnCurso = false;
          console.info('[login] red ' +
            Math.round(performance.now() - inicioRed) + 'ms · falló');
          _ciclo_(el.btnEntrar, false);
          _puertaEntrar_();   /* el botón vuelve si la puerta sigue abierta */

          var arranque = _arranque_();
          var msg = String((err && err.message) || '');

          /* UN SOLO aviso para TODO fallo del acceso que llegó al
             backend (correo inexistente, frase mala, cuenta
             bloqueada, tope de ritmo y falla interna del
             servidor suenan IGUAL) — pintado DENTRO DEL CAMPO
             CLAVE, texto del pool: «Correo o clave inválida».
             Solo el corte de TRANSPORTE real (HTML en vez de
             JSON, HTTP raro, sin URL) dice «No se pudo
             conectar»; el corte del timeout dice «El servidor
             tardó demasiado». El aviso vive su TIEMPO (pool
             tiempoError) y al desaparecer limpia correo y clave
             y devuelve el foco al correo (_errorAcceso_). */
          if (msg === 'TIMEOUT') {
            /* El corte del timeout NO es culpa de la red del
               usuario — el servidor tardó. Texto honesto propio. */
            _errorAcceso_(arranque.accesoTardanza || 'El servidor tardó demasiado');
          } else if (msg === 'RESPUESTA_NO_JSON' || /^HTTP_/.test(msg) ||
                     msg === 'SIN_URL_EXEC') {
            _errorAcceso_(arranque.accesoRed || 'No se pudo conectar');
          } else {
            _errorAcceso_(arranque.accesoInvalido || 'Correo o clave inválida');
          }
        });
    }

    /* ============================================================
       RECUPERACIÓN · PASO 1 · pedir el código al correo
       registrado. Respuesta NEUTRA del backend (sin pistas de
       reconocimiento): el éxito solo abre el paso 2. SIN
       CRONÓMETRO (regla vigente): la respuesta no trae ttl.
       ============================================================ */
    function recupSolicitar() {
      if (recupEnCurso) return;
      var rec = _rec_();

      recupCorreo = String(el.iRecCorreo.value || '').trim().toLowerCase();
      if (!_correoValido_(recupCorreo)) {
        /* El aviso vive DEBAJO DEL CAMPO CORREO (slot
           reservado). */
        _avisoEn_(el.errorRecCorreo, rec.errCorreo || 'Escribe un correo válido.');
        return;
      }

      recupEnCurso = true;
      _ciclo_(el.btnRecEnviar, true);

      postBackend('recuperarClaveSolicitar', { correo: recupCorreo })
        .then(function (data) {
          recupEnCurso = false;
          _ciclo_(el.btnRecEnviar, false);

          /* El paso 2 habla del correo al que viajó el código. */
          if (el.recupNota) {
            el.recupNota.textContent =
              String(rec.nota2 || 'Enviamos un código de 6 dígitos a {correo}.')
                .replace('{correo}', recupCorreo);
          }

          el.iRecCodigo.value = '';
          el.fRecCodigo.classList.remove('activo');
          _puertaRecVerificar_();
          mostrarVista('vistaRecup2');
          /* EL CRONÓMETRO arranca: 10 minutos contados en
             verde bajo el campo; al llegar a cero el código se
             bloquea y el flujo vuelve al paso 1. */
          _cronoIniciar_();
          try { el.iRecCodigo.focus(); } catch (_) {}
        })
        .catch(function (err) {
          recupEnCurso = false;
          _ciclo_(el.btnRecEnviar, false);
          _puertaRecEnviar_();
          /* El aviso vive DEBAJO DEL CAMPO CORREO. */
          _avisoEn_(el.errorRecCorreo, _errorRecup_(err));
        });
    }

    /* PASO 2 · verificar el código. El éxito abre el paso 3. Un
       código MUERTO (expiró o agotó sus 5 intentos) regresa al
       paso 1 con el correo conservado — listo para pedir otro. */
    function recupVerificar() {
      if (recupEnCurso) return;
      var rec = _rec_();
      var codigo = String(el.iRecCodigo.value || '').trim();
      if (!/^\d{6}$/.test(codigo)) {
        /* El aviso vive DEBAJO DEL CAMPO OTP (rojo, su
           tiempo; el verde del cronómetro regresa después). */
        _cronoError_(rec.errCodigoVacio || 'Escribe el código de 6 dígitos.');
        return;
      }

      recupEnCurso = true;
      _ciclo_(el.btnRecVerificar, true);

      postBackend('recuperarClaveVerificar', { correo: recupCorreo, codigo: codigo })
        .then(function (data) {
          recupEnCurso = false;
          _ciclo_(el.btnRecVerificar, false);

          el.iRecClave.value = '';
          el.fRecClave.classList.remove('activo');
          _puertaRecGuardar_();
          mostrarVista('vistaRecup3');
          try { el.iRecClave.focus(); } catch (_) {}
        })
        .catch(function (err) {
          recupEnCurso = false;
          _ciclo_(el.btnRecVerificar, false);

          var msg = String((err && err.message) || '');
          if (msg === 'OTP_EXPIRADO' || msg === 'OTP_INTENTOS_AGOTADOS') {
            /* El código MURIÓ: el cronómetro muere, el paso 1
               queda listo para pedir otro — correo conservado,
               botón Solicitar código despierto y el aviso DEBAJO
               DEL CAMPO CORREO. */
            _cronoApagar_();
            mostrarVista('vistaRecup1');
            _puertaRecEnviar_();
            _avisoEn_(el.errorRecCorreo, _errorRecup_(err));
            return;
          }
          /* El código sigue vivo: el error vive DEBAJO DEL CAMPO
             OTP (rojo, su tiempo) y el verde regresa con lo que
             queda. */
          _cronoError_(_errorRecup_(err));
        });
    }

    /* PASO 3 · la clave nueva. La política se evalúa AQUÍ (el
       usuario está autenticado por OTP — el SLOT bajo el campo
       le dice qué falta, con el POOL ÚNICO de avisos) y
       OTRA vez el backend (espejo exacto). El éxito AVISA EN
       VERDE bajo el campo clave del acceso (mismo slot
       reservado), limpia el
       flujo y regresa al ACCESO para entrar con la clave nueva.
       El backend apaga PRIMERLOGIN y deja el acceso limpio de
       bloqueos. */
    function recupGuardar() {
      if (recupEnCurso) return;
      var rec = _rec_();

      var res = window.Validaciones.validarClaveNueva(
        el.iRecClave.value, recupCorreo);
      if (!res.ok) {
        /* El aviso vive DEBAJO DEL CAMPO CLAVE NUEVA. */
        _avisoEn_(el.errorRecClave,
          window.Validaciones.mensajeClave(res, _claves_()));
        return;
      }

      recupEnCurso = true;
      _ciclo_(el.btnRecGuardar, true);

      postBackend('recuperarClaveGuardar', { correo: recupCorreo, claveNueva: res.valor })
        .then(function (data) {
          recupEnCurso = false;
          _exitoBoton_(el.btnRecGuardar);

          setTimeout(function () {
            _ciclo_(el.btnRecGuardar, false);
            recupCorreo = '';

            /* El flujo muere limpio: campos vacíos y de vuelta
               al ACCESO. El éxito se anuncia en VERDE bajo el
               campo clave del acceso (mismo slot reservado). */
            el.iRecCorreo.value = '';
            el.fRecCorreo.classList.remove('activo');
            el.iRecCodigo.value = '';
            el.fRecCodigo.classList.remove('activo');
            el.iRecClave.value = '';
            el.fRecClave.classList.remove('activo');
            _puertaRecEnviar_();
            _puertaRecVerificar_();
            _puertaRecGuardar_();
            mostrarVista('vistaAcceso');
            _limpiarAcceso_();
            _exitoAcceso_(rec.exito ||
              'Tu clave fue actualizada. Entra con tu clave nueva.');
          }, 1100);
        })
        .catch(function (err) {
          recupEnCurso = false;
          _ciclo_(el.btnRecGuardar, false);
          _puertaRecGuardar_();   /* el botón vuelve si la frase sigue pasando */
          /* El aviso vive DEBAJO DEL CAMPO CLAVE NUEVA. */
          _avisoEn_(el.errorRecClave, _errorRecup_(err));
        });
    }

    /* Los errores de la RECUPERACIÓN: los textos salen del POOL
       ÚNICO SISTEMA.claves (el mismo que pinta el Perfil — cero
       duplicado) y del pool propio del flujo
       (SISTEMA.arranque.recuperar). */
    function _errorRecup_(err) {
      var msg = String((err && err.message) || '');
      var arranque = _arranque_();
      var rec = _rec_();
      var claves = _claves_();

      if (msg === 'CORREO_INVALIDO')           return rec.errCorreo;
      if (msg === 'OTP_INVALIDO')              return rec.errCodigoFormato;
      if (msg === 'OTP_EXPIRADO')              return rec.errExpirado;
      if (msg === 'OTP_INCORRECTO')            return rec.errCodigo;
      if (msg === 'OTP_INTENTOS_AGOTADOS')     return rec.errIntentos;
      if (msg.indexOf('RATE_LIMIT') === 0)     return rec.errLimite;
      if (msg === 'CAMPO_VACIO:claveNueva')    return claves.errVacia;
      if (msg === 'CLAVE_DEBIL:longitud')      return claves.errCorta;
      if (msg === 'CLAVE_DEBIL:trivial')       return claves.errTrivial;
      if (msg.indexOf('CLAVE_DEBIL:') === 0) {
        return claves.errFalta
          ? String(claves.errFalta).replace('{regla}',
              window.Validaciones.textoRegla(
                msg.substring('CLAVE_DEBIL:'.length)))
          : 'Falta: ' + window.Validaciones.textoRegla(
              msg.substring('CLAVE_DEBIL:'.length));
      }
      if (msg === 'CLAVE_IGUAL_CORREO')        return claves.errIgualCorreo;
      if (msg === 'CLAVE_PROHIBIDA')           return claves.errProhibida;
      if (msg === 'LONGITUD_INVALIDA:claveNueva') return claves.errLarga;
      if (msg === 'SIN_VERIFICACION_OTP')      return rec.errExpirado;
      if (msg === 'SISTEMA_OCUPADO')           return claves.errOcupado;
      if (msg === 'TIMEOUT') {
        return arranque.accesoTardanza || 'El servidor tardó demasiado';
      }
      return arranque.accesoRed || 'No se pudo conectar';
    }

    /* ============================================================
       EL CAMBIO OBLIGATORIO · la frase definitiva del primer
       ingreso. La política se evalúa AQUÍ (el usuario está
       autenticado — el SLOT bajo el campo le dice qué falta, con
       el POOL ÚNICO de avisos) y OTRA vez el backend
       (espejo exacto). El POST corre con el TOKEN RESTRINGIDO;
       el éxito trae el TOKEN LIGADO y la sesión abre.
       ============================================================ */
    function cambiarClavePrimera() {
      if (cambioEnCurso || !tokenPrimer) return;

      var res = window.Validaciones.validarClaveNueva(
        el.iCambio.value, correoPrimer);
      if (!res.ok) {
        /* El aviso vive DEBAJO DEL CAMPO CLAVE del cambio. */
        _avisoEn_(el.errorCambio,
          window.Validaciones.mensajeClave(res, _claves_()));
        return;
      }

      cambioEnCurso = true;
      _ciclo_(el.btnGuardar, true);

      postBackend('cambiarClavePrimera', { claveNueva: res.valor })
        .then(function (data) {
          cambioEnCurso = false;
          _exitoBoton_(el.btnGuardar);

          var sesion = data;
          setTimeout(function () {
            _ciclo_(el.btnGuardar, false);
            tokenPrimer = '';
            correoPrimer = '';

            window.Partner.guardarSesion(sesion);
            window.Partner.abrirEsqueleto();
          }, 1100);
        })
        .catch(function (err) {
          cambioEnCurso = false;
          _ciclo_(el.btnGuardar, false);
          _puertaGuardar_();   /* el botón vuelve si la frase sigue pasando */
          /* El aviso vive bajo el campo de SU vista. Si el
             token restringido murió, _errorCambio_ devolvió el
             flujo al ACCESO — el aviso pinta en el slot del
             acceso (el slot del cambio ya no está en pantalla). */
          var msg = String((err && err.message) || '');
          if (msg === 'TOKEN_INVALIDO' || msg === 'SESION_SIN_PARTNER') {
            _errorAcceso_(_errorCambio_(err));
          } else {
            _avisoEn_(el.errorCambio, _errorCambio_(err));
          }
        });
    }

    /* Los errores del cambio obligatorio: el usuario está
       autenticado, así que AQUÍ SÍ se le dice qué falta — los
       textos salen del POOL ÚNICO SISTEMA.claves (el mismo que
       pinta el Perfil: cero duplicado). */
    function _errorCambio_(err) {
      var msg = String((err && err.message) || '');
      var arranque = _arranque_();
      var claves = _claves_();

      if (msg === 'CLAVE_DEBIL:longitud')      return claves.errCorta;
      if (msg === 'CLAVE_DEBIL:trivial')       return claves.errTrivial;
      if (msg.indexOf('CLAVE_DEBIL:') === 0) {
        return claves.errFalta
          ? String(claves.errFalta).replace('{regla}',
              window.Validaciones.textoRegla(
                msg.substring('CLAVE_DEBIL:'.length)))
          : 'Falta: ' + window.Validaciones.textoRegla(
              msg.substring('CLAVE_DEBIL:'.length));
      }
      if (msg === 'CLAVE_IGUAL_CORREO')        return claves.errIgualCorreo;
      if (msg === 'CLAVE_PROHIBIDA')           return claves.errProhibida;
      if (msg === 'LONGITUD_INVALIDA:claveNueva') return claves.errLarga;
      if (msg === 'CAMPO_VACIO:claveNueva')    return claves.errVacia;
      if (msg === 'SISTEMA_OCUPADO')           return claves.errOcupado;
      if (msg.indexOf('RATE_LIMIT') === 0)     return claves.errTope;
      if (msg === 'TOKEN_INVALIDO' || msg === 'SESION_SIN_PARTNER') {
        /* El token restringido murió (recarga, expiración): el
           flujo vuelve a empezar desde el acceso. */
        tokenPrimer = '';
        correoPrimer = '';
        mostrarVista('vistaAcceso');
        _limpiarAcceso_();
        return arranque.accesoInvalido || 'Correo o clave inválida';
      }
      if (msg === 'TIMEOUT') {
        return arranque.accesoTardanza || 'El servidor tardó demasiado';
      }
      /* ERROR_INTERNO no se explica — cae al genérico corto. */
      return arranque.accesoRed || 'No se pudo conectar';
    }

    /* ============================================================
       FIN DEL MODO LOGIN · la cabecera vuelve (footer, marca y
       menú de siempre) y LA FRANJA regresa al blanco azulado de
       la Partner (#ECF1FD). Lo llama
       window.Partner.abrirEsqueleto.
       ============================================================ */
    function finAcceso() {
      document.body.classList.remove('en-acceso');
      document.documentElement.classList.remove('en-acceso');
      /* El fondo del preloader terminó su servicio con el login:
         la app abre su mundo (#ECF1FD). */
      document.documentElement.classList.remove('preloader-activo');
      _tema_(TEMA_APP);
    }

    return {
      pintarAcceso: pintarAcceso,
      finAcceso:    finAcceso
    };

  })();

