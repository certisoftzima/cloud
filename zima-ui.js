(function () {
  function registerAppServiceWorker() {
    if ('serviceWorker' in navigator && location.protocol !== 'file:') {
      navigator.serviceWorker.register('./service-worker.js').catch(function (error) {
        console.warn('No se pudo preparar la instalaci\u00f3n de CERTISOFZIMA:', error);
      });
    }
  }


  function byId(target) {
    return typeof target === 'string' ? document.getElementById(target) : target;
  }
  // Bootstrap Icons 1.11.3 Â· MIT. Sprite local compartido por todos los menÃºs.
  function icon(name) {
    const allowed=['grid-1x2','file-earmark-spreadsheet','patch-check','clock-history','headset','people','person-circle','chevron-down','calendar-clean','calendar-day','calendar-month','calendar3','gear','shield-check','cash-stack','journal-check','signpost-split','box-arrow-right'];
    if(allowed.indexOf(name)===-1)name='grid-1x2';
    return '<svg class="zima-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><use href="assets/bootstrap-icons.svg?v=20261215-clean10#'+name+'"></use></svg>';
  }

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, function (char) {
      return {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
      }[char];
    });
  }

  function renderAvatar(target, photo, fallback) {
    target = byId(target);
    if (!target) return;
    const version=(target._zimaAvatarVersion||0)+1;target._zimaAvatarVersion=version;
    const silhouette = '<svg viewBox="0 0 48 48" aria-hidden="true" style="display:block;width:100%;height:100%;fill:#111;stroke:none"><circle cx="24" cy="15" r="10"/><path d="M5 43c1-11 8-17 19-17s18 6 19 17c-5 3-12 4-19 4S10 46 5 43z"/></svg>';
    const showFallback = function () { if(target._zimaAvatarVersion===version)target.innerHTML = silhouette; };
    showFallback();
    photo=String(photo||'').trim();
    if (/^(https?:\/\/|data:image\/(?:jpeg|jpg|png|webp|gif|avif);base64,)/i.test(photo)) {
      var image = document.createElement('img');
      image.alt = 'Foto de perfil';
      image.decoding = 'async';
      image.style.cssText = 'display:block;width:100%;height:100%;object-fit:cover;border-radius:inherit';
      image.onload = function () { if(target._zimaAvatarVersion===version)target.replaceChildren(image); };
      image.onerror = showFallback;
      image.src = photo;
    }
  }

  function fixMojibake(value) {
    if (value == null) return value;
    return String(value)
      .replace(/\u00c2\u00bf/g, '\u00bf')
      .replace(/\u00c2\u00a1/g, '\u00a1')
      .replace(/\u00c2\u00a9/g, '\u00a9')
      .replace(/\u00c2\u00b7/g, '\u00b7')
      .replace(/\u00c3\u00a1/g, '\u00e1')
      .replace(/\u00c3\u00a9/g, '\u00e9')
      .replace(/\u00c3\u00ad/g, '\u00ed')
      .replace(/\u00c3\u00b3/g, '\u00f3')
      .replace(/\u00c3\u00ba/g, '\u00fa')
      .replace(/\u00c3\u00b1/g, '\u00f1')
      .replace(/\u00c3\u0081/g, '\u00c1')
      .replace(/\u00c3\u0089/g, '\u00c9')
      .replace(/\u00c3\u008d/g, '\u00cd')
      .replace(/\u00c3\u0093/g, '\u00d3')
      .replace(/\u00c3\u0161/g, '\u00da')
      .replace(/\u00c3\u0091/g, '\u00d1');
  }

  function repairVisibleText(root) {
    root = root || document.body;
    if (!root) return;

    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const textNodes = [];
    while (walker.nextNode()) textNodes.push(walker.currentNode);

    textNodes.forEach(function (node) {
      const fixed = fixMojibake(node.nodeValue);
      if (fixed !== node.nodeValue) node.nodeValue = fixed;
    });

    document.querySelectorAll('[title],[aria-label],[alt],[placeholder],[value]').forEach(function (el) {
      ['title', 'aria-label', 'alt', 'placeholder', 'value'].forEach(function (attr) {
        if (!el.hasAttribute(attr)) return;
        const current = el.getAttribute(attr);
        const fixed = fixMojibake(current);
        if (fixed !== current) el.setAttribute(attr, fixed);
      });
    });
  }

  function watchTextRepairs() {
    if (!window.MutationObserver || !document.body || window.__zimaTextRepairObserver) return;
    let scheduled = false;
    window.__zimaTextRepairObserver = new MutationObserver(function () {
      if (scheduled) return;
      scheduled = true;
      setTimeout(function () {
        scheduled = false;
        repairVisibleText();
      }, 0);
    });
    window.__zimaTextRepairObserver.observe(document.body, {
      childList: true,
      characterData: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['title', 'aria-label', 'alt', 'placeholder', 'value']
    });
  }

  function notice(target, message, type) {
    const el = byId(target);
    if (!el) return;
    if (!message) {
      el.innerHTML = '';
      return;
    }
    const kind = type ? ' ' + type : '';
    el.innerHTML = '<div class="notice' + kind + '">' + escapeHtml(message) + '</div>';
  }

  let toastTimer = 0;
  function toast(message, type) {
    if (!message) return;
    let host = document.getElementById('zimaToast');
    if (!host) {
      host = document.createElement('div');
      host.id = 'zimaToast';
      host.className = 'zima-toast';
      host.setAttribute('role', 'status');
      host.setAttribute('aria-live', 'polite');
      host.innerHTML = '<span class="zima-toast-icon" aria-hidden="true"></span><span class="zima-toast-copy"></span>';
      document.body.appendChild(host);
    }
    const failed = type === 'error';
    host.classList.toggle('is-error', failed);
    host.querySelector('.zima-toast-icon').textContent = failed ? '!' : 'âœ“';
    host.querySelector('.zima-toast-copy').textContent = message;
    host.classList.remove('is-visible');
    void host.offsetWidth;
    host.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { host.classList.remove('is-visible'); }, 4400);
  }

  function busy(button, isBusy, label) {
    const el = byId(button);
    if (!el) return;
    if (isBusy) {
      if (!el.dataset.originalText) el.dataset.originalText = el.innerHTML;
      el.disabled = true;
      el.classList.add('is-busy');
      if (label) el.innerHTML = '<span class="zima-spinner" aria-hidden="true"></span>' + label;
      return;
    }
    el.disabled = false;
    el.classList.remove('is-busy');
    if (el.dataset.originalText) {
      el.innerHTML = el.dataset.originalText;
      delete el.dataset.originalText;
    }
  }

  function openModal(target) {
    const el = byId(target);
    if (!el) return;
    el.classList.add('open');
    el.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closeModal(target) {
    const el = byId(target);
    if (!el) return;
    el.classList.remove('open');
    el.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  function installWelcomeModal() {
    document.addEventListener('zima:ready', function () {
      var session = getSupportSession();
      if (!session.token || !session.usuario) return;
      var key = 'ZIMA_WELCOME_SEEN_' + String(session.usuario).toLowerCase() + '_' + String(session.token).slice(-16);
      try { if (sessionStorage.getItem(key)) return; } catch (e) {}
      if (!document.getElementById('zimaWelcomeModal')) {
        var style = document.createElement('style');
        style.textContent = '.zima-welcome-backdrop{position:fixed;inset:0;z-index:10020;display:grid;place-items:center;padding:20px;background:#091a2bc2;backdrop-filter:blur(5px)}.zima-welcome-backdrop[aria-hidden=true]{display:none}.zima-welcome-card{width:min(440px,100%);padding:32px 28px 25px;border:1px solid #ffffff80;border-radius:20px;background:linear-gradient(150deg,#fff,#f2f7fc);box-shadow:0 28px 80px #07192c55;text-align:center;animation:zimaWelcomeIn .25s ease-out}.zima-welcome-logo{display:block;width:104px;height:104px;object-fit:contain;margin:0 auto 15px}.zima-welcome-card h2{margin:0;color:#123559;font:800 22px Inter,Arial,sans-serif}.zima-welcome-rule{width:56px;height:4px;margin:16px auto 18px;border-radius:5px;background:linear-gradient(90deg,#f6cf37 0 33%,#165ca1 33% 66%,#16814a 66%)}.zima-welcome-copy{margin:0 auto;color:#52677e;font:13px/1.55 Inter,Arial,sans-serif}.zima-welcome-copy strong{color:#173858}.zima-welcome-office{display:inline-flex;margin:14px auto 0;padding:6px 10px;border:1px solid #dce7f0;border-radius:99px;background:#f7faff;color:#35536f;font:700 10px Inter,Arial,sans-serif}.zima-welcome-office:empty{display:none}.zima-welcome-close{min-height:40px;margin-top:20px;padding:9px 22px;border:0;border-radius:9px;background:#155ca1;color:#fff;font:700 12px Inter,Arial,sans-serif;cursor:pointer}.zima-welcome-close:hover{background:#124f85}@keyframes zimaWelcomeIn{from{opacity:0;transform:translateY(8px) scale(.98)}to{opacity:1;transform:none}}@media(prefers-reduced-motion:reduce){.zima-welcome-card{animation:none}}';
        document.head.appendChild(style);
        var modal = document.createElement('div');
        modal.id = 'zimaWelcomeModal'; modal.className = 'zima-welcome-backdrop'; modal.setAttribute('aria-hidden', 'true');
        modal.innerHTML = '<div class="zima-welcome-card" role="dialog" aria-modal="true" aria-labelledby="zimaWelcomeTitle"><img class="zima-welcome-logo" src="img/logo-zima-menu.png" alt="Logo de CERTISOFZIMA"><h2 id="zimaWelcomeTitle">Bienvenido a CERTISOFZIMA</h2><div class="zima-welcome-rule" aria-hidden="true"></div><p class="zima-welcome-copy">Hola, <strong data-welcome-name></strong>. Ya est\u00e1s en la plataforma. Desde aqu\u00ed puedes acceder a las funciones habilitadas para tu cuenta.</p><span class="zima-welcome-office"></span><button type="button" class="zima-welcome-close">Continuar</button></div>';
        document.body.appendChild(modal);
        modal.querySelector('[data-welcome-name]').textContent = session.nombre || session.usuario;
        modal.querySelector('.zima-welcome-office').textContent = '';
        var finish = function () { closeModal(modal); try { sessionStorage.setItem(key, '1'); } catch (e) {} };
        modal.querySelector('.zima-welcome-close').addEventListener('click', finish);
        modal.addEventListener('click', function (event) { if (event.target === modal) finish(); });
        document.addEventListener('keydown', function (event) { if (modal.getAttribute('aria-hidden') === 'false' && event.key === 'Escape') finish(); });
      }
      openModal('zimaWelcomeModal');
      document.querySelector('#zimaWelcomeModal .zima-welcome-close').focus();
    });
  }

  function ensureConfirmStyles() {
    if (document.getElementById('zima-confirm-styles')) return;

    const style = document.createElement('style');
    style.id = 'zima-confirm-styles';
    style.textContent = [
      '.zima-confirm-backdrop{position:fixed;inset:0;z-index:10000;display:none;align-items:center;justify-content:center;padding:20px;background:rgba(8,17,30,.48);backdrop-filter:blur(6px)}',
      '.zima-confirm-backdrop.open{display:flex}',
      '.zima-confirm-card{width:min(460px,100%);background:#fff;border:1px solid #d9e1ea;border-radius:6px;box-shadow:0 24px 70px rgba(8,17,30,.26);overflow:hidden;color:#111}',
      '.zima-confirm-card:before{content:"";display:block;height:5px;background:#003747}',
      '.zima-confirm-head{display:flex;align-items:flex-start;gap:13px;padding:20px 22px 10px}',
      '.zima-confirm-icon{width:40px;height:40px;border-radius:50%;display:grid;place-items:center;background:#fff0ef;color:#b42318;border:1px solid #f2c4bd;font-weight:900;font-size:20px;flex:0 0 auto}',
      '.warning .zima-confirm-card{border-top:5px solid #e6a009}.warning .zima-confirm-icon{width:52px;height:52px;background:#fff5d6;border-color:#f2cf75;color:#925b00;font-size:30px}.warning .zima-confirm-detail{background:#fffaeb;color:#785400}.warning .zima-confirm-btn.primary{background:#f4bd36;border-color:#e6a009;color:#442d00}',
      '.zima-confirm-title{margin:0;font-size:18px;line-height:1.18;font-weight:850;color:#101827}',
      '.zima-confirm-body{padding:0 22px 18px;color:#46515f;font-size:13px;line-height:1.55}',
      '.zima-confirm-message{max-width:390px}',
      '.zima-confirm-detail{margin-top:13px;padding:11px 12px;border-left:4px solid #003747;background:#f6f8fa;color:#111;font-weight:800}',
      '.zima-confirm-actions{display:flex;justify-content:flex-end;gap:9px;padding:14px 22px 20px;border-top:1px solid #edf1f5;background:#fbfcfe}',
      '.zima-confirm-btn{min-height:38px;border:1px solid #cfd6df;background:#fff;border-radius:4px;padding:0 14px;font-weight:800;cursor:pointer;color:#111}',
      '.zima-confirm-btn:hover{background:#f2f4f6}',
      '.zima-confirm-btn.primary{background:#003747;border-color:#003747;color:#fff}',
      '.zima-confirm-btn.primary:hover{background:#00485c}',
      '.zima-confirm-btn.danger{background:#b42318;border-color:#b42318;color:#fff}',
      '.zima-confirm-btn.danger:hover{background:#9f1f16}',
      '.zima-confirm-btn:focus{outline:3px solid rgba(0,59,73,.22);outline-offset:2px}',
      '.zima-confirm-backdrop.success .zima-confirm-card{max-width:480px;border-radius:16px;border-color:#e2e8f0;box-shadow:0 24px 80px rgba(15,23,42,.2)}',
      '.zima-confirm-backdrop.success .zima-confirm-card:before{background:#0f766e;height:4px}',
      '.zima-confirm-backdrop.success .zima-confirm-head{padding:26px 26px 14px;align-items:center}',
      '.zima-confirm-backdrop.success .zima-confirm-icon{background:#e6f6ef;border-color:#c9eadb;color:#137452;font-size:23px;width:48px;height:48px}',
      '.zima-confirm-backdrop.success .zima-confirm-body{padding:0 26px 24px;font-size:14px;line-height:1.65}',
      '.zima-confirm-backdrop.success .zima-confirm-detail{border:1px solid #dcebe6;border-radius:9px;background:#f4faf7;color:#164b3c;letter-spacing:.3px}',
      '.zima-confirm-backdrop.success .zima-confirm-actions{padding:16px 26px 22px;background:#fff;border-color:#f1f5f9}',
      '.zima-confirm-backdrop.success .zima-confirm-btn{border-radius:8px;min-height:42px}',
      '.zima-confirm-backdrop.success .zima-confirm-btn.primary{background:#0f766e;border-color:#0f766e}',
      '.success.animated-check .zima-confirm-head{flex-direction:column;text-align:center;gap:20px;padding-top:34px}.success.animated-check .zima-confirm-icon{width:84px;height:84px;border:0;background:#edf8f2;box-shadow:0 0 0 9px #f5fbf7;animation:zima-check-appear .45s ease-out both}.animated-check .zima-confirm-icon svg{width:64px;height:64px;fill:none;stroke:#16845d;stroke-width:2.5;stroke-linecap:round;stroke-linejoin:round}.animated-check .check-ring{stroke:#b8e0cb;stroke-dasharray:145;stroke-dashoffset:145;animation:zima-check-draw .6s ease-out .1s forwards}.animated-check .check-mark{stroke-dasharray:40;stroke-dashoffset:40;animation:zima-check-draw .4s ease-out .45s forwards}.success.animated-check .zima-confirm-body{text-align:center}.success.animated-check .zima-confirm-actions{justify-content:center}.success.animated-check .zima-confirm-btn.primary{min-width:160px}',
      '@keyframes zima-check-appear{from{opacity:0;transform:scale(.8)}to{opacity:1;transform:scale(1)}}@keyframes zima-check-draw{to{stroke-dashoffset:0}}',
      '@media(prefers-reduced-motion:reduce){.success.animated-check .zima-confirm-icon{animation:none}.animated-check .check-ring,.animated-check .check-mark{animation:none;stroke-dashoffset:0}}',
      '.zima-confirm-backdrop.zima-logout-dialog{background:rgba(8,17,30,.5);backdrop-filter:blur(3px)}',
      '.zima-logout-dialog .zima-confirm-card{width:min(420px,100%);border-color:#d9e1ea;border-radius:14px;background:#fff;color:#172b43;box-shadow:0 22px 60px rgba(8,17,30,.22);animation:none}',
      '.zima-logout-dialog .zima-confirm-card:before{height:4px;background:#0b5871}',
      '.zima-logout-dialog .zima-confirm-head{align-items:center;gap:13px;padding:22px 22px 12px;text-align:left}',
      '.zima-logout-dialog .zima-confirm-icon{width:42px;height:42px;border-radius:11px;border-color:#dce7ef;background:#f1f6f9;color:#0b5871}',
      '.zima-logout-dialog .zima-confirm-icon svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}',
      '.zima-logout-dialog .zima-confirm-icon .logout-arrow{animation:none}',
      '.zima-logout-dialog .zima-confirm-title{color:#172b43;font-size:19px;font-weight:750;letter-spacing:-.2px}',
      '.zima-logout-dialog .zima-confirm-body{padding:0 22px 20px 77px;color:#64748b;font-size:13px;line-height:1.55}',
      '.zima-logout-dialog .zima-confirm-message{max-width:none}',
      '.zima-logout-dialog .zima-confirm-detail{margin-top:10px;padding:8px 10px;border:1px solid #e5ebf1;border-radius:8px;background:#f8fafc;color:#5c6e82;font-size:11px;font-weight:600}',
      '.zima-logout-dialog .zima-confirm-actions{justify-content:flex-end;padding:14px 22px 18px;gap:8px;background:#fff;border-color:#edf1f5}',
      '.zima-logout-dialog .zima-confirm-btn{flex:0 0 auto;min-height:38px;border-color:#d5dee8;border-radius:8px;background:#fff;color:#53677d;font-size:12px;font-weight:650}',
      '.zima-logout-dialog .zima-confirm-btn:hover{background:#f5f8fa}',
      '.zima-logout-dialog .zima-confirm-btn.primary{background:#0b5871;border-color:#0b5871;color:#fff;box-shadow:none}',
      '.zima-logout-dialog .zima-confirm-btn.primary:hover{background:#08465d;border-color:#08465d}',
      '.zima-logout-dialog .zima-confirm-btn:focus-visible{outline:3px solid #80aebd;outline-offset:2px}',
      'body.rio-magdalena-theme .zima-logout-dialog .zima-confirm-card:before{background:#76b82a}',
      'body.rio-magdalena-theme .zima-logout-dialog .zima-confirm-icon{border-color:#e0ebd5;background:#f2f8e9;color:#5d9820}',
      'body.rio-magdalena-theme .zima-logout-dialog .zima-confirm-btn.primary{background:#5d9820;border-color:#5d9820}',
      'body.rio-magdalena-theme .zima-logout-dialog .zima-confirm-btn.primary:hover{background:#4c801a;border-color:#4c801a}',
      '@media(max-width:560px){.zima-confirm-actions{flex-direction:column-reverse}.zima-confirm-btn{width:100%}}'
    ].join('');
    document.head.appendChild(style);
  }

  let warningAudioContext;
  async function playWarningSound(kind) {
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return false;
      warningAudioContext = warningAudioContext || new Audio();
      if (warningAudioContext.state !== 'running') await warningAudioContext.resume();
      if (warningAudioContext.state !== 'running') return false;
      const start = warningAudioContext.currentTime;
      const success = kind === 'success';
      const notes = success ? [523.25, 659.25, 783.99] : [740, 554, 740, 554];
      notes.forEach(function(frequency, index) {
        const oscillator = warningAudioContext.createOscillator();
        const gain = warningAudioContext.createGain();
        const at = start + index * (success ? 0.13 : 0.28);
        oscillator.type = success ? 'triangle' : 'sine';
        oscillator.frequency.value = frequency;
        gain.gain.setValueAtTime(0, at);
        gain.gain.linearRampToValueAtTime(success ? 0.06 : 0.12, at + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, at + (success ? 0.42 : 0.24));
        oscillator.connect(gain);
        gain.connect(warningAudioContext.destination);
        oscillator.onended = function() { oscillator.disconnect(); gain.disconnect(); };
        oscillator.start(at);
        oscillator.stop(at + (success ? 0.45 : 0.26));
      });
      return true;
    } catch (_) { return false; }
  }

  function confirmDialog(options) {
    options = options || {};
    ensureConfirmStyles();

    return new Promise(function (resolve) {
      const backdrop = document.createElement('div');
      backdrop.className = 'zima-confirm-backdrop open';
      if (options.tone === 'success') backdrop.classList.add('success');
      if (options.tone === 'success' && options.animatedCheck) backdrop.classList.add('animated-check');
      if (options.tone === 'logout') backdrop.classList.add('zima-logout-dialog');
      if (options.tone === 'warning') backdrop.classList.add('warning');
      backdrop.setAttribute('aria-hidden', 'false');
      const previousFocus = document.activeElement;
      const previousOverflow = document.body.style.overflow;
      let settled = false;
      let soundPlayed = false;
      let soundPending = false;
      async function warningSound() {
        if (options.sound !== 'warning' || soundPlayed || soundPending || settled) return;
        soundPending = true;
        soundPlayed = await playWarningSound();
        soundPending = false;
      }

      const title = options.title || 'Confirmar acci\u00f3n';
      const message = options.message || '\u00bfDesea continuar?';
      const detail = options.detail || '';
      const confirmText = options.confirmText || 'Confirmar';
      const cancelText = options.cancelText || 'Cancelar';
      const danger = options.danger !== false;

      backdrop.innerHTML =
        '<div class="zima-confirm-card" role="' + (options.tone === 'warning' ? 'alertdialog' : 'dialog') + '" aria-modal="true" aria-labelledby="zimaConfirmTitle" aria-describedby="zimaConfirmMessage">' +
          '<div class="zima-confirm-head">' +
            '<div class="zima-confirm-icon" aria-hidden="true">' + (options.tone === 'logout' ? '<svg viewBox="0 0 32 32"><path d="M14 5H7a2 2 0 0 0-2 2v18a2 2 0 0 0 2 2h7"/><g class="logout-arrow"><path d="M12 16h15m-6-6 6 6-6 6"/></g></svg>' : options.tone === 'success' ? (options.animatedCheck ? '<svg viewBox="0 0 56 56"><circle class="check-ring" cx="28" cy="28" r="23"/><path class="check-mark" d="m16 28 8 8 16-17"/></svg>' : '&#10003;') : '!') + '</div>' +
            '<div><h2 class="zima-confirm-title" id="zimaConfirmTitle">' + escapeHtml(title) + '</h2></div>' +
          '</div>' +
          '<div class="zima-confirm-body">' +
            '<div class="zima-confirm-message" id="zimaConfirmMessage">' + escapeHtml(message) + '</div>' +
            (detail ? '<div class="zima-confirm-detail">' + escapeHtml(detail) + '</div>' : '') +
          '</div>' +
          '<div class="zima-confirm-actions">' +
            (options.hideCancel ? '' : '<button class="zima-confirm-btn" type="button" data-zima-confirm="cancel">' + escapeHtml(cancelText) + '</button>') +
            '<button class="zima-confirm-btn ' + (danger ? 'danger' : 'primary') + '" type="button" data-zima-confirm="ok">' + escapeHtml(confirmText) + '</button>' +
          '</div>' +
        '</div>';

      function cleanup(value) {
        if (settled) return;
        settled = true;
        document.removeEventListener('keydown', onKeydown);
        backdrop.removeEventListener('pointerdown', warningSound);
        backdrop.removeEventListener('keydown', warningSound);
        document.body.style.overflow = previousOverflow;
        backdrop.remove();
        if (previousFocus && previousFocus.isConnected) previousFocus.focus();
        resolve(value);
      }

      function onKeydown(event) {
        if (event.key === 'Escape') { event.preventDefault(); cleanup(false); }
        if (event.key === 'Tab') {
          const buttons = backdrop.querySelectorAll('button');
          const first = buttons[0], last = buttons[buttons.length - 1];
          if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
          else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
        }
      }

      backdrop.addEventListener('click', function (event) {
        if (event.target === backdrop) cleanup(false);
        const action = event.target && event.target.getAttribute('data-zima-confirm');
        if (action === 'cancel') cleanup(false);
        if (action === 'ok') cleanup(true);
      });

      document.addEventListener('keydown', onKeydown);
      document.body.appendChild(backdrop);
      document.body.style.overflow = 'hidden';
      backdrop.addEventListener('pointerdown', warningSound);
      backdrop.addEventListener('keydown', warningSound);
      void warningSound();

      const primary = backdrop.querySelector(options.tone === 'logout' ? '[data-zima-confirm="cancel"]' : '[data-zima-confirm="ok"]');
      if (primary) primary.focus();
    });
  }

  const SESSION_KEYS = [
    'ZIMA360_SESION',
    'ZIMA_SESION',
    'ZIMA_SESSION',
    'ZIMA_USUARIO',
    'ZIMA360_USUARIO',
    'ZIMA360_NOMBRE',
    'ZIMA360_ROL',
    'ZIMA360_PEAJE',
    'ZIMA360_FOTO',
    'ZIMA360_EMAIL',
    'ZIMA360_TELEFONO',
    'ZIMA360_CARGO',
    'ZIMA360_ESTADO',
    'ZIMA360_LOGIN_AT',
    'ZIMA_USER',
    'ZIMA_USER_NAME',
    'ZIMA_PEAJE',
    'ZIMA_OFFICE',
    'ZIMA_ROLE',
    'ZIMA_ROL',
    'ZIMA_LAST_LOGIN',
    'ZIMA_SESSION_TOKEN',
    'ZIMA360_SESSION_TOKEN',
    'ZIMA_TOKEN',
    'ZIMA_API_URL'
  ];

  function clearSession(extraKeys) {
    const keys = SESSION_KEYS.concat(extraKeys || []);
    [localStorage, sessionStorage].forEach(function (storage) {
      keys.forEach(function (key) {
        try {
          storage.removeItem(key);
        } catch (e) {}
      });
    });
  }

  function confirmLogout(options) {
    options = options || {};

    return confirmDialog({
      tone: 'logout',
      title: options.title || 'Cerrar sesi\u00f3n',
      message: options.message || '\u00bfQuieres cerrar tu sesi\u00f3n en este dispositivo?',

      confirmText: options.confirmText || 'Cerrar sesi\u00f3n',
      cancelText: options.cancelText || 'Cancelar',
      danger: false
    }).then(function (ok) {
      if (!ok) return false;

      return Promise
        .resolve(options.beforeClear ? options.beforeClear() : window.ZimaAccess ? window.ZimaAccess.api('logout',{},true) : null)
        .catch(function () {})
        .then(function () {
          clearSession(options.extraKeys);
          window.location.href = options.redirect || 'login.html';
          return true;
        });
    });
  }

  function readJsonStorage(key) {
    try {
      const raw = localStorage.getItem(key) || sessionStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function getSupportSession() {
    const stored =
      readJsonStorage('ZIMA360_SESION') ||
      readJsonStorage('ZIMA_SESION') ||
      readJsonStorage('ZIMA_SESSION') ||
      {};

    return {
      permisos: Array.isArray(stored.permisos) ? stored.permisos : [],
      granAdmin: stored.granAdmin === true,
      usuario:
        stored.usuario ||
        stored.user ||
        localStorage.getItem('ZIMA360_USUARIO') ||
        localStorage.getItem('ZIMA_USUARIO') ||
        '',
      nombre:
        stored.nombre ||
        stored.name ||
        localStorage.getItem('ZIMA360_NOMBRE') ||
        localStorage.getItem('ZIMA_USER_NAME') ||
        '',
      rol:
        stored.rol ||
        stored.role ||
        localStorage.getItem('ZIMA360_ROL') ||
        localStorage.getItem('ZIMA_ROL') ||
        '',
      peaje:
        stored.peaje ||
        stored.office ||
        localStorage.getItem('ZIMA360_PEAJE') ||
        localStorage.getItem('ZIMA_PEAJE') ||
        '',
      email:
        stored.email ||
        localStorage.getItem('ZIMA360_EMAIL') ||
        '',
      foto:
        stored.foto ||
        localStorage.getItem('ZIMA360_FOTO') ||
        '',
      telefono:
        stored.telefono ||
        localStorage.getItem('ZIMA360_TELEFONO') ||
        '',
      cargo:
        stored.cargo ||
        localStorage.getItem('ZIMA360_CARGO') ||
        '',
      token:
        stored.token ||
        stored.sessionToken ||
        localStorage.getItem('ZIMA360_SESSION_TOKEN') ||
        localStorage.getItem('ZIMA_SESSION_TOKEN') ||
        localStorage.getItem('ZIMA_TOKEN') ||
        ''
    };
  }

  function buildSupportCapture(error, extra) {
    extra = extra || {};
    const session = getSupportSession();
    const lines = [
      'Fecha local: ' + new Date().toISOString(),
      'Pagina: ' + location.href,
      'Titulo pagina: ' + document.title,
      'Usuario: ' + (session.usuario || ''),
      'Nombre: ' + (session.nombre || ''),
      'Rol: ' + (session.rol || ''),
      'Peaje: ' + (session.peaje || ''),
      'Navegador: ' + navigator.userAgent,
      'Viewport: ' + window.innerWidth + 'x' + window.innerHeight,
      'Online: ' + (navigator.onLine ? 'si' : 'no'),
      'Tipo: ' + (extra.tipo || 'error'),
      'Mensaje: ' + (extra.mensaje || (error && (error.message || error.reason)) || String(error || '')),
      'Archivo: ' + (extra.filename || ''),
      'Linea: ' + (extra.lineno || ''),
      'Columna: ' + (extra.colno || ''),
      '',
      'Stack:',
      (error && error.stack) || (extra.stack || '')
    ];

    return lines.join('\n');
  }

  function sendSupportReport(payload) {
    const apiUrl =
      localStorage.getItem('ZIMA_API_URL') ||
      window.ZIMA_API_URL ||
      '';

    if (!apiUrl || apiUrl.indexOf('PEGA_AQUI') !== -1) {
      return Promise.resolve({ ok: false, error: 'API no configurada' });
    }

    const body = JSON.stringify(payload);

    try {
      if (navigator.sendBeacon) {
        navigator.sendBeacon(apiUrl, new Blob([body], { type: 'text/plain;charset=utf-8' }));
      }
    } catch (e) {}

    return fetch(apiUrl, {
      method: 'POST',
      mode: 'no-cors',
      keepalive: true,
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: body
    }).catch(function () {
      return { ok: false };
    });
  }

  function reportSupport(error, options) {
    options = options || {};
    const session = getSupportSession();
    const message =
      options.mensaje ||
      options.message ||
      (error && (error.message || error.reason)) ||
      String(error || 'Error no identificado');

    const payload = {
      action: 'soporte',
      tipo: options.tipo || 'automatico',
      titulo: options.titulo || options.title || 'Fallo detectado por el sistema',
      mensaje: message,
      pagina: location.href,
      navegador: navigator.userAgent,
      captura: options.captura || buildSupportCapture(error, options),
      usuario: session.usuario,
      nombre: session.nombre,
      rol: session.rol,
      peaje: session.peaje,
      email: session.email,
      token: session.token,
      sessionToken: session.token
    };

    const signature = [
      payload.tipo,
      payload.mensaje,
      payload.pagina
    ].join('|').slice(0, 500);

    try {
      const lastSignature = sessionStorage.getItem('ZIMA_SUPPORT_LAST_SIGNATURE') || '';
      const lastTime = Number(sessionStorage.getItem('ZIMA_SUPPORT_LAST_TIME') || 0);
      if (lastSignature === signature && Date.now() - lastTime < 60000) {
        return Promise.resolve({ ok: true, skipped: true });
      }
      sessionStorage.setItem('ZIMA_SUPPORT_LAST_SIGNATURE', signature);
      sessionStorage.setItem('ZIMA_SUPPORT_LAST_TIME', String(Date.now()));
    } catch (e) {}

    try {
      localStorage.setItem('ZIMA_SUPPORT_LAST', JSON.stringify(payload));
    } catch (e) {}

    const sending = sendSupportReport(payload);

    if (options.redirect === true && !/soporte\.html/i.test(location.pathname)) {
      setTimeout(function () {
        const target = 'dashboard.html';
        if (!/soporte\.html/i.test(location.pathname)) window.location.href = target;
      }, options.delay || 450);
    }

    return sending;
  }

  function installSupportWatcher() {
    if (window.__zimaSupportWatcher) return;
    window.__zimaSupportWatcher = true;

    window.addEventListener('error', function (event) {
      if (event && event.target && event.target !== window && event.target !== document) return;
      if (event && event.error && event.error.__zimaReported) return;
      if (event && event.error) event.error.__zimaReported = true;
      reportSupport(event && event.error || new Error(event && event.message || 'Error de interfaz'), {
        tipo: 'javascript',
        mensaje: event && event.message,
        filename: event && event.filename,
        lineno: event && event.lineno,
        colno: event && event.colno
      });
    });

    window.addEventListener('unhandledrejection', function (event) {
      const reason = event && event.reason;
      if (reason && reason.__zimaReported) return;
      if (reason && typeof reason === 'object') reason.__zimaReported = true;
      reportSupport(reason || new Error('Promesa rechazada'), {
        tipo: 'promesa',
        mensaje: reason && reason.message || String(reason || 'Promesa rechazada')
      });
    });
  }

  function installSupportLauncher() {
    if (window.self !== window.top || document.getElementById('zimaSupportLauncher')) return;
    if (document.querySelector('.login-wrapper')) return;
    const session = getSupportSession();
    if (!session.usuario || !session.token) return;
    if (!document.querySelector('link[href*="bootstrap-icons"]')) {
      const icons = document.createElement('link');
      icons.rel = 'stylesheet';
      icons.href = 'https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css';
      document.head.appendChild(icons);
    }
    const supportTarget = 'soporte.html';
    const style = document.createElement('style');
    style.textContent = [
      '#zimaSupportLauncher .support-fab{position:fixed;right:24px;bottom:24px;z-index:1050;width:54px;height:54px;border:1px solid #ffffff50;border-radius:50%;background:#0f6552;color:white;display:grid;place-items:center;box-shadow:0 6px 22px #103e3733;cursor:pointer}',
      '#zimaSupportLauncher .support-fab:hover{background:#104c40}',
      '#zimaSupportLauncher .support-fab svg{display:block;width:25px;height:25px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}',
      '#zimaSupportLauncher a:focus-visible{outline:3px solid #81cbb1;outline-offset:4px}',
      '@media(max-width:700px){#zimaSupportLauncher .support-fab{right:16px;bottom:calc(86px + env(safe-area-inset-bottom,0px));width:48px;height:48px}}',
      '@media print{#zimaSupportLauncher{display:none!important}}'
    ].join('');
    document.head.appendChild(style);
    const wrapper = document.createElement('div');
    wrapper.id = 'zimaSupportLauncher';
    wrapper.className = 'no-print';
    wrapper.innerHTML = '<a class="support-fab" href="' + supportTarget + '" aria-label="Ir a ZimaTicket" title="ZimaTicket"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 13v-2a8 8 0 0 1 16 0v2M4 12H3v6h4v-6H4Zm16 0h1v6h-4v-6h3Zm0 6v1a2 2 0 0 1-2 2h-4"/><path d="M10 21h4"/></svg></a>';
    document.body.appendChild(wrapper);
    const launcher = wrapper.querySelector('.support-fab');
    function openSupport() {
      document.dispatchEvent(new Event('zima-support-opened'));
      if (/\/soporte\.html$/i.test(location.pathname)) {
        const subject = document.getElementById('subject');
        if (subject) subject.focus();
        return;
      }
      window.location.href = supportTarget;
    }
    launcher.addEventListener('click', event => {
      if (/\/soporte\.html$/i.test(location.pathname)) {
        event.preventDefault();
        openSupport();
      } else {
        document.dispatchEvent(new Event('zima-support-opened'));
      }
    });
    installAdminTicketNotifications(launcher, openSupport);
  }
  function installAdminTicketNotifications(launcher, openSupport) {
    const session = getSupportSession();
    if (!session.token || !/^(ADMIN|ADMINISTRADOR|SOPORTE)$/.test(String(session.rol).trim().toUpperCase()) || /\/login(?:-soporte)?\.html$/i.test(location.pathname)) return;
    const endpoint = 'https://script.google.com/macros/s/AKfycbxFim-aVtqUTW-AkVCWFKkA9KYt5i38BBfV--xLh59UK13lMNKb86a8yG7QKFHCr8JbSg/exec';
    const key = 'ZIMA_ADMIN_TICKETS_REVIEWED:' + String(session.usuario).trim().toLowerCase();
    let seen = new Set();
    try {
      const stored = JSON.parse(localStorage.getItem(key) || '[]');
      if (Array.isArray(stored)) seen = new Set(stored);
    } catch (_) {}
    let attention = [];
    const notified = new Set();
    let soundContext;
    let lastRing = 0;
    async function ring() {
      if (!attention.length || document.hidden || getSupportSession().token !== session.token) return;
      if (Date.now() - lastRing < 15000) return;
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      try {
        soundContext = soundContext || new Audio();
        if (soundContext.state !== 'running') {
          if (!navigator.userActivation || !navigator.userActivation.isActive) return;
          await soundContext.resume();
        }
        if (soundContext.state !== 'running' || !attention.length) return;
        lastRing = Date.now();
        const start = soundContext.currentTime;
        [740, 988].forEach((frequency, index) => {
          const oscillator = soundContext.createOscillator();
          const gain = soundContext.createGain();
          const time = start + index * .15;
          oscillator.frequency.value = frequency;
          gain.gain.setValueAtTime(0, time);
          gain.gain.linearRampToValueAtTime(.065, time + .015);
          gain.gain.exponentialRampToValueAtTime(.001, time + .28);
          oscillator.connect(gain); gain.connect(soundContext.destination);
          oscillator.start(time); oscillator.stop(time + .3);
          oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
        });
      } catch (_) { /* El contador sigue disponible si el navegador bloquea el sonido. */ }
    }
    function acknowledge() {
      attention.forEach(row => seen.add(String(row.id)));
      attention = [];
      alert.hidden = true;
      try { localStorage.setItem(key, JSON.stringify(Array.from(seen).slice(-1000))); } catch (_) {}
    }
    const style = document.createElement('style');
    style.textContent = '.zima-ticket-count{position:absolute;top:-5px;right:-5px;min-width:22px;height:22px;padding:0 5px;box-sizing:border-box;border:2px solid white;border-radius:20px;background:#b73336;color:white;font:700 11px/18px Arial,sans-serif}.zima-ticket-alert{position:fixed;right:24px;bottom:90px;width:min(350px,calc(100vw - 32px));box-sizing:border-box;z-index:1060;padding:20px;border:1px solid #cdded6;border-left:4px solid #0f6552;border-radius:14px;background:#fff;color:#183c32;box-shadow:0 12px 36px #103e3730;font:14px/1.5 "Segoe UI",Arial,sans-serif}.zima-ticket-alert[hidden],.zima-ticket-count[hidden]{display:none}.zima-ticket-alert strong{display:block;padding-right:22px;font-size:16px}.zima-ticket-alert p{margin:8px 0 14px}.zima-ticket-alert .ticket-review{border:0;border-radius:8px;background:#0f6552;color:white;padding:10px 16px;font:600 14px "Segoe UI",Arial,sans-serif;cursor:pointer}.zima-ticket-alert .ticket-dismiss{position:absolute;right:10px;top:8px;border:0;background:transparent;color:#45665b;font-size:24px;cursor:pointer}@media(max-width:700px){.zima-ticket-alert{right:16px;bottom:calc(148px + env(safe-area-inset-bottom,0px))}}@media print{.zima-ticket-alert{display:none!important}}';
    document.head.appendChild(style);
    const badge = document.createElement('span');
    badge.className = 'zima-ticket-count';
    badge.hidden = true;
    badge.setAttribute('aria-hidden', 'true');
    launcher.appendChild(badge);
    const menuBadges = Array.from(document.querySelectorAll('a[href="soporte.html"]')).map(link => {
      const count = document.createElement('span');
      count.className = 'zima-ticket-menu-count';
      count.hidden = true;
      count.setAttribute('aria-hidden', 'true');
      link.appendChild(count);
      return {link, count};
    });
    const menuStyle = document.createElement('style');
    menuStyle.textContent = 'a[href="soporte.html"] .zima-ticket-menu-count{display:inline-flex!important;align-items:center;justify-content:center;position:static!important;flex:0 0 auto!important;margin-left:auto!important;min-width:23px!important;width:auto!important;height:23px!important;padding:0 6px!important;border-radius:20px!important;background:#b73336!important;color:#fff!important;font:700 11px/1 Arial,sans-serif!important;letter-spacing:0!important}a[href="soporte.html"] .zima-ticket-menu-count[hidden]{display:none!important}';
    document.head.appendChild(menuStyle);
    function updateCounts(total) {
      const text = total > 99 ? '99+' : String(total);
      badge.textContent = text;
      badge.hidden = total === 0;
      menuBadges.forEach(({link, count}) => {
        count.textContent = text;
        count.hidden = total === 0;
        link.setAttribute('aria-label', 'ZimaTicket' + (total ? ' ï¿½ ' + total + ' tickets pendientes' : ''));
      });
    }
    const alert = document.createElement('aside');
    alert.className = 'zima-ticket-alert no-print';
    alert.hidden = true;
    alert.setAttribute('role', 'status');
    alert.setAttribute('aria-live', 'polite');
    alert.innerHTML = '<button type="button" class="ticket-dismiss" aria-label="Cerrar aviso de tickets">&times;</button><strong>Nuevo ZimaTicket</strong><p></p><button type="button" class="ticket-review">Revisar tickets</button>';
    document.body.appendChild(alert);
    alert.querySelector('.ticket-dismiss').addEventListener('click', () => { alert.hidden = true; });
    alert.querySelector('.ticket-review').addEventListener('click', () => { acknowledge(); openSupport(); });
    launcher.addEventListener('click', acknowledge);
    document.addEventListener('zima-support-opened', acknowledge);
    document.addEventListener('pointerdown', ring);
    document.addEventListener('keydown', ring);
    let loading = false;
    let stopped = false;
    function queryTickets() {
      return new Promise((resolve, reject) => {
        const callback = '__zima_admin_tickets_' + Date.now() + '_' + Math.random().toString(36).slice(2);
        const script = document.createElement('script');
        const cleanup = () => { clearTimeout(timeout); delete window[callback]; script.remove(); };
        const timeout = setTimeout(() => { cleanup(); reject(Error('timeout')); }, 20000);
        window[callback] = result => { cleanup(); resolve(result); };
        script.onerror = () => { cleanup(); reject(Error('connection')); };
        script.src = endpoint + '?' + new URLSearchParams({action: 'tickets', token: session.token, callback: callback});
        document.head.appendChild(script);
      });
    }
    async function refresh() {
      if (loading || stopped || document.hidden) return;
      const current = getSupportSession();
      if (current.token !== session.token || !/^(ADMIN|ADMINISTRADOR|SOPORTE)$/.test(String(current.rol).trim().toUpperCase())) {
        stopped = true; updateCounts(0); alert.hidden = true; return;
      }
      loading = true;
      try {
        const result = await queryTickets();
        if (getSupportSession().token !== session.token) {
          stopped = true; updateCounts(0); alert.hidden = true; return;
        }
        if (!result || !result.ok || result.admin !== true) return;
        const pending = (result.rows || []).filter(row => row.estado === 'ABIERTO' || row.estado === 'EN_PROCESO');
        updateCounts(pending.length);
        launcher.setAttribute('aria-label', 'Abrir soporte ZimaTicket' + (pending.length ? ' ï¿½ ' + pending.length + ' tickets pendientes' : ''));
        const fresh = pending.filter(row => row.id && !seen.has(String(row.id)));
        attention = fresh;
        if (!pending.length) alert.hidden = true;
        if (!fresh.length) return;
        // No mostrar avisos encima del formulario mientras se registran tickets.
        if (/\/soporte\.html$/i.test(location.pathname)) { acknowledge(); return; }
        if (fresh.every(row => notified.has(String(row.id)))) return;
        alert.querySelector('strong').textContent = fresh.length === 1 ? 'Nuevo ZimaTicket' : fresh.length + ' nuevos ZimaTickets';
        alert.querySelector('p').textContent = fresh.length === 1
          ? String(fresh[0].nombre || fresh[0].usuario || 'Un usuario') + ': ' + String(fresh[0].titulo || 'Solicitud de soporte')
          : 'Hay nuevas solicitudes de soporte esperando revisiï¿½n del administrador.';
        alert.hidden = false;
        fresh.forEach(row => notified.add(String(row.id)));
        void ring();
      } catch (_) { /* Reintentar en la siguiente consulta sin interrumpir el trabajo. */ }
      finally { loading = false; }
    }
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('focus', refresh);
    window.addEventListener('storage', event => {
      if (event.key === key) {
        try { JSON.parse(event.newValue || '[]').forEach(id => seen.add(id)); } catch (_) {}
        attention = attention.filter(row => !seen.has(String(row.id)));
        alert.hidden = true;
      }
    });
    setInterval(refresh, 60000);
    setInterval(ring, 15000);
    void refresh();
  }

  function installResponsiveNavigation() {
    const sidebar = document.querySelector('.sidebar');
    let header = document.querySelector('.topbar-left,.topbar');
    if (!sidebar || document.body.classList.contains('embedded-edit')) return;
    if (!header) {
      header = document.createElement('header');
      header.className = 'zima-mobile-nav-bar';
      header.innerHTML = '<span class="zima-mobile-crumb"><span>Inicio /</span><strong></strong></span><span class="zima-mobile-user"><span class="zima-mobile-avatar"></span><span class="zima-mobile-user-copy"><strong></strong><small></small></span></span>';
      let anchor = document.querySelector('main');
      while (anchor && anchor.parentElement !== document.body) anchor = anchor.parentElement;
      document.body.insertBefore(header, anchor || document.body.firstChild);
      const page = location.pathname.split('/').pop() || 'dashboard.html';
      const period = new URLSearchParams(location.search).get('periodo');
      const titles = { 'consolidado-certificados.html': { dia: 'Reporte diario', mes: 'Reporte mensual', anio: 'Reporte anual' } };
      const label = titles[page]?.[period] || document.title.split(/[|Â·]/)[0].trim() || 'CERTISOFZIMA';
      header.querySelector('.zima-mobile-crumb strong').textContent = label;
      const profile = sidebar.querySelector('.cert-menu-profile');
      let identity = {};
      try { identity = JSON.parse(localStorage.getItem('ZIMA360_SESION') || '{}'); } catch (_) {}
      header.querySelector('.zima-mobile-user-copy strong').textContent = profile?.querySelector('.cert-menu-user')?.textContent || identity.nombre || identity.usuario || 'Usuario';
      header.querySelector('.zima-mobile-user-copy small').textContent = identity.granAdmin ? 'AdministraciÃ³n' : (identity.rol || 'Usuario');
      const avatar = profile?.querySelector('.cert-menu-avatar');
      if (avatar) header.querySelector('.zima-mobile-avatar').append(...Array.from(avatar.childNodes, node => node.cloneNode(true)));
      else if (identity.foto) { const image = document.createElement('img'); image.src = identity.foto; image.alt = ''; header.querySelector('.zima-mobile-avatar').appendChild(image); }
      const logout = document.createElement('button');
      logout.type = 'button'; logout.className = 'zima-mobile-logout'; logout.setAttribute('aria-label', 'Cerrar sesiÃ³n');
      logout.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 4H4v16h6v-2H6V6h4zm4 3-1.4 1.4 2.6 2.6H9v2h6.2l-2.6 2.6L14 17l5-5z"/></svg>';
      logout.addEventListener('click', function () { sidebar.querySelector('#logout')?.click(); });
      header.appendChild(logout);
    }
    document.body.classList.add('zima-responsive-nav');
    const compact = window.matchMedia('(max-width: 1180px)');
    sidebar.id = sidebar.id || 'zimaMainMenu';
    const toggle = document.getElementById('menuToggle') || document.createElement('button');
    toggle.type = 'button';
    toggle.classList.add('zima-menu-toggle');
    toggle.setAttribute('aria-controls', sidebar.id);
    toggle.removeAttribute('onclick');
    toggle.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg>';
    if (!toggle.parentElement) header.prepend(toggle);
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'zima-menu-close';
    close.setAttribute('aria-label', 'Cerrar menï¿½');
    close.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>';
    sidebar.prepend(close);
    const backdrop = document.createElement('div');
    backdrop.className = 'zima-nav-backdrop no-print';
    backdrop.hidden = true;
    document.body.appendChild(backdrop);
    function setOpen(open, restoreFocus) {
      const drawer = compact.matches || document.body.classList.contains('cert-workspace');
      document.body.classList.toggle('zima-drawer-nav', drawer);
      open = Boolean(open && drawer);
      document.body.classList.toggle('zima-nav-open', open);
      sidebar.classList.toggle('mobile-open', open);
      sidebar.inert = drawer && !open;
      if (drawer) sidebar.setAttribute('aria-hidden', String(!open));
      else sidebar.removeAttribute('aria-hidden');
      backdrop.hidden = !open;
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Cerrar menï¿½' : 'Abrir menï¿½');
      toggle.title = open ? 'Cerrar menï¿½' : 'Abrir menï¿½';
      if (open) close.focus();
      else if (restoreFocus) toggle.focus();
    }
    toggle.onclick = function () { setOpen(!document.body.classList.contains('zima-nav-open'), true); };
    close.onclick = backdrop.onclick = function () { setOpen(false, true); };
    sidebar.addEventListener('click', function (event) {
      if (event.target.closest('a[href], [role="tab"]')) setOpen(false, !!event.target.closest('[role="tab"]'));
    });
    document.addEventListener('keydown', function (event) {
      if (!document.body.classList.contains('zima-nav-open')) return;
      if (event.key === 'Escape') { setOpen(false, true); return; }
      if (event.key !== 'Tab') return;
      const items = Array.from(sidebar.querySelectorAll('a[href],button')).filter(function (el) {
        return !el.disabled && el.getClientRects().length;
      });
      const first = items[0], last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    });
    compact.addEventListener('change', function () { setOpen(false, false); });
    setOpen(false, false);
  }

  window.ZimaUI = {
    apiUrl: 'https://script.google.com/macros/s/AKfycbxFim-aVtqUTW-AkVCWFKkA9KYt5i38BBfV--xLh59UK13lMNKb86a8yG7QKFHCr8JbSg/exec',
    busy: busy,
    icon: icon,
    clearSession: clearSession,
    closeModal: closeModal,
    confirm: confirmDialog,
    playSaveSound: function() { return playWarningSound('success'); },
    confirmLogout: confirmLogout,
    escapeHtml: escapeHtml,
    fixMojibake: fixMojibake,
    notice: notice,
    toast: toast,
    openModal: openModal,
    repairVisibleText: repairVisibleText,
    renderAvatar: renderAvatar,
    reportSupport: reportSupport,
    sendSupportReport: sendSupportReport,
    getSupportSession: getSupportSession
  };

  const identityScript=document.createElement('script');identityScript.src='sistema-identidad.js?v=20261224-logo-menu1';identityScript.async=false;document.head.appendChild(identityScript);

  installWelcomeModal();

  function installNotifications() {
    if (!document.querySelector('.sidebar') || document.getElementById('zimaNotificationsScript')) return;
    const script = document.createElement('script');
    script.id = 'zimaNotificationsScript';
    script.src = 'notificaciones.js?v=20261216-15min1';
    document.head.appendChild(script);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      registerAppServiceWorker();
      installResponsiveNavigation();
      installNotifications();
      installSupportLauncher();
      repairVisibleText();
      watchTextRepairs();
    });
  } else {
    registerAppServiceWorker();
    installResponsiveNavigation();
    installNotifications();
    installSupportLauncher();
    repairVisibleText();
    watchTextRepairs();
  }
})();
