// Botão de ver/esconder em todo campo de senha
document.addEventListener('DOMContentLoaded', function () {
  var aberto = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  var riscado = aberto.replace('</svg>', '<path d="M3 3l18 18"/></svg>');
  document.querySelectorAll('input[type="password"]').forEach(function (campo) {
    var caixa = document.createElement('div');
    caixa.style.cssText = 'position:relative;width:100%';
    campo.parentNode.insertBefore(caixa, campo);
    caixa.appendChild(campo);
    campo.style.paddingRight = '48px';
    var b = document.createElement('button');
    b.type = 'button';
    b.style.cssText = 'position:absolute;z-index:2;right:5px;top:50%;transform:translateY(-50%);width:36px;height:34px;display:grid;place-items:center;padding:0;background:var(--bg-elevated);border:1px solid var(--border-strong);border-radius:8px;color:var(--text-primary);cursor:pointer';
    function pintar() {
      var ver = campo.type === 'text';
      b.innerHTML = ver ? riscado : aberto;
      b.setAttribute('aria-label', ver ? 'Esconder senha' : 'Mostrar senha');
    }
    b.onclick = function () { campo.type = campo.type === 'password' ? 'text' : 'password'; pintar(); };
    pintar();
    caixa.appendChild(b);
  });
});
