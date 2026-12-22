(function () {
  if (window.LR) return;
  var ENTRADA = 520, ABA = 380, NAV = 280;
  var inicio = Date.now(), pronto = false, timer = null, subTimer = null;

  var el = document.createElement('div');
  el.id = 'lr-loader';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = '<div class="lr-card"><div class="lr-logo"><div class="lr-halo"></div><div class="lr-arco"></div><div class="lr-arco2"></div><img src="/img/logo.png" alt=""></div>' +
    '<div class="lr-txt"><div class="lr-titulo"><span id="lr-t">Carregando</span><b>.</b><b>.</b><b>.</b></div><div class="lr-sub" id="lr-s"></div></div>' +
    '<div class="lr-barra"><i></i></div></div>';
  document.documentElement.appendChild(el);
  var tEl = el.querySelector('#lr-t'), sEl = el.querySelector('#lr-s');

  var SUBS = ['Buscando seus dados', 'Montando a interface', 'Quase pronto'];
  function texto(t, sub) {
    tEl.textContent = t || 'Carregando';
    clearInterval(subTimer);
    var i = 0;
    sEl.textContent = sub || SUBS[0];
    if (!sub) subTimer = setInterval(function () { i = (i + 1) % SUBS.length; sEl.textContent = SUBS[i]; }, 650);
  }
  function mostrar(t, sub) { clearTimeout(timer); texto(t, sub); el.classList.remove('lr-oculto'); }
  function ocultar() { el.classList.add('lr-oculto'); setTimeout(function () { clearInterval(subTimer); }, 400); }

  var ROTAS = { '/login': 'Abrindo login', '/login.html': 'Abrindo login', '/cadastro': 'Abrindo cadastro', '/cadastro.html': 'Abrindo cadastro',
    '/dashboard': 'Carregando seu painel', '/dashboard.html': 'Carregando seu painel', '/admin': 'Carregando painel admin', '/': 'Carregando in\u00edcio',
    '/blog': 'Carregando revista', '/sobre': 'Carregando p\u00e1gina', '/contato': 'Carregando p\u00e1gina' };
  function rotulo(path) { return ROTAS[path] || (path.indexOf('/blog/') === 0 ? 'Carregando artigo' : 'Carregando p\u00e1gina'); }

  mostrar(rotulo(location.pathname));
  function aposCarregar() {
    pronto = true;
    timer = setTimeout(ocultar, Math.max(0, ENTRADA - (Date.now() - inicio)));
  }
  if (document.readyState === 'complete') aposCarregar(); else window.addEventListener('load', aposCarregar);
  setTimeout(function () { if (!pronto) aposCarregar(); }, 5000);
  window.addEventListener('pageshow', function (e) { if (e.persisted) { pronto = true; ocultar(); } });

  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download')) return;
    var h = a.getAttribute('href');
    if (!h || h.charAt(0) === '#' || /^(mailto:|tel:|javascript:)/i.test(h)) return;
    var u; try { u = new URL(a.href, location.href); } catch (_) { return; }
    if (u.origin !== location.origin) return;
    if (u.pathname === location.pathname && u.search === location.search) return;
    e.preventDefault();
    mostrar(a.getAttribute('data-load') || rotulo(u.pathname));
    setTimeout(function () { location.href = u.href; }, NAV);
  }, true);

  // Troca de aba: fn pode devolver uma Promise (o loader some quando os dados chegam, mínimo ABA ms)
  function durante(fn, titulo) {
    if (!pronto || !el.classList.contains('lr-oculto')) { fn(); return; }
    var t0 = Date.now();
    mostrar(titulo);
    setTimeout(function () {
      var r; try { r = fn(); } catch (_) { r = null; }
      Promise.resolve(r).catch(function () {}).then(function () {
        setTimeout(ocultar, Math.max(0, ABA - (Date.now() - t0)));
      });
    }, 60);
  }
  window.LR = { mostrar: mostrar, ocultar: ocultar, durante: durante };
})();
