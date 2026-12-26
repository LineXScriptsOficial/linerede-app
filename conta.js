// Regras da conta: selo por tempo de casa, nível por cliques válidos e critérios de verificação.
// Funções puras (sem banco), usadas pelo encurtador e pelo painel admin.
const DIA_MS = 24 * 60 * 60 * 1000;

const NIVEIS_PADRAO = [
  { nome: 'Bronze', cliques: 0, bonus: 0 },
  { nome: 'Prata', cliques: 1000, bonus: 3, premio: 1 },
  { nome: 'Ouro', cliques: 5000, bonus: 5, premio: 5 },
  { nome: 'Platina', cliques: 20000, bonus: 8, premio: 20 },
  { nome: 'Diamante', cliques: 50000, bonus: 12, premio: 60 }
];

const REGRAS_PADRAO = {
  selo_intermediario_dias: 30,
  selo_veterano_dias: 180,
  verif_min_dias: 30,
  verif_min_cliques: 500,
  verif_min_links: 3,
  verif_min_saques: 1,
  verif_exige_pix: true,
  verif_exige_foto: false
};

const SELOS = {
  iniciante: 'Iniciante',
  intermediario: 'Intermediário',
  veterano: 'Veterano'
};

function inteiro(v, padrao) {
  const n = Math.floor(Number(v));
  return Number.isFinite(n) && n >= 0 ? n : padrao;
}

// Dias completos desde a criação da conta
function diasDeConta(criadoEm, agora = Date.now()) {
  const t = criadoEm instanceof Date ? criadoEm.getTime() : Date.parse(criadoEm);
  if (!Number.isFinite(t)) return 0;
  return Math.max(0, Math.floor((Number(agora) - t) / DIA_MS));
}

// Selo por tempo de conta: Iniciante -> Intermediário -> Veterano.
// "manual" (definido pelo admin) vale mais que o tempo de conta.
function selo(criadoEm, regras = {}, agora = Date.now(), manual = null) {
  const inter = Math.max(1, inteiro(regras.selo_intermediario_dias, REGRAS_PADRAO.selo_intermediario_dias));
  const vet = Math.max(inter + 1, inteiro(regras.selo_veterano_dias, REGRAS_PADRAO.selo_veterano_dias));
  const dias = diasDeConta(criadoEm, agora);
  let chave = dias >= vet ? 'veterano' : dias >= inter ? 'intermediario' : 'iniciante';
  const ehManual = !!(manual && SELOS[manual]);
  if (ehManual) chave = manual;
  let proximo = null;
  if (chave === 'iniciante') proximo = { chave: 'intermediario', nome: SELOS.intermediario, faltam_dias: Math.max(0, inter - dias) };
  else if (chave === 'intermediario') proximo = { chave: 'veterano', nome: SELOS.veterano, faltam_dias: Math.max(0, vet - dias) };
  return { chave, nome: SELOS[chave], dias, manual: ehManual, proximo, regras: { intermediario_dias: inter, veterano_dias: vet } };
}

// Lista de níveis válida e em ordem crescente; o primeiro nível sempre começa em 0 cliques
function normalizarNiveis(lista) {
  const origem = Array.isArray(lista) ? lista : [];
  const vistos = new Set();
  const limpos = [];
  for (const n of origem) {
    const nome = String((n && n.nome) || '').trim().slice(0, 20);
    const cliques = inteiro(n && n.cliques, NaN);
    const bonus = Number(n && n.bonus);
    if (nome.length < 2 || !Number.isFinite(cliques) || vistos.has(nome.toLowerCase())) continue;
    vistos.add(nome.toLowerCase());
    const premio = Number(n && n.premio);
    limpos.push({ nome, cliques, ...(premio > 0 ? { premio } : {}), bonus: Number.isFinite(bonus) ? Math.min(100, Math.max(0, bonus)) : 0 });
  }
  if (limpos.length < 2) return NIVEIS_PADRAO.map((n) => ({ ...n }));
  limpos.sort((a, b) => a.cliques - b.cliques);
  limpos[0].cliques = 0;
  return limpos.slice(0, 8);
}

// Nível pela quantidade de cliques válidos. "manual" (nome do nível definido pelo admin) vale mais.
function nivel(cliquesValidos, niveis, manual = null) {
  const lista = normalizarNiveis(niveis);
  const cliques = inteiro(cliquesValidos, 0);
  let indice = 0;
  for (let i = 0; i < lista.length; i++) if (cliques >= lista[i].cliques) indice = i;
  let ehManual = false;
  if (manual) {
    const i = lista.findIndex((n) => n.nome.toLowerCase() === String(manual).trim().toLowerCase());
    if (i >= 0) { indice = i; ehManual = true; }
  }
  const atual = lista[indice];
  const seguinte = lista[indice + 1] || null;
  let progresso = 100;
  let proximo = null;
  if (seguinte) {
    const faixa = Math.max(1, seguinte.cliques - atual.cliques);
    progresso = Math.min(100, Math.max(0, Math.round(((cliques - atual.cliques) / faixa) * 100)));
    proximo = { nome: seguinte.nome, cliques: seguinte.cliques, faltam: Math.max(0, seguinte.cliques - cliques), bonus: seguinte.bonus };
  }
  return { indice, numero: indice + 1, total: lista.length, nome: atual.nome, bonus: atual.bonus, premio: atual.premio, cliques, manual: ehManual, progresso, proximo };
}

// Critérios para o selo de verificado. dados = { dias, cliques_validos, links, saques_pagos, tem_pix, tem_foto, status }
function criteriosVerificacao(dados = {}, regras = {}) {
  const r = { ...REGRAS_PADRAO, ...regras };
  const lista = [];
  const add = (chave, texto, atual, meta, ok) => lista.push({ chave, texto, atual, meta, ok: !!ok });
  const dias = inteiro(dados.dias, 0), minDias = inteiro(r.verif_min_dias, 0);
  const cliques = inteiro(dados.cliques_validos, 0), minCliques = inteiro(r.verif_min_cliques, 0);
  const links = inteiro(dados.links, 0), minLinks = inteiro(r.verif_min_links, 0);
  const saques = inteiro(dados.saques_pagos, 0), minSaques = inteiro(r.verif_min_saques, 0);

  add('status', 'Conta ativa, sem bloqueio', dados.status === 'bloqueado' ? 'bloqueada' : 'ativa', 'ativa', dados.status !== 'bloqueado');
  if (minDias > 0) add('dias', `Conta com pelo menos ${minDias} dias`, dias, minDias, dias >= minDias);
  if (minCliques > 0) add('cliques', `Pelo menos ${minCliques.toLocaleString('pt-BR')} cliques válidos`, cliques, minCliques, cliques >= minCliques);
  if (minLinks > 0) add('links', `Pelo menos ${minLinks} links criados`, links, minLinks, links >= minLinks);
  if (minSaques > 0) add('saques', minSaques === 1 ? 'Pelo menos 1 saque pago' : `Pelo menos ${minSaques} saques pagos`, saques, minSaques, saques >= minSaques);
  if (r.verif_exige_pix) add('pix', 'Chave PIX cadastrada', dados.tem_pix ? 'sim' : 'não', 'sim', !!dados.tem_pix);
  if (r.verif_exige_foto) add('foto', 'Foto de perfil enviada', dados.tem_foto ? 'sim' : 'não', 'sim', !!dados.tem_foto);
  return lista;
}

function aptoVerificacao(criterios) {
  return Array.isArray(criterios) && criterios.length > 0 && criterios.every((c) => c.ok);
}

module.exports = { NIVEIS_PADRAO, REGRAS_PADRAO, SELOS, diasDeConta, selo, normalizarNiveis, nivel, criteriosVerificacao, aptoVerificacao };
