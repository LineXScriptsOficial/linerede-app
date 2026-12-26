(function () {
  try {
    var q = new URLSearchParams(window.location.search);
    var k = q.get('k');
    if (!k) return; // visitante normal: artigo puro, nada é alterado

    var payload = null;
    try { payload = JSON.parse(atob(k.split('.')[0].replace(/-/g, '+').replace(/_/g, '/'))); } catch (e) {}
    if (!payload || !payload.s || !payload.n) return;

    var step = parseInt(payload.s, 10), total = parseInt(payload.n, 10);
    var sc = document.currentScript || document.querySelector('script[src*="safelink.js"]');
    var API = window.location.origin;
    try { if (sc && sc.src) API = new URL(sc.src, window.location.href).origin; } catch (e) {}
    var MIN = __MIN__;
    var slugAtual = decodeURIComponent((window.location.pathname.split('/').filter(Boolean).pop() || ''));

    var m = document.createElement('meta'); m.name = 'robots'; m.content = 'noindex, nofollow'; document.head.appendChild(m);

    var css = document.createElement('style');
    css.textContent =
      'body{padding-top:44px!important}' +
      '#lr-step-bar{position:fixed;top:0;left:0;right:0;z-index:2147483000;height:44px;box-sizing:border-box;background:#000;color:#fff;font:700 13px/1 system-ui,-apple-system,Segoe UI,sans-serif;letter-spacing:.06em;padding:0 18px;display:flex;align-items:center;justify-content:space-between;gap:12px;border-bottom:1px solid #262626}' +
      '#lr-step-bar .lr-prog{position:absolute;left:0;bottom:-1px;height:2px;background:#fff;transition:width .6s ease}' +
      '#lr-safelink-wrap{margin:180px auto;padding:0 16px;box-sizing:border-box;max-width:440px;width:100%;clear:both;font-family:system-ui,-apple-system,Segoe UI,sans-serif}' +
      '#lr-safelink-card{background:#0a0a0a;border:1px solid #2a2a2a;border-radius:16px;padding:28px 24px;text-align:center;color:#fafafa;box-shadow:0 12px 40px rgba(0,0,0,.45)}' +
      '#lr-count{width:76px;height:76px;margin:0 auto 16px;border-radius:50%;border:3px solid #333;display:flex;align-items:center;justify-content:center;font-size:1.5rem;font-weight:800;background:#000;color:#fff}' +
      '#lr-wait{color:#a3a3a3;font-size:.92rem;margin:0 0 14px}' +
      '#lr-bar{height:6px;background:#1f1f1f;border-radius:999px;overflow:hidden;margin-bottom:18px}' +
      '#lr-bar>i{display:block;height:100%;width:0;background:#fff;transition:width 1s linear}' +
      '#lr-btn{display:none;width:100%;padding:14px 20px;background:#fff;color:#000;border:0;border-radius:10px;font-weight:800;cursor:pointer;font-size:15px}' +
      '#lr-btn:disabled{opacity:.6;cursor:wait}';
    document.head.appendChild(css);

    var bar = document.createElement('div');
    bar.id = 'lr-step-bar';
    bar.innerHTML = '<span>ETAPA ' + step + ' de ' + total + '</span><span>' + Math.min(100, Math.round((step - 1) / total * 100)) + '% conclu\u00eddo</span><div class="lr-prog" style="width:' + Math.min(100, Math.round((step - 1) / total * 100)) + '%"></div>';
    document.documentElement.appendChild(bar);

    var wrap = document.createElement('div');
    wrap.id = 'lr-safelink-wrap';
    wrap.innerHTML = '<div id="lr-safelink-card"><div id="lr-count">' + MIN + '</div><p id="lr-wait">Aguarde um momento... Preparando seu link</p><div id="lr-bar"><i></i></div><button type="button" id="lr-btn">Continuar \u2192</button></div>';

    // Posição: ~75% do texto, o mais longe possível dos blocos de anúncio (.ad-container / .ad-preview)
    function posicionar() {
      var corpo = document.querySelector('.article-body') || document.querySelector('article') || document.body;
      var filhos = Array.prototype.slice.call(corpo.children).filter(function (el) { return el.id !== 'lr-safelink-wrap'; });
      if (filhos.length < 3) { corpo.appendChild(wrap); return; }
      var ehAd = function (el) { return !!el && (el.matches('.ad-container, .ad-preview') || !!el.querySelector('.ad-container, .ad-preview')); };
      var alvo = Math.min(filhos.length - 1, Math.floor(filhos.length * 0.75));
      var melhor = alvo, melhorDist = -1;
      for (var i = 1; i < filhos.length; i++) {
        if (ehAd(filhos[i])) continue;
        var d = 99;
        for (var j = 0; j < filhos.length; j++) if (ehAd(filhos[j])) d = Math.min(d, Math.abs(i - j));
        var score = Math.min(d, 4) * 10 - Math.abs(i - alvo);
        if (score > melhorDist) { melhorDist = score; melhor = i; }
      }
      filhos[melhor].parentNode.insertBefore(wrap, filhos[melhor]);
    }

    function iniciar() {
      posicionar();
      var elC = document.getElementById('lr-count'), btn = document.getElementById('lr-btn'),
          wait = document.getElementById('lr-wait'), fill = document.querySelector('#lr-bar>i');

      function erro(msg) { if (wait) wait.textContent = msg; if (elC) elC.textContent = '!'; if (fill) fill.style.width = '0'; }

      function post(rota, corpo) {
        return fetch(API + rota, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) })
          .then(function (r) { return r.json().then(function (d) { d.__status = r.status; return d; }); });
      }

      post('/api/step/info', { k: k }).then(function (d) {
        if (!d || !d.sucesso) { erro((d && d.erro) || 'Link expirado. Clique no link original novamente.'); return; }
        MIN = Number(d.min) || MIN;
        var restante = MIN;
        if (elC) elC.textContent = restante;
        var passos = 0;
        var timer = setInterval(function () {
          if (document.visibilityState !== 'visible' || restante <= 0) return;
          restante--; passos++;
          if (elC) elC.textContent = restante;
          if (fill) fill.style.width = Math.round(passos / MIN * 100) + '%';
          if (restante <= 0) {
            clearInterval(timer);
            if (wait) wait.textContent = 'Pronto! Voc\u00ea j\u00e1 pode continuar.';
            if (btn) btn.style.display = 'block';
          }
        }, 1000);
      }).catch(function () { erro('Falha de conex\u00e3o. Recarregue a p\u00e1gina.'); });

      if (btn) btn.addEventListener('click', function () {
        btn.disabled = true; btn.textContent = 'Carregando...';
        post('/api/step/verify', { k: k, slug: slugAtual }).then(function (d) {
          if (d && d.sucesso && (d.next || d.destino)) { window.location.href = d.next || d.destino; return; }
          btn.disabled = false; btn.textContent = 'Tentar novamente';
          if (wait) wait.textContent = (d && d.erro) || 'N\u00e3o foi poss\u00edvel continuar.';
        }).catch(function () { btn.disabled = false; btn.textContent = 'Tentar novamente'; });
      });
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
  } catch (err) { /* silencioso */ }
})();
