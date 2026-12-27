  /* ============================================================
     LOGIN · pantalla de ACCESO + cambio obligatorio
     La pintura y el flujo viven AQUÍ (correcciones 12); la
     SESIÓN vive en window.Partner (Core_Script): el éxito del
     login le entrega el token ligado y él abre el esqueleto.
     ============================================================ */
  window.Login = (function () {

    var el = {};
    var accesoEnCurso = false;
    var cambioEnCurso = false;
    /* EL TOKEN RESTRINGIDO del primer ingreso (bandera primer):
       SOLO vive en memoria — nunca en sessionStorage ni
       localStorage. Si la app se recarga a mitad del cambio, el
       flujo vuelve a empezar desde el acceso. */
    var tokenPrimer = '';
    var correoPrimer = '';   /* el correo del flujo del cambio */

    function _esc_(texto) {
      return String(texto == null ? '' : texto)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    /* ============================================================
       EL TÍTULO · el wordmark .tituloApp del Core (Servy blanco
       sobre el azul del preloader + cola translúcida — Login_CSS
       v2.0 viste las mitades), pintado desde SISTEMA.identidad
       (cero texto duro). Misma partida que la cabecera:
       «Servy» + cola.
       ============================================================ */
    function _marcaTitulo_() {
      var identidad = (window.SISTEMA && window.SISTEMA.identidad) || {};
      var marca = String(identidad.nombreApp || 'ServyPartner');
      var idxCola  = marca.lastIndexOf('Partner');
      var idxCloud = marca.lastIndexOf('Cloud');

      var html = '<span class="tituloApp-servy">' +
        _esc_(marca.substring(0, idxCola > 0 ? idxCola : (idxCloud > 0 ? idxCloud : marca.length))) +
        '</span>';
      if (idxCola > 0) {
        html += '<span class="tituloApp-cola">' + _esc_(marca.substring(idxCola)) + '</span>';
      } else if (idxCola <= 0 && idxCloud > 0) {
        html += '<span class="tituloApp-cola">' + _esc_(marca.substring(idxCloud)) + '</span>';
      }
      return html;
    }

    /* ============================================================
       VISTAS · acceso · cambio obligatorio. Una sola visible
       (correcciones 23): misma tarjeta blanca, cambia el
       contenido según la pantalla y el proceso.
       ============================================================ */
    var VISTAS = ['vistaAcceso', 'vistaCambio'];

    function mostrarVista(id) {
      for (var i = 0; i < VISTAS.length; i++) {
        var v = document.getElementById(VISTAS[i]);
        if (v) v.hidden = (VISTAS[i] !== id);
      }
    }

    /* OJITO SOSTENIDO (orden del dueño, molde del Perfil):
       pointerdown muestra, soltar/salir/cancelar oculta. Sin
       toggle: ver mientras presionas. El long-press del móvil
       no abre menú ni selección. */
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
    }

    /* Ciclo del botón principal: .procesando con spinner →
       volver; el check de éxito lo usa el cambio obligatorio. */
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

    /* ============================================================
       PINTAR EL ACCESO · DOS CONTENEDORES sobre el azul del
       preloader (correcciones 23): contenedor 1 transparente con
       el wordmark al 20% + contenedor 2 TARJETA BLANCA desde el
       30% con la cabecera de cada vista y sus componentes. FUERA
       la cabecera (body.en-acceso — Login_CSS). Textos de
       SISTEMA.arranque — cero texto suelto.
       ============================================================ */
    function pintarAcceso() {
      var area = document.getElementById('pantallaArea');
      if (!area) return;

      /* El modo login se ENCIENDE aquí y lo apaga finAcceso()
         cuando la sesión abre: la cabecera no existe en un
         login (orden del dueño). */
      document.body.classList.add('en-acceso');

      var arranque = (window.SISTEMA && window.SISTEMA.arranque) || {};

      area.innerHTML =
        '<div class="acceso-wrap">' +

          /* EL CONTENEDOR 1 · el título AL 20% de la pantalla,
             FIJO (correcciones 16): el ancla es porcentual y NO
             depende del contenido — al alternar vistas NADA se
             re-centra y el título NO se mueve. SIN FONDO
             (correcciones 23): flota sobre el azul. */
          '<div class="acceso-marca tituloApp" id="accesoMarca" role="heading" aria-level="1">' +
            _marcaTitulo_() +
          '</div>' +

          '<div class="acceso-caja">' +

            /* ---------- VISTA ACCESO · correo + frase ----------
               LA CABECERA de la vista (correcciones 23):
               «Iniciar sesión» + subtítulo. SIN checks de fuerza
               (orden del dueño: no darle información al
               atacante — la política la exige el backend). */
            '<form class="acceso-vista" id="vistaAcceso" novalidate>' +
              '<div class="acceso-cabecera">' +
                '<h2 class="acceso-titulo titulo">' +
                  _esc_(arranque.tituloAcceso || 'Iniciar sesión') +
                '</h2>' +
                '<p class="acceso-subtitulo textoSecundario">' +
                  _esc_(arranque.subtituloAcceso || 'Ingresa tu correo y tu clave para continuar.') +
                '</p>' +
              '</div>' +
              '<div class="form-bloque">' +

                '<div class="form-field" id="fieldAccesoCorreo">' +
                  '<input type="email" id="inputAccesoCorreo" placeholder=" " class="form-input campoEditable" maxlength="100" autocomplete="email">' +
                  '<label for="inputAccesoCorreo" class="tituloCampo">' + _esc_(arranque.correo || 'Correo Electrónico') + '</label>' +
                '</div>' +

                /* LA CLAVE nace INACTIVA (correcciones 14): la
                   puerta la abre _puertaClave_() si y solo si el
                   correo es válido — el input nace disabled. */
                '<div class="form-field" id="fieldAccesoClave">' +
                  '<input type="password" id="inputAccesoClave" placeholder=" " class="form-input campoEditable con-ojo" maxlength="64" autocomplete="current-password" disabled>' +
                  '<label for="inputAccesoClave" class="tituloCampo">' + _esc_(arranque.clave || 'Clave') + '</label>' +
                  '<button type="button" class="ojito" id="ojitoAcceso" data-glifo="ojo" aria-label="' + _esc_(arranque.ojo || 'Mostrar la clave mientras se mantiene presionado') + '"></button>' +
                '</div>' +

                /* RECUPERACIÓN murió (correcciones 23): el enlace
                   avisa el REINICIO POR LA CENTRAL
                   (crearAccesoPartner) en la píldora. */
                '<div class="acceso-enlace-fila">' +
                  '<button type="button" class="enlacesOpciones" id="btnOlvidaste">' +
                    _esc_(arranque.olvidaste || '¿Olvidaste tu clave?') +
                  '</button>' +
                '</div>' +

                '<button type="submit" class="form-submit botonPrimario" id="btnAccesoEntrar" disabled>' +
                  '<span class="form-submit-spinner" aria-hidden="true"></span>' +
                  '<span class="form-submit-texto">' + _esc_(arranque.entrar || 'Entrar') + '</span>' +
                '</button>' +

              '</div>' +
            '</form>' +

            /* ---------- VISTA CAMBIO · clave nueva del primer
               ingreso (correcciones 23) ----------
               La MISMA tarjeta, OTRO contenido. La nota SÍ
               muestra la política: el usuario ya está
               autenticado con la frase temporal (aquí no hay
               atacante a ciegas — es el panel de su propia
               clave). El token restringido viaja desde memoria. */
            '<form class="acceso-vista" id="vistaCambio" hidden novalidate>' +
              '<div class="acceso-cabecera">' +
                '<h2 class="acceso-titulo titulo">' +
                  _esc_(arranque.cambioTitulo || 'Crea tu clave nueva') +
                '</h2>' +
                '<p class="acceso-subtitulo textoSecundario">' +
                  _esc_(arranque.cambioNota || 'Mínimo 12 caracteres. Puedes usar espacios y hacer una frase fácil de recordar.') +
                '</p>' +
              '</div>' +
              '<div class="form-bloque">' +

                '<div class="form-field" id="fieldCambioClave">' +
                  '<input type="password" id="inputCambioClave" placeholder=" " class="form-input campoEditable con-ojo" maxlength="64" autocomplete="new-password">' +
                  '<label for="inputCambioClave" class="tituloCampo">' + _esc_(arranque.clave || 'Clave') + '</label>' +
                  '<button type="button" class="ojito" id="ojitoCambio" data-glifo="ojo" aria-label="' + _esc_(arranque.ojo || 'Mostrar la clave mientras se mantiene presionado') + '"></button>' +
                '</div>' +

                '<button type="submit" class="form-submit botonPrimario" id="btnCambioGuardar" disabled>' +
                  '<span class="form-submit-spinner" aria-hidden="true"></span>' +
                  '<span class="form-submit-texto">' + _esc_(arranque.cambioGuardar || 'Guardar clave') + '</span>' +
                  '<span class="form-submit-check" data-glifo="check" aria-hidden="true" hidden></span>' +
                '</button>' +

              '</div>' +
            '</form>' +

          '</div>' +
        '</div>';

      if (typeof window.pintarGlifos === 'function') window.pintarGlifos(area);
      enganchar();
    }

    /* ============================================================
       ENGANCHES · un solo pase para las dos vistas.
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
        btnOlvidaste: area.querySelector('#btnOlvidaste'),
        vistaCambio: area.querySelector('#vistaCambio'),
        fCambio:  area.querySelector('#fieldCambioClave'),
        iCambio:  area.querySelector('#inputCambioClave'),
        ojitoCambio: area.querySelector('#ojitoCambio'),
        btnGuardar: area.querySelector('#btnCambioGuardar')
      };

      /* La letra del campo habla por estados: .activo cuando
         vive escrito (el CSS de Login_CSS viste los colores del
         Core). Los errores viajan en la píldora .avisoError que
         muere sola (correcciones 17). */
      var vigiar = function (input, field, extra) {
        input.addEventListener('input', function () {
          field.classList.toggle('activo', !!String(input.value || '').trim());
          if (extra) extra();
        });
      };

      /* ---------- ACCESO ---------- */
      /* LA PUERTA (correcciones 14): cada tecla del CORREO abre
         o cierra la CLAVE; nace cerrada (correo vacío). Cada
         tecla reevalúa TAMBIÉN EL GOBIERNO del botón Entrar
         (_puertaEntrar_). */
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

      /* EL ENLACE DE REINICIO (correcciones 23): píldora
         informativa — la central crea el acceso nuevo. Sin
         limpieza de campos: no es un error del acceso. */
      el.btnOlvidaste.addEventListener('click', function () {
        var arranque = (window.SISTEMA && window.SISTEMA.arranque) || {};
        window.avisoError(arranque.avisoCentral ||
          'Pide una clave temporal al centro ServyPartner; entra con ella y crea tu clave nueva.');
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
    }

    /* El correo pasa por el MISMO validador del backend
       (validarEmail de Seguridad.gs — vive en el módulo
       centralizado Validaciones_Script). */
    function _correoValido_(correo) {
      return !!(window.Validaciones && window.Validaciones.email(correo));
    }

    /* LA PUERTA DE LA CLAVE (correcciones 14, orden del dueño):
       el campo CLAVE está INACTIVO hasta que el CORREO es
       válido — si y solo si. Si el correo vuelve a invalidarse,
       la puerta se cierra (el campo conserva lo escrito). El
       OJITO acompaña a la puerta: inactivo mientras esté
       cerrada. */
    function _puertaClave_() {
      if (!el.iClave || !el.ojitoAcceso) return;
      var abierta = _correoValido_(String(el.iCorreo.value || '').trim());
      el.iClave.disabled = !abierta;
      el.ojitoAcceso.disabled = !abierta;
    }

    /* EL GOBIERNO DEL BOTÓN ENTRAR (correcciones 17, orden del
       dueño: «el boton entrar inicia inactivo»). Correcciones
       23: SIN las reglas visuales — despertar con correo
       válido + PUERTA abierta + frase escrita es TODO lo que la
       pantalla revela; la política (12–64) la exige el backend
       y al fallo responde EL MISMO aviso genérico (no darle
       información al atacante). Vive a nivel del módulo: las
       teclas lo llaman y los retornos de error lo REEVALÚAN. */
    function _puertaEntrar_() {
      if (!el.btnEntrar || !el.iClave) return;
      el.btnEntrar.disabled = !(_correoValido_(el.iCorreo.value) &&
                                !el.iClave.disabled &&
                                String(el.iClave.value || '').length > 0);
    }

    /* EL GOBIERNO DEL BOTÓN GUARDAR (vista cambio, correcciones
       23): el usuario ya está autenticado — aquí la política se
       evalúa en vivo (mínimo 12 · no trivial · no igual al
       correo · no prohibida) con el validador central. El
       botón nace INACTIVO y despierta cuando la frase pasa. */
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

    /* LA LIMPIEZA DEL ACCESO (correcciones 18, orden del dueño:
       «al cerrarse el toast o darle click en la X, debe limpiar
       los campos de clave y correo para que el usuario vuelva a
       intentarlo»). La llaman los errores del ACCESO vía el
       tercer argumento de window.avisoError (alCerrar — corre
       con la ✕, con la expiración o cuando otra píldora
       reemplaza a la viva): campos vacíos, puerta cerrada y el
       botón Entrar INACTIVO de nuevo. */
    function _limpiarAcceso_() {
      if (!el.iCorreo || !el.iClave) return;
      el.iCorreo.value = '';
      el.iClave.value  = '';
      el.fCorreo.classList.remove('activo');
      el.fClave.classList.remove('activo');
      _puertaClave_();      /* puerta cerrada + ojito apagado */
      _puertaEntrar_();     /* botón INACTIVO de nuevo */
      try { el.iCorreo.focus(); } catch (_) {}
    }

    /* El POOL ÚNICO de avisos de clave (SISTEMA.claves — 03
       Constantes.gs): el MISMO texto que pinta el Perfil. */
    function _claves_() {
      return (window.SISTEMA && window.SISTEMA.claves) || {};
    }
    function _arranque_() {
      return (window.SISTEMA && window.SISTEMA.arranque) || {};
    }

    /* ============================================================
       EL LOGIN · correo + frase → iniciarSesion. El backend
       verifica (02 Datos.gs): el fallo es SIEMPRE el mismo
       aviso genérico; el éxito trae O el TOKEN LIGADO (sesión)
       O el TOKEN RESTRINGIDO del primer ingreso (primerLogin —
       correcciones 23) y la identidad.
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

      postBackend('iniciarSesion', { correo: correo, clave: clave })
        .then(function (data) {
          accesoEnCurso = false;
          _ciclo_(el.btnEntrar, false);

          var p = (data && data.partner) || {};
          if (!data || !data.token || !p.id) {
            throw new Error('ACCESO_INVALIDO');
          }

          /* PRIMERLOGIN=SI (correcciones 23): el backend trae
             el TOKEN RESTRINGIDO — la app abre la vista del
             cambio obligatorio DENTRO de la misma tarjeta. El
             token vive SOLO en memoria; la sesión NO abre aún. */
          if (data.primerLogin) {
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

          window.Partner.guardarSesion(data);
          window.Partner.abrirEsqueleto();
        })
        .catch(function (err) {
          accesoEnCurso = false;
          _ciclo_(el.btnEntrar, false);
          _puertaEntrar_();   /* el botón vuelve si la puerta sigue abierta */

          var arranque = _arranque_();
          var msg = String((err && err.message) || '');

          /* UN SOLO aviso para TODO fallo del acceso (orden del
             dueño, correcciones 23: no darle información al
             atacante — correo inexistente, frase mala, cuenta
             bloqueada y tope de ritmo suenan IGUAL), con la
             LIMPIEZA al cerrarse (correcciones 18). */
          if (msg === 'TIMEOUT') {
            /* El corte del timeout NO es culpa de la red del
               usuario — el servidor tardó. Texto honesto propio
               (correcciones 18). */
            window.avisoError(arranque.accesoTardanza ||
              'El servidor tardó demasiado', null, _limpiarAcceso_);
          } else if (msg === 'RESPUESTA_NO_JSON' || /^HTTP_/.test(msg) ||
                     msg === 'SIN_URL_EXEC' || msg === 'ERROR_INTERNO') {
            window.avisoError(arranque.accesoRed ||
              'No se pudo conectar', null, _limpiarAcceso_);
          } else {
            window.avisoError(arranque.accesoInvalido ||
              'Correo o clave incorrecta', null, _limpiarAcceso_);
          }
        });
    }

    /* ============================================================
       EL CAMBIO OBLIGATORIO (correcciones 23) · la frase
       definitiva del primer ingreso. La política se evalúa AQUÍ
       (el usuario está autenticado — la píldora le dice qué
       falta, con el POOL ÚNICO de avisos) y OTRA vez el backend
       (espejo exacto). El POST corre con el TOKEN RESTRINGIDO;
       el éxito trae el TOKEN LIGADO y la sesión abre.
       ============================================================ */
    function cambiarClavePrimera() {
      if (cambioEnCurso || !tokenPrimer) return;

      var res = window.Validaciones.validarClaveNueva(
        el.iCambio.value, correoPrimer);
      if (!res.ok) {
        window.avisoError(
          window.Validaciones.mensajeClave(res, _claves_()));
        return;
      }

      cambioEnCurso = true;
      _ciclo_(el.btnGuardar, true);

      postBackend('cambiarClavePrimera', { claveNueva: res.valor })
        .then(function (data) {
          cambioEnCurso = false;

          /* El ciclo de éxito del botón: píldora verde con
             check (clase del Core) — luego, la app. */
          el.btnGuardar.classList.remove('procesando');
          el.btnGuardar.classList.add('exito');
          var check = el.btnGuardar.querySelector('.form-submit-check');
          if (check) check.hidden = false;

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
          window.avisoError(_errorCambio_(err));
        });
    }

    /* Los errores del cambio obligatorio: el usuario está
       autenticado, así que AQUÍ SÍ se le dice qué falta — los
       textos salen del POOL ÚNICO SISTEMA.claves (el mismo que
       pinta el Perfil, correcciones 13: cero duplicado). */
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
        return arranque.accesoInvalido || 'Correo o clave incorrecta';
      }
      if (msg === 'TIMEOUT') {
        return arranque.accesoTardanza || 'El servidor tardó demasiado';
      }
      /* CORRECCIONES 20 · ERROR_INTERNO explícito: el error
         interno del servidor NO se explica — cae al genérico
         corto CON fallback. */
      return arranque.accesoRed || 'No se pudo conectar';
    }

    /* ============================================================
       FIN DEL MODO LOGIN · la cabecera vuelve (footer, marca y
       menú de siempre). Lo llama window.Partner.abrirEsqueleto.
       ============================================================ */
    function finAcceso() {
      document.body.classList.remove('en-acceso');
    }

    return {
      pintarAcceso: pintarAcceso,
      finAcceso:    finAcceso
    };

  })();
