// Configurações do site guardadas no banco (tabela "configuracoes").
// O painel admin grava aqui e o encurtador lê: é isso que liga os dois.
const db = require('./db');
const conta = require('./conta');

const PADRAO = {
  // Manutenção e travas
  manutencao: '0',
  manutencao_mensagem: 'Estamos fazendo melhorias no sistema. Voltamos em breve.',
  manutencao_previsao: '',
  cadastros_abertos: '1',
  criacao_links_aberta: '1',
  saques_abertos: '1',
  links_ativos: '1',
  // Financeiro (vazio = usa o valor do .env do encurtador)
  ecpm: '',
  saque_minimo: '',
  indicacao_percentual: '',
  saque_dia_inicio: '1',
  saque_dia_fim: '6',
  // Selos por tempo de conta
  selo_intermediario_dias: String(conta.REGRAS_PADRAO.selo_intermediario_dias),
  selo_veterano_dias: String(conta.REGRAS_PADRAO.selo_veterano_dias),
  // Níveis
  niveis: JSON.stringify(conta.NIVEIS_PADRAO),
  // Verificação
  verif_bonus: '5',
  verif_saque_minimo: '10',
  verif_automatica: '0',
  verif_min_dias: String(conta.REGRAS_PADRAO.verif_min_dias),
  verif_min_cliques: String(conta.REGRAS_PADRAO.verif_min_cliques),
  verif_min_links: String(conta.REGRAS_PADRAO.verif_min_links),
  verif_min_saques: String(conta.REGRAS_PADRAO.verif_min_saques),
  verif_exige_pix: '1',
  verif_exige_foto: '0'
};

const BOOLEANOS = ['manutencao', 'cadastros_abertos', 'criacao_links_aberta', 'saques_abertos', 'links_ativos', 'verif_automatica', 'verif_exige_pix', 'verif_exige_foto'];
const VALIDADE_MS = 8000;

let cache = { ...PADRAO };
let carregadoEm = 0;
let ativo = false;
let emCurso = null;

async function garantir() {
  await db.query(`CREATE TABLE IF NOT EXISTS configuracoes (
    chave VARCHAR(60) NOT NULL PRIMARY KEY,
    valor TEXT NULL,
    atualizado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP)`);
  ativo = true;
  await recarregar();
}

async function recarregar() {
  const [rows] = await db.query('SELECT chave, valor FROM configuracoes');
  const novo = { ...PADRAO };
  for (const r of rows) if (r.chave in PADRAO && r.valor != null) novo[r.chave] = String(r.valor);
  cache = novo;
  carregadoEm = Date.now();
}

// Recarrega do banco quando o cache passou da validade (no máximo uma leitura a cada 8 segundos)
async function atualizar() {
  if (!ativo || Date.now() - carregadoEm < VALIDADE_MS) return;
  if (!emCurso) emCurso = recarregar().catch((e) => console.error('Configurações:', e.message)).finally(() => { emCurso = null; });
  await emCurso;
}

function texto(chave) {
  if (ativo && Date.now() - carregadoEm >= VALIDADE_MS) atualizar();
  return cache[chave] == null ? '' : String(cache[chave]);
}
function ligado(chave) { return texto(chave) === '1'; }
function numero(chave, padrao) {
  const bruto = texto(chave).replace(',', '.').trim();
  if (bruto === '') return padrao;
  const n = parseFloat(bruto);
  return Number.isFinite(n) ? n : padrao;
}
function niveis() {
  try { return conta.normalizarNiveis(JSON.parse(texto('niveis'))); } catch (_) { return conta.normalizarNiveis(null); }
}
function regras() {
  return {
    selo_intermediario_dias: numero('selo_intermediario_dias', conta.REGRAS_PADRAO.selo_intermediario_dias),
    selo_veterano_dias: numero('selo_veterano_dias', conta.REGRAS_PADRAO.selo_veterano_dias),
    verif_min_dias: numero('verif_min_dias', conta.REGRAS_PADRAO.verif_min_dias),
    verif_min_cliques: numero('verif_min_cliques', conta.REGRAS_PADRAO.verif_min_cliques),
    verif_min_links: numero('verif_min_links', conta.REGRAS_PADRAO.verif_min_links),
    verif_min_saques: numero('verif_min_saques', conta.REGRAS_PADRAO.verif_min_saques),
    verif_exige_pix: ligado('verif_exige_pix'),
    verif_exige_foto: ligado('verif_exige_foto')
  };
}
function todas() {
  const o = {};
  for (const k of Object.keys(PADRAO)) o[k] = texto(k);
  o.niveis = niveis();
  return o;
}

function lerNumero(v) {
  let s = String(v == null ? '' : v).trim().replace(/[^\d,.\-]/g, '');
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  return s === '' ? NaN : parseFloat(s);
}

// Confere os valores enviados pelo admin. Devolve { ok, valores } ou { ok: false, erro }.
// "atuais" são os valores já salvos (para conferir pares como dia inicial/final).
function validar(entrada, atuais = cache) {
  const e = entrada && typeof entrada === 'object' ? entrada : {};
  const v = {};
  const falha = (erro) => ({ ok: false, erro });
  for (const k of Object.keys(e)) if (!(k in PADRAO)) return falha(`Configuração desconhecida: ${k}`);

  for (const k of BOOLEANOS) {
    if (k in e) v[k] = e[k] === true || e[k] === 1 || e[k] === '1' || e[k] === 'true' ? '1' : '0';
  }
  if ('manutencao_mensagem' in e) {
    const t = String(e.manutencao_mensagem || '').trim().slice(0, 500);
    if (t.length < 5) return falha('Escreva a mensagem que aparece durante a manutenção.');
    v.manutencao_mensagem = t;
  }
  if ('manutencao_previsao' in e) v.manutencao_previsao = String(e.manutencao_previsao || '').trim().slice(0, 80);

  const faixa = (k, min, max, nome, vazioPermitido, casas) => {
    if (!(k in e)) return null;
    if (vazioPermitido && String(e[k] == null ? '' : e[k]).trim() === '') { v[k] = ''; return null; }
    const n = lerNumero(e[k]);
    if (!Number.isFinite(n) || n < min || n > max) return `${nome}: informe um valor entre ${min} e ${max}.`;
    v[k] = casas ? String(Number(n.toFixed(casas))) : String(Math.floor(n));
    return null;
  };
  const erros = [
    faixa('ecpm', 0.01, 1000, 'CPM', true, 4),
    faixa('saque_minimo', 1, 100000, 'Saque mínimo', true, 2),
    faixa('indicacao_percentual', 0, 50, 'Comissão de convite', true, 2),
    faixa('saque_dia_inicio', 1, 31, 'Primeiro dia de saque', false),
    faixa('saque_dia_fim', 1, 31, 'Último dia de saque', false),
    faixa('selo_intermediario_dias', 1, 3650, 'Dias para Intermediário', false),
    faixa('selo_veterano_dias', 2, 3650, 'Dias para Veterano', false),
    faixa('verif_bonus', 0, 100, 'Bônus do verificado', false, 2),
    faixa('verif_saque_minimo', 1, 100000, 'Saque mínimo do verificado', false, 2),
    faixa('verif_min_dias', 0, 3650, 'Dias mínimos de conta', false),
    faixa('verif_min_cliques', 0, 100000000, 'Cliques mínimos', false),
    faixa('verif_min_links', 0, 100000, 'Links mínimos', false),
    faixa('verif_min_saques', 0, 10000, 'Saques pagos mínimos', false)
  ].filter(Boolean);
  if (erros.length) return falha(erros[0]);

  const final = (k) => Number(k in v ? v[k] : atuais[k]);
  if (final('saque_dia_inicio') > final('saque_dia_fim')) return falha('O primeiro dia de saque não pode ser depois do último.');
  if (final('selo_veterano_dias') <= final('selo_intermediario_dias')) return falha('O selo Veterano precisa de mais dias que o Intermediário.');

  if ('niveis' in e) {
    const lista = Array.isArray(e.niveis) ? e.niveis : null;
    if (!lista || lista.length < 2 || lista.length > 8) return falha('Cadastre de 2 a 8 níveis.');
    const nomes = new Set();
    const limpa = [];
    for (let i = 0; i < lista.length; i++) {
      const nome = String((lista[i] && lista[i].nome) || '').trim();
      const cliques = lerNumero(lista[i] && lista[i].cliques);
      const bonus = String((lista[i] && lista[i].bonus) == null ? '' : lista[i].bonus).trim() === '' ? 0 : lerNumero(lista[i].bonus);
      if (nome.length < 2 || nome.length > 20) return falha(`Nível ${i + 1}: o nome deve ter de 2 a 20 letras.`);
      if (nomes.has(nome.toLowerCase())) return falha(`O nível "${nome}" está repetido.`);
      nomes.add(nome.toLowerCase());
      if (!Number.isFinite(cliques) || cliques < 0 || cliques > 1000000000) return falha(`Nível "${nome}": cliques inválidos.`);
      if (!Number.isFinite(bonus) || bonus < 0 || bonus > 100) return falha(`Nível "${nome}": o bônus deve ficar entre 0 e 100%.`);
      const premio = String(lista[i].premio == null ? '' : lista[i].premio).trim() === '' ? 0 : lerNumero(lista[i].premio);
      if (!Number.isFinite(premio) || premio < 0 || premio > 100000) return falha(`Nível "${nome}": prêmio inválido.`);
      limpa.push({ nome, ...(premio > 0 ? { premio: Number(premio.toFixed(2)) } : {}), cliques: Math.floor(cliques), bonus: Number(bonus.toFixed(2)) });
    }
    if (limpa[0].cliques !== 0) return falha('O primeiro nível precisa começar em 0 cliques.');
    for (let i = 1; i < limpa.length; i++) {
      if (limpa[i].cliques <= limpa[i - 1].cliques) return falha(`O nível "${limpa[i].nome}" precisa de mais cliques que "${limpa[i - 1].nome}".`);
    }
    v.niveis = JSON.stringify(limpa);
  }
  return { ok: true, valores: v };
}

async function salvar(valores) {
  for (const [k, val] of Object.entries(valores)) {
    if (!(k in PADRAO)) continue;
    await db.query('INSERT INTO configuracoes (chave, valor) VALUES (?, ?) ON DUPLICATE KEY UPDATE valor = VALUES(valor)', [k, String(val)]);
  }
  await recarregar();
}

// Grava um valor inicial só quando a configuração ainda está vazia (o encurtador usa para publicar os valores do .env)
async function semear(valores) {
  const novos = {};
  for (const [k, val] of Object.entries(valores || {})) {
    if (k in PADRAO && texto(k) === '' && val != null && String(val).trim() !== '') {
      const r = validar({ [k]: val });
      if (r.ok && r.valores[k] !== '') novos[k] = r.valores[k];
    }
  }
  if (Object.keys(novos).length) await salvar(novos);
}

module.exports = { PADRAO, garantir, recarregar, atualizar, texto, ligado, numero, niveis, regras, todas, validar, salvar, semear };
