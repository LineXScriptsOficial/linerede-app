/* Line Rede - modo claro e escuro.
   Fica no <head> para aplicar o tema antes de a página aparecer (sem piscar).
   A escolha fica salva no navegador da pessoa. O padrão é o modo escuro. */
(function () {
  var CHAVE = 'lr_tema', raiz = document.documentElement;
  function salvo() { try { return localStorage.getItem(CHAVE) === 'light' ? 'light' : 'dark'; } catch (e) { return 'dark'; } }
  function aplicar(tema) {
    if (tema === 'light') raiz.setAttribute('data-theme', 'light'); else raiz.removeAttribute('data-theme');
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', tema === 'light' ? '#ffffff' : '#000000');
    var rotulo = tema === 'light' ? 'Mudar para o modo escuro' : 'Mudar para o modo claro';
    var botoes = document.querySelectorAll('[data-tema-alternar]');
    for (var i = 0; i < botoes.length; i++) { botoes[i].setAttribute('aria-label', rotulo); botoes[i].setAttribute('title', rotulo); }
  }
  function alternar() {
    var novo = raiz.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
    try { localStorage.setItem(CHAVE, novo); } catch (e) {}
    raiz.classList.add('tema-trocando');
    aplicar(novo);
    setTimeout(function () { raiz.classList.remove('tema-trocando'); }, 320);
  }
  aplicar(salvo());
  window.alternarTema = alternar;

  var ICONES = '<svg class="tema-lua" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>' +
    '<svg class="tema-sol" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';

  function montar() {
    // Páginas que não trazem o botão pronto ganham um: na barra do topo ou, no login/cadastro, no canto da tela
    if (!document.querySelector('[data-tema-alternar]')) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'tema-btn'; b.setAttribute('data-tema-alternar', ''); b.innerHTML = ICONES;
      var barra = document.querySelector('.navbar .nav-actions');
      if (barra) barra.insertBefore(b, barra.firstChild);
      else { b.className += ' flutuante'; document.body.appendChild(b); }
    }
    document.addEventListener('click', function (e) {
      var alvo = e.target.closest ? e.target.closest('[data-tema-alternar]') : null;
      if (alvo) { e.preventDefault(); alternar(); }
    });
    aplicar(salvo());
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', montar); else montar();
  // Outra aba mudou o tema: acompanha
  window.addEventListener('storage', function (e) { if (e.key === CHAVE) aplicar(salvo()); });
})();
