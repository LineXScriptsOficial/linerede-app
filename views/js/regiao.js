(function () {
  const T = `Novo Link|New link|Nuevo enlace
Painel|Panel|Panel
Meus Links|My links|Mis enlaces
Saques|Withdrawals|Retiros
Ganhe mais|Earn more|Gana más
Convide e Ganhe|Invite and earn|Invita y gana
Conta|Account|Cuenta
Nível e Verificação|Level and verification|Nivel y verificación
Configurações|Settings|Configuración
Suporte|Support|Soporte
Modo claro|Light mode|Modo claro
Modo escuro|Dark mode|Modo oscuro
Sair da conta|Log out|Cerrar sesión
Ranking|Ranking|Clasificación
Mês atual|This month|Mes actual
Mês anterior|Last month|Mes anterior
Hoje|Today|Hoy
Ontem|Yesterday|Ayer
Selecionar período|Custom period|Elegir período
Aplicar|Apply|Aplicar
Saldo disponível:|Available balance:|Saldo disponible:
Cliques|Clicks|Clics
no período|in this period|en el período
Cliques concluídos|Completed clicks|Clics completados
CPM médio|Average CPM|CPM medio
A cada 1.000 cliques|Per 1,000 clicks|Por cada 1.000 clics
Performance dos Links|Link performance|Rendimiento de enlaces
Concluídos|Completed|Completados
Ganhos|Earnings|Ganancias
Total no período|Period total|Total del período
Média por dia|Daily average|Promedio diario
Melhor dia|Best day|Mejor día
Nome do Link|Link name|Nombre del enlace
Link para encurtar|Link to shorten|Enlace para acortar
Final do link (opcional)|Link ending (optional)|Final del enlace (opcional)
Etapas|Steps|Etapas
Encurtar link|Shorten link|Acortar enlace
Links criados|Links created|Enlaces creados
Ativos|Active|Activos
Pausados|Paused|Pausados
Todos|All|Todos
País|Country|País
País e idioma|Country and language|País e idioma
Define sua bandeira local|Sets your local flag|Define tu bandera local
Nível|Level|Nivel
Tamanho da letra|Text size|Tamaño de letra
Pequena|Small|Pequeña
Normal|Normal|Normal
Grande|Large|Grande
Muito grande|Extra large|Muy grande
Baixar QR Code|Download QR Code|Descargar código QR
Classificação de usuários|User ranking|Clasificación de usuarios
Ordene por saldo, cliques ou links encurtados|Sort by balance, clicks or shortened links|Ordena por saldo, clics o enlaces acortados
Saldo|Balance|Saldo
Links|Links|Enlaces
Seus ganhos|Your earnings|Tus ganancias
Posição|Position|Posición
Usuário|User|Usuario
Meu país|My country|Mi país
Universal|Worldwide|Mundial
Sua posição|Your position|Tu posición
Ainda não há usuários neste ranking.|No users in this ranking yet.|Todavía no hay usuarios en esta clasificación.
Criar conta|Create account|Crear cuenta
E-mail|Email|Correo
Senha|Password|Contraseña`.split('\n').map((l) => l.split('|'));
  const $ = (id) => document.getElementById(id);
  const api = async (u, o) => {
    const r = await fetch(u, { headers: { Accept: 'application/json', 'Content-Type': 'application/json' }, ...o });
    const d = await r.json(); if (!r.ok) throw new Error(d.erro); return d;
  };
  const nomes = (c) => new Intl.DisplayNames([document.documentElement.lang || 'pt-br'], { type: 'region' }).of(c);
  const bandeira = (p) => `<img src="https://flagcdn.com/w40/${p.toLowerCase()}.png" alt="${nomes(p)}" title="${nomes(p)}" width="20" style="vertical-align:middle;margin-right:6px">`;
  let obs, P, pais = 'BR', escopo = 'local', por = 'saldo';

  function traduzir(lang) {
    if (obs) obs.disconnect();
    document.documentElement.lang = lang === 'pt' ? 'pt-br' : lang;
    if (lang === 'pt') return;
    const i = lang === 'en' ? 1 : 2, m = new Map(T.map((t) => [t[0], t[i]]));
    const passar = () => {
      const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      let n; while ((n = w.nextNode())) {
        const k = n.nodeValue.trim(), v = m.get(k);
        if (v && v !== k) n.nodeValue = n.nodeValue.replace(k, v);
      }
    };
    passar();
    obs = new MutationObserver(passar);
    obs.observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  async function ranking() {
    const box = $('rankLista'); if (!box) return;
    document.querySelectorAll('[data-escopo]').forEach((b) => b.className = 'btn ' + (b.dataset.escopo === escopo ? 'btn-primary' : 'btn-secondary') + ' btn-sm');
    document.querySelectorAll('[data-por]').forEach((b) => b.className = 'btn btn-sm ' + (b.dataset.por === por ? 'btn-primary' : 'btn-secondary'));
    box.textContent = '...';
    try {
      const d = await api('/regiao/lista?escopo=' + escopo + '&por=' + por);
      const valor = (v) => 'R$ ' + v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      const num = (v) => v.toLocaleString('pt-BR');
      const linha = (u) => `<tr class="${u.eu ? 'eu' : ''}"><td>${u.pos}º</td>
        <td>${bandeira(u.pais)}${u.nome.replace(/[&<>"]/g, (c) => '&#' + c.charCodeAt(0) + ';')} ${u.verificado ? ICONE_VERIFICADO : ''}</td>
        <td>${u.nivel}</td><td>${valor(u.saldo)}</td><td>${num(u.cliques)}</td><td>${num(u.links)}</td></tr>`;
      const linhas = d.eu && d.eu.pos > 50 ? [...d.top, d.eu] : d.top;
      const resumo = (rotulo, v) => `<div><span>${rotulo}</span><strong>${v}</strong></div>`;
      const eu = d.eu;
      box.innerHTML = `<div class="rank-resumo">${resumo('Sua posição', d.eu ? d.eu.pos + 'º' : '-')}${resumo('Saldo', eu ? valor(eu.saldo) : '-')}${resumo('Cliques', eu ? num(eu.cliques) : '-')}${resumo('Links', eu ? num(eu.links) : '-')}</div>` + (linhas.length
        ? `<div class="rank-rolagem"><table class="rank-tabela">
            <thead><tr><th>Posição</th><th>Usuário</th><th>Nível</th><th>Saldo</th><th>Cliques</th><th>Links</th></tr></thead>
            <tbody>${linhas.map(linha).join('')}</tbody></table></div>
          <input type="range" class="rank-barra" min="0" value="0" aria-label="Arrastar tabela para o lado">`
        : '<p>Ainda não há usuários neste ranking.</p>');
      ajustarBarra();
    } catch (e) { box.textContent = e.message || 'Erro ao carregar o ranking.'; }
  }
  // Barra de arrastar: aparece só quando a tabela não cabe na tela
  function ajustarBarra() {
    const area = document.querySelector('.rank-rolagem'), barra = document.querySelector('.rank-barra');
    if (!area || !barra || !area.clientWidth) return;
    const sobra = area.scrollWidth - area.clientWidth;
    barra.hidden = false;
    barra.max = sobra;
    barra.value = area.scrollLeft;
    barra.oninput = () => { area.scrollLeft = barra.value; };
    area.onscroll = () => { barra.value = area.scrollLeft; };
  }
  window.addEventListener('resize', ajustarBarra);
  window.LRRanking = ranking;

  async function iniciar() {
    P = await api('/regiao/paises');
    const sel = $('pais'); if (!sel) return;
    const opcoes = () => {
      const atual = sel.value;
      sel.innerHTML = Object.keys(P).map((c) => [c, nomes(c)]).sort((x, y) => x[1].localeCompare(y[1]))
        .map(([c, n]) => `<option value="${c}">${n}</option>`).join('');
      sel.value = atual || pais;
    };
    opcoes();
    const logado = !!$('tab-ranking');
    if (logado) pais = (await api('/regiao/eu')).pais;
    sel.value = pais;
    traduzir(P[pais]);
    opcoes();
    if (logado) {
      $('minhaBandeira').innerHTML = bandeira(pais);
      document.querySelectorAll('[data-escopo]').forEach((b) => b.onclick = () => { escopo = b.dataset.escopo; ranking(); });
      document.querySelectorAll('[data-por]').forEach((b) => b.onclick = () => { por = b.dataset.por; ranking(); });
    }
    sel.onchange = async () => {
      if (!logado) return traduzirNovo(sel.value);
      try { await api('/regiao/pais', { method: 'PUT', body: JSON.stringify({ pais: sel.value }) }); location.reload(); }
      catch (e) { alert(e.message); }
    };
    // No cadastro, voltar ao português exige recarregar os textos originais
    function traduzirNovo(c) {
      if (document.documentElement.lang !== 'pt-br') { sessionStorage.setItem('pais', c); return location.reload(); }
      traduzir(P[c]);
    }
    const salvo = !logado && sessionStorage.getItem('pais');
    if (salvo && P[salvo]) { sel.value = salvo; traduzir(P[salvo]); }
  }
  iniciar().catch((e) => console.error('Região:', e));
})();
