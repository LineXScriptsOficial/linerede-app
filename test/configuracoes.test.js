// Validação das configurações que o admin grava (sem banco). Rode com: npm test
const assert = require('assert');
process.env.DB_HOST = process.env.DB_HOST || '127.0.0.1';
const cfg = require('../configuracoes');

assert.strictEqual(cfg.validar({ manutencao: true }).valores.manutencao, '1');
assert.strictEqual(cfg.validar({ manutencao: false }).valores.manutencao, '0');
assert.strictEqual(cfg.validar({ chave_que_nao_existe: 1 }).ok, false);
assert.strictEqual(cfg.validar({ ecpm: '4,50' }).valores.ecpm, '4.5');
assert.strictEqual(cfg.validar({ ecpm: '0' }).ok, false);
assert.strictEqual(cfg.validar({ ecpm: '' }).valores.ecpm, '');
assert.strictEqual(cfg.validar({ saque_minimo: 'R$ 1.000,50' }).valores.saque_minimo, '1000.5');
assert.strictEqual(cfg.validar({ indicacao_percentual: 51 }).ok, false);
assert.strictEqual(cfg.validar({ saque_dia_inicio: 10, saque_dia_fim: 5 }).ok, false);
assert.strictEqual(cfg.validar({ saque_dia_inicio: 1, saque_dia_fim: 10 }).ok, true);
assert.strictEqual(cfg.validar({ selo_intermediario_dias: 200 }).ok, false, 'Intermediário não pode passar do Veterano (180)');
assert.strictEqual(cfg.validar({ selo_intermediario_dias: 15, selo_veterano_dias: 90 }).ok, true);

const niveis = [{ nome: 'Bronze', cliques: 0, bonus: 0 }, { nome: 'Prata', cliques: 1000, bonus: '2,5' }];
assert.deepStrictEqual(JSON.parse(cfg.validar({ niveis }).valores.niveis)[1], { nome: 'Prata', cliques: 1000, bonus: 2.5 });
assert.strictEqual(cfg.validar({ niveis: [niveis[0]] }).ok, false, 'mínimo de 2 níveis');
assert.strictEqual(cfg.validar({ niveis: [{ nome: 'Bronze', cliques: 10 }, niveis[1]] }).ok, false, 'primeiro nível começa em 0');
assert.strictEqual(cfg.validar({ niveis: [niveis[0], { nome: 'Prata', cliques: 0 }] }).ok, false, 'cliques em ordem crescente');
assert.strictEqual(cfg.validar({ niveis: [niveis[0], { nome: 'bronze', cliques: 5 }] }).ok, false, 'nome repetido');
assert.strictEqual(cfg.validar({ niveis: [niveis[0], { nome: 'Prata', cliques: 5, bonus: 150 }] }).ok, false, 'bônus até 100%');

console.log('configuracoes.test.js: ok');
process.exit(0);
