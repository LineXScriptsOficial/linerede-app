// QR Code opcional por link e tamanho de letra do painel. As escolhas ficam neste aparelho.
(function () {
  const ler = (k, p) => { try { return JSON.parse(localStorage.getItem(k)) || p; } catch (_) { return p; } };
  const gravar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} };

  const letra = document.getElementById('tamanhoLetra');
  const aplicar = (v) => { const a = document.querySelector('.dash-content'); if (a) a.style.zoom = v; };
  if (letra) {
    letra.value = ler('lr-letra', '1'); aplicar(letra.value);
    letra.onchange = () => { gravar('lr-letra', letra.value); aplicar(letra.value); window.dispatchEvent(new Event('resize')); };
  }

  const lista = document.getElementById('listaLinks');
  if (!lista) return;
  let ativos = ler('lr-qr', []);

  function mostrar(card) {
    const id = card.dataset.id, ligado = ativos.includes(id), botao = card.querySelector('[data-acao="qr"]');
    botao.classList.toggle('qr-ligado', ligado);
    botao.title = ligado ? 'Desativar QR Code' : 'Ativar QR Code';
    botao.setAttribute('aria-pressed', ligado);
    const caixa = card.querySelector('.qr-caixa');
    if (!ligado) { if (caixa) caixa.remove(); return; }
    if (caixa) return;
    const a = card.querySelector('.link-short a');
    const qr = qrcode(0, 'M');
    qr.addData(location.protocol + '//' + a.textContent.trim());
    qr.make();
    const img = qr.createDataURL(6, 24);
    card.insertAdjacentHTML('beforeend', `<div class="qr-caixa"><img src="${img}" alt="QR Code do link" width="132" height="132">
      <a class="btn btn-secondary btn-sm" download="qrcode-${id}.gif" href="${img}">Baixar QR Code</a></div>`);
  }

  function decorar() {
    lista.querySelectorAll('.link-card').forEach((card) => {
      if (card.querySelector('[data-acao="qr"]')) return;
      card.querySelector('.action-btns').insertAdjacentHTML('afterbegin', '<button type="button" class="icon-btn" data-acao="qr" aria-label="QR Code">QR</button>');
      mostrar(card);
    });
  }
  lista.addEventListener('click', (e) => {
    const b = e.target.closest('[data-acao="qr"]'); if (!b) return;
    const card = b.closest('.link-card'), id = card.dataset.id;
    ativos = ativos.includes(id) ? ativos.filter((x) => x !== id) : [...ativos, id];
    gravar('lr-qr', ativos); mostrar(card);
  });
  new MutationObserver(decorar).observe(lista, { childList: true });
  decorar();
})();
