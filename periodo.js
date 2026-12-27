// Períodos do seletor do painel: Mês atual, Mês anterior, Hoje, Ontem e datas escolhidas.
// Todas as datas são 'AAAA-MM-DD' no horário de Brasília.
const DIA_MS = 24 * 60 * 60 * 1000;
const MAX_DIAS = 366;

const paraMs = (s) => Date.parse(s + 'T00:00:00Z');
const paraData = (ms) => new Date(ms).toISOString().slice(0, 10);
const somarDias = (s, n) => paraData(paraMs(s) + n * DIA_MS);
const dataValida = (s) => /^\d{4}-\d{2}-\d{2}$/.test(String(s)) && !Number.isNaN(paraMs(s)) && paraData(paraMs(s)) === s;

// Devolve { periodo, de, ate, anteriorDe, anteriorAte } ou { erro }
function resolverPeriodo(periodo, hoje, de, ate) {
  const inicioMes = hoje.slice(0, 8) + '01';
  const fimMesPassado = somarDias(inicioMes, -1);
  const inicioMesPassado = fimMesPassado.slice(0, 8) + '01';
  const montar = (p, d, a, ad, aa) => ({ periodo: p, de: d, ate: a, anteriorDe: ad, anteriorAte: aa });

  if (periodo === 'hoje') {
    const ontem = somarDias(hoje, -1);
    return montar(periodo, hoje, hoje, ontem, ontem);
  }
  if (periodo === 'ontem') {
    const ontem = somarDias(hoje, -1), anteontem = somarDias(hoje, -2);
    return montar(periodo, ontem, ontem, anteontem, anteontem);
  }
  if (periodo === 'mes_anterior') {
    const fim = somarDias(inicioMesPassado, -1);
    return montar(periodo, inicioMesPassado, fimMesPassado, fim.slice(0, 8) + '01', fim);
  }
  if (periodo === 'personalizado') {
    if (!dataValida(de) || !dataValida(ate)) return { erro: 'Escolha a data inicial e a data final.' };
    if (de > ate) return { erro: 'A data inicial deve ser antes da data final.' };
    if (ate > hoje) return { erro: 'A data final não pode ser depois de hoje.' };
    const dias = (paraMs(ate) - paraMs(de)) / DIA_MS + 1;
    if (dias > MAX_DIAS) return { erro: 'Escolha um período de no máximo 1 ano.' };
    return montar(periodo, de, ate, somarDias(de, -dias), somarDias(de, -1));
  }
  // Mês atual (padrão): compara com os mesmos dias do mês passado
  const mesmoDia = somarDias(inicioMesPassado, Number(hoje.slice(8)) - 1);
  return montar('mes_atual', inicioMes, hoje, inicioMesPassado, mesmoDia > fimMesPassado ? fimMesPassado : mesmoDia);
}

module.exports = { resolverPeriodo, somarDias, paraMs, paraData, DIA_MS };
