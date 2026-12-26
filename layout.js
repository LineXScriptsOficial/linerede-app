const cfg = require('./config');

const LOGO = '<span class="brand-icon"><img src="/img/logo-line.png" alt="Line Rede" class="brand-logo"></span>';

function header(ativo) {
  const item = (href, txt, key) => `<li><a href="${href}"${ativo === key ? ' style="color:var(--text-primary);"' : ''}>${txt}</a></li>`;
  const links = [item('/', 'Início', 'home'), item('/sobre', 'Sobre', 'sobre'), item('/contato', 'Contato', 'contato')];
  return `<header class="navbar">
    <div class="container navbar-inner">
      <a href="/" class="brand">${LOGO}</a>
      <ul class="nav-links">${links.join('')}</ul>
      <div class="nav-actions">
        <a href="/login" class="btn btn-ghost">Entrar</a>
        <a href="/cadastro" class="btn btn-primary btn-sm">Criar conta</a>
      </div>
    </div>
  </header>`;
}

function footer() {
  const links = ['<a href="/">Início</a>', '<a href="/sobre">Sobre</a>', '<a href="/privacidade">Privacidade</a>', '<a href="/termos">Termos de Uso</a>', '<a href="/contato">Contato</a>'];
  return `<footer class="footer">
    <div class="container footer-bottom" style="border-top:none;padding-top:0;">
      <span>© ${new Date().getFullYear()} Line Rede - Todos os direitos reservados.</span>
      <div style="display:flex;gap:18px;flex-wrap:wrap;">${links.join('')}</div>
    </div>
  </footer>`;
}

// Aviso de cookies (LGPD). Para tráfego do Espaço Econômico Europeu/Reino Unido, o Google exige uma CMP certificada.
const AVISO_COOKIES = `<div id="aviso-cookies" role="dialog" aria-live="polite" aria-label="Aviso de cookies">
    <span>Usamos cookies para o funcionamento do site, estatísticas e anúncios. Veja a <a href="/privacidade">Política de Privacidade</a>.</span>
    <button type="button" id="aceitar-cookies">Entendi</button>
  </div>
  <script>
    (function () {
      var k = 'wl_cookies_ok', el = document.getElementById('aviso-cookies');
      try { if (!localStorage.getItem(k)) el.style.display = 'flex'; } catch (e) { el.style.display = 'flex'; }
      document.getElementById('aceitar-cookies').onclick = function () { try { localStorage.setItem(k, '1'); } catch (e) {} el.style.display = 'none'; };
    })();
  </script>`;

module.exports = { header, footer: () => footer() + '\n  ' + AVISO_COOKIES };
