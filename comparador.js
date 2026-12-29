/* Comparador de regimes. Valores mensais, regras a partir de 1º/03/2027.
   Tabelas do Simples 2027/2028: LC 123/2006 com a LC 214/2025, LC 227/2026 e Resolução CGSN 196/2026. */
var COMP = (function () {
  const FX = [180e3, 360e3, 720e3, 1.8e6, 3.6e6, 4.8e6];
  // [alíquota nominal, parcela a deduzir, % CBS, % IBS, % ICMS ou ISS na partilha]
  const T = {
    I: [[4, 0, 15.33, .17, 34], [7.3, 5940, 15.33, .17, 34], [9.5, 13860, 15.33, .17, 33.5], [10.7, 22500, 15.33, .17, 33.5], [14.3, 87300, 15.33, .17, 33.5], [18.9, 378000, 34.02, 0, 0]],
    II: [[4.5, 0, 13.85, .15, 32], [7.8, 5940, 13.85, .15, 32], [10, 13860, 13.85, .15, 32], [11.2, 22500, 13.85, .15, 32], [14.7, 85500, 13.85, .15, 32], [29.9, 720000, 25.22, 0, 0]],
    III: [[6, 0, 15.43, .17, 33.5], [11.2, 9360, 16.91, .19, 32], [13.5, 17640, 16.41, .19, 32.5], [16, 35640, 16.41, .19, 32.5], [21, 125640, 15.43, .17, 33.5], [32.9, 648000, 19.29, 0, 0]],
    IV: [[4.5, 0, 21.26, .24, 44.5], [9, 8100, 24.73, .27, 40], [10.2, 12420, 23.74, .26, 40], [14, 39780, 22.75, .25, 40], [22, 183780, 21.76, .24, 40], [32.9, 828000, 24.7, 0, 0]],
    V: [[15.5, 0, 16.96, .19, 14], [18, 4500, 16.96, .19, 17], [19.5, 9900, 17.95, .2, 19], [20.5, 17100, 18.94, .21, 21], [23, 62100, 16.96, .19, 23.5], [30.4, 540000, 19.78, 0, 0]]
  };
  const SEM = ['fin', 'cooperCred', 'plano', 'bets', 'publico', 'entidade', 'condominio', 'domestico', 'comb'];
  const anexoPadrao = k => ({ 'I/III': 'I', 'II/III': 'II', 'III/IV': 'III', C: 'III', V: 'X', N: 'X' }[k] || k);
  const redPadrao = a => a.k === 'combRev' ? 100 : a.trat.red || 0;
  const ef = (an, rbt) => { const i = FX.findIndex(x => rbt <= x), f = T[an][i]; return { al: (rbt * f[0] / 100 - f[1]) / rbt, cbs: f[2] / 100, ibs: f[3] / 100, loc: f[4] / 100, i }; };

  /* e: {ats:[{a, rec, red, anx}], sal, pro, compras, outras, iss, icms (null = estimar), redc (null = automática), rat} */
  function calc(e) {
    const R = e.ats.reduce((s, x) => s + x.rec, 0), ano = R * 12, folha = e.sal + e.pro, tCBS = KIT.CBS / 100, tIBS = KIT.IBS / 100;
    const ats = e.ats.map(x => { const l = x.a.loc, an = x.anx; const loc = l === 'm' ? (an === 'I' || an === 'II' ? 'icms' : 'iss') : 'cit'.includes(l) ? 'icms' : l === 's' ? 'iss' : ''; return { ...x, loc }; });
    const rIcms = ats.filter(x => x.loc === 'icms').reduce((s, x) => s + x.rec, 0), rIss = ats.filter(x => x.loc === 'iss').reduce((s, x) => s + x.rec, 0);
    const icms = !rIcms ? 0 : e.icms ?? Math.max(0, rIcms - e.compras) * .205, iss = rIss * e.iss / 100;
    // CBS e IBS por fora: o total cobrado do cliente não muda; ICMS e ISS saem da base.
    let deb = 0; ats.forEach(x => { const t = (tCBS + tIBS) * (1 - x.red / 100), loc = x.loc === 'icms' ? icms * x.rec / rIcms : x.loc === 'iss' ? x.rec * e.iss / 100 : 0; deb += Math.max(0, x.rec - loc) * t / (1 + t); });
    const redc = e.redc ?? (rIcms ? ats.filter(x => x.loc === 'icms').reduce((s, x) => s + x.red * x.rec, 0) / rIcms : 0), tc = (tCBS + tIBS) * (1 - redc / 100), cred = e.compras * tc / (1 + tc);
    const iva = Math.max(0, deb - cred), sobra = Math.max(0, cred - deb), rat = e.rat / 100;
    const cpp = e.sal * (.2 + rat + .058) + e.pro * .2;
    const out = [], fatorR = R ? folha / R : 0;

    /* Simples */
    let motivo = '';
    if (ano > 4.8e6) motivo = 'Receita acima de R$ 4,8 milhões por ano.'; else if (ats.some(x => x.anx === 'X')) motivo = 'Há atividade que, em regra, é vedada ao Simples.';
    if (motivo) { out.push({ k: 'sn', no: motivo }, { k: 'hib', no: motivo }); }
    else {
      let das = 0, dCBS = 0, rIV = 0; const det = [];
      ats.forEach(x => {
        const an = x.anx === 'R' ? (fatorR >= .28 ? 'III' : 'V') : x.anx === 'T' ? 'III' : x.anx, f = ef(an, ano); let al = f.al;
        if (x.anx === 'T') { const c = ef('I', ano); al = f.al * (1 - f.loc) + c.al * c.loc; }
        das += x.rec * al; dCBS += x.rec * f.al * (f.cbs + f.ibs); if (an === 'IV') rIV += x.rec;
        det.push(`${an === 'III' && x.anx === 'T' ? 'III (transporte)' : an}: ${(al * 100).toFixed(2).replace('.', ',')}%`);
      });
      const cIV = R ? (e.sal * (.2 + rat) + e.pro * .2) * rIV / R : 0, fora = ano > 3.6e6;
      const ibsFora = fora ? deb * tIBS / (tCBS + tIBS) : 0, locF = fora ? icms + iss : 0;
      const nota = 'Anexo ' + [...new Set(det)].join('; Anexo ');
      out.push({ k: 'sn', tot: das + cIV + locF + ibsFora, p: [['DAS', das], ['INSS patronal (Anexo IV)', cIV], ['ICMS e ISS fora do DAS', locF], ['IBS fora do DAS', ibsFora]], nota, credCli: dCBS + ibsFora });
      out.push({ k: 'hib', tot: das - dCBS + iva + cIV + locF, p: [['DAS sem CBS e IBS', das - dCBS], ['CBS e IBS por fora', iva], ['INSS patronal (Anexo IV)', cIV], ['ICMS e ISS fora do DAS', locF]], nota, credCli: deb, sobra });
    }
    /* Presumido */
    const liq = R - deb;
    if (e.ats.some(x => x.a.soReal)) out.push({ k: 'lp', no: 'Há atividade obrigada, em regra, ao Lucro Real.' }); else if (ano > 78e6) out.push({ k: 'lp', no: 'Receita acima de R$ 78 milhões por ano.' });
    else {
      let bI = 0, bC = 0; ats.forEach(x => { const r = R ? x.rec * liq / R : 0; bI += r * x.a.pres[0] / 100; bC += r * x.a.pres[1] / 100; });
      const la = liq * 12, m = la > 5e6 ? 1 + .1 * (la - 5e6) / la : 1; bI *= m; bC *= m;
      const ir = bI * .15 + Math.max(0, bI - 2e4) * .1, cs = bC * .09;
      out.push({ k: 'lp', tot: ir + cs + iva + icms + iss + cpp, p: [['IRPJ', ir], ['CSLL', cs], ['CBS e IBS', iva], ['ICMS', icms], ['ISS', iss], ['INSS patronal', cpp]], nota: 'Base presumida', credCli: deb, sobra });
    }
    /* Real */
    const lucro = liq - icms - iss - (e.compras - cred) - e.outras - folha - cpp - e.sal * .08, L = Math.max(0, lucro), ir = L * .15 + Math.max(0, L - 2e4) * .1, cs = L * .09;
    out.push({ k: 'lr', tot: ir + cs + iva + icms + iss + cpp, p: [['IRPJ', ir], ['CSLL', cs], ['CBS e IBS', iva], ['ICMS', icms], ['ISS', iss], ['INSS patronal', cpp]], nota: lucro > 0 ? 'Lucro antes do IRPJ e da CSLL: ' : 'Sem lucro no mês: ', lucro, credCli: deb, sobra });
    const ok = out.filter(x => !x.no).sort((a, b) => a.tot - b.tot);
    return { R, ano, fatorR, temR: ats.some(x => x.anx === 'R'), icms, icmsEst: rIcms > 0 && e.icms == null, out, melhor: ok[0], segundo: ok[1], redc };
  }
  return { calc, SEM, anexoPadrao, redPadrao, T };
})();
if (typeof module !== 'undefined') module.exports = COMP;
