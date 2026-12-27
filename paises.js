// código do país -> idioma. Os nomes vêm do próprio navegador (Intl.DisplayNames).
// Fora da lista, a pedido: Ucrânia (UA), Palestina (PS) e Rússia (RU).
const codigos = `AD AE AF AG AL AM AO AR AT AU AZ BA BB BD BE BF BG BH BI BJ BN BO BR BS BT BW BY BZ CA CD CF CG CH CI CL CM CN CO CR CU CV CY CZ
DE DJ DK DM DO DZ EC EE EG ER ES ET FI FJ FM FR GA GB GD GE GH GM GN GQ GR GT GW GY HN HR HT HU ID IE IL IN IQ IR IS IT JM JO JP
KE KG KH KI KM KN KP KR KW KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MG MH MK ML MM MN MR MT MU MV MW MX MY MZ
NA NE NG NI NL NO NP NR NZ OM PA PE PG PH PK PL PT PW PY QA RO RS RW SA SB SC SD SE SG SI SK SL SM SN SO SR SS ST SV SY SZ
TD TG TH TJ TL TM TN TO TR TT TV TW TZ UG US UY UZ VA VC VE VN VU WS XK YE ZA ZM ZW`.split(/\s+/);
const PT = 'AO BR CV GW MZ PT ST TL'.split(' ');
const ES = 'AR BO CL CO CR CU DO EC ES GQ GT HN MX NI PA PE PY SV UY VE'.split(' ');
module.exports = Object.fromEntries(codigos.map((c) => [c, PT.includes(c) ? 'pt' : ES.includes(c) ? 'es' : 'en']));
