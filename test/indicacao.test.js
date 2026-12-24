const test = require('node:test');
const assert = require('node:assert');
const indicacao = require('../indicacao');

test('quem convida ganha 10% do ganho do convidado por padrão', () => {
  delete process.env.INDICACAO_PERCENTUAL;
  assert.strictEqual(indicacao.percentual(), 10);
  assert.strictEqual(indicacao.comissaoDe(1), 0.1);
  assert.strictEqual(indicacao.comissaoDe(0.0175), 0.0018);
  assert.strictEqual(indicacao.comissaoDe(0), 0);
});

test('percentual do .env é respeitado e limitado a 50%', () => {
  process.env.INDICACAO_PERCENTUAL = '20';
  assert.strictEqual(indicacao.comissaoDe(2), 0.4);
  process.env.INDICACAO_PERCENTUAL = '90';
  assert.strictEqual(indicacao.percentual(), 50);
  delete process.env.INDICACAO_PERCENTUAL;
});

test('código de convite tem formato aceito no cadastro', () => {
  const c = indicacao.novoCodigo();
  assert.ok(indicacao.codigoValido(c), c);
  assert.ok(!indicacao.codigoValido("abc' OR 1=1"));
});
