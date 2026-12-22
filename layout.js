const cfg = require('./config');

const LOGO = '<span class="brand-icon"><img src="/img/logo.png" alt="Line Rede" class="brand-logo"></span>';

function header(ativo) {
  const blog = cfg.siteMode === 'blog';
  const item = (href, txt, key) => `<li><a href="${href}"${ativo === key ? ' style="color:var(--text-primary);"' : ''}>${txt}</a></li>`;
  const links = blog
    ? [item('/', 'Início', 'home'), item('/#categorias', 'Categorias', 'cat'), item('/sobre', 'Sobre Nós', 'sobre'), item('/contato', 'Contato', 'contato')]
    : [item('/', 'Início', 'home'), item('/sobre', 'Sobre', 'sobre'), item('/contato', 'Contato', 'contato')];
  const acoes = blog ? '' : `
      <div class="nav-actions">
        <a href="/login" class="btn btn-ghost">Entrar</a>
        <a href="/cadastro" class="btn btn-primary btn-sm">Criar conta</a>
      </div>`;
  return `<header class="navbar">
    <div class="container navbar-inner">
      <a href="/" class="brand">${LOGO} Line Rede</a>
      <ul class="nav-links">${links.join('')}</ul>${acoes}
    </div>
  </header>`;
}

function footer() {
  const blog = cfg.siteMode === 'blog';
  const links = blog
    ? ['<a href="/">Início</a>', '<a href="/#categorias">Categorias</a>', '<a href="/sobre">Sobre Nós</a>', '<a href="/contato">Contato</a>', '<a href="/privacidade">Política de Privacidade</a>', '<a href="/termos">Termos de Uso</a>']
    : ['<a href="/">Início</a>', '<a href="/privacidade">Privacidade</a>', '<a href="/termos">Termos de Uso</a>', '<a href="/contato">Contato</a>'];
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
