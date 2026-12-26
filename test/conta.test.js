// Regras de selo, nível e verificação (sem banco). Rode com: npm test
const assert = require('assert');
const conta = require('../conta');

const DIA = 24 * 60 * 60 * 1000;
const AGORA = Date.parse('2026-12-25T12:00:00Z');
const ha = (dias) => new Date(AGORA - dias * DIA);

// Selos por tempo de conta: Iniciante < 30 dias, Intermediário de 30 a 179, Veterano a partir de 180
assert.strictEqual(conta.selo(ha(0), {}, AGORA).chave, 'iniciante');
assert.strictEqual(conta.selo(ha(29), {}, AGORA).chave, 'iniciante');
assert.strictEqual(conta.selo(ha(30), {}, AGORA).chave, 'intermediario');
assert.strictEqual(conta.selo(ha(179), {}, AGORA).chave, 'intermediario');
assert.strictEqual(conta.selo(ha(180), {}, AGORA).chave, 'veterano');
assert.strictEqual(conta.selo(ha(10), {}, AGORA).proximo.faltam_dias, 20);
assert.strictEqual(conta.selo(ha(400), {}, AGORA).proximo, null);
// Prazos definidos pelo admin
assert.strictEqual(conta.selo(ha(10), { selo_intermediario_dias: 7, selo_veterano_dias: 60 }, AGORA).chave, 'intermediario');
// Selo definido à mão pelo admin vale mais que o tempo de conta
assert.strictEqual(conta.selo(ha(2), {}, AGORA, 'veterano').chave, 'veterano');
assert.strictEqual(conta.selo(ha(2), {}, AGORA, 'inexistente').chave, 'iniciante');

// Níveis por cliques válidos
const N = conta.NIVEIS_PADRAO;
assert.strictEqual(conta.nivel(0, N).nome, 'Bronze');
assert.strictEqual(conta.nivel(999, N).nome, 'Bronze');
assert.strictEqual(conta.nivel(1000, N).nome, 'Prata');
assert.strictEqual(conta.nivel(5000, N).nome, 'Ouro');
assert.strictEqual(conta.nivel(20000, N).nome, 'Platina');
assert.strictEqual(conta.nivel(999999, N).nome, 'Diamante');
assert.strictEqual(conta.nivel(999999, N).proximo, null);
assert.strictEqual(conta.nivel(500, N).progresso, 50);
assert.strictEqual(conta.nivel(500, N).proximo.faltam, 500);
// Nível definido à mão pelo admin
assert.strictEqual(conta.nivel(10, N, 'Ouro').nome, 'Ouro');
assert.strictEqual(conta.nivel(10, N, 'Ouro').manual, true);
// Bônus do nível
assert.strictEqual(conta.nivel(1500, [{ nome: 'A', cliques: 0, bonus: 0 }, { nome: 'B', cliques: 1000, bonus: 5 }]).bonus, 3, 'nome curto é ignorado e volta ao padrão');
assert.strictEqual(conta.nivel(1500, [{ nome: 'Base', cliques: 0, bonus: 0 }, { nome: 'Topo', cliques: 1000, bonus: 5 }]).bonus, 5);

// Verificação: só fica apto quem cumpre todos os critérios
const completo = { dias: 45, cliques_validos: 800, links: 5, saques_pagos: 1, tem_pix: true, tem_foto: false, status: 'ativo' };
assert.strictEqual(conta.aptoVerificacao(conta.criteriosVerificacao(completo)), true);
assert.strictEqual(conta.aptoVerificacao(conta.criteriosVerificacao({ ...completo, dias: 29 })), false);
assert.strictEqual(conta.aptoVerificacao(conta.criteriosVerificacao({ ...completo, cliques_validos: 499 })), false);
assert.strictEqual(conta.aptoVerificacao(conta.criteriosVerificacao({ ...completo, links: 2 })), false);
assert.strictEqual(conta.aptoVerificacao(conta.criteriosVerificacao({ ...completo, saques_pagos: 0 })), false);
assert.strictEqual(conta.aptoVerificacao(conta.criteriosVerificacao({ ...completo, tem_pix: false })), false);
assert.strictEqual(conta.aptoVerificacao(conta.criteriosVerificacao({ ...completo, status: 'bloqueado' })), false);
// Foto só conta quando o admin exige
assert.strictEqual(conta.aptoVerificacao(conta.criteriosVerificacao(completo, { verif_exige_foto: true })), false);
assert.strictEqual(conta.aptoVerificacao(conta.criteriosVerificacao({ ...completo, tem_foto: true }, { verif_exige_foto: true })), true);
// Critério com meta 0 some da lista
assert.strictEqual(conta.criteriosVerificacao(completo, { verif_min_saques: 0 }).some((c) => c.chave === 'saques'), false);

console.log('conta.test.js: ok');
