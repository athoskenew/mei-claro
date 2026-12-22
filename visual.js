window.MeiVisual = (function () {
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function moeda(v) {
    return 'R$ ' + Number(v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function render(el, state) {
    if (!el) return;
    if (!state) {
      el.innerHTML = '<svg viewBox="0 0 520 150" role="img" aria-label="Resumo visual do limite MEI">' +
        '<rect x="10" y="16" width="500" height="118" rx="16" fill="var(--s2,#f1f5f9)"/>' +
        '<text x="260" y="72" text-anchor="middle" fill="var(--mut,#64748b)" font-size="16" font-weight="600">Informe o faturamento ou o mês de abertura</text>' +
        '<text x="260" y="96" text-anchor="middle" fill="var(--mut,#64748b)" font-size="13">O gráfico mostra o uso do teto MEI e a margem restante</text>' +
        '</svg>';
      return;
    }
    var pct = Math.max(0, Math.min(130, state.pct || 0));
    var fillW = Math.round(Math.min(100, pct) * 4.4);
    var barColor = pct <= 80 ? '#047857' : (pct <= 100 ? '#D97706' : '#DC2626');
    var labelPct = pct.toFixed(1).replace('.', ',') + '% do teto';
    var topTitle = state.modo === 'prop'
      ? ('Teto proporcional (' + state.meses + (state.meses === 1 ? ' mês' : ' meses') + '): ' + moeda(state.teto))
      : ('Faturamento anual projetado: ' + moeda(state.anual) + ' / ' + moeda(state.teto));
    var subText = state.modo === 'prop'
      ? ('Média segura: ' + moeda(state.mediaSegura) + '/mês · Tolerância +20%: ' + moeda(state.teto * 1.2))
      : ('DAS mensal: ' + moeda(state.das) + ' (INSS ' + moeda(state.inss) + ' + tributos ' + moeda(state.trib) + ')');

    el.innerHTML =
      '<svg viewBox="0 0 520 150" role="img" aria-label="' + esc(topTitle) + '">' +
      '<rect x="10" y="10" width="500" height="130" rx="16" fill="var(--s2,#f1f5f9)"/>' +
      '<text x="30" y="38" fill="var(--fg,#0f172a)" font-size="15" font-weight="700">' + esc(topTitle) + '</text>' +
      '<rect x="30" y="54" width="440" height="28" rx="14" fill="#e2e8f0"/>' +
      '<rect x="30" y="54" width="' + Math.max(12, fillW) + '" height="28" rx="14" fill="' + barColor + '"/>' +
      '<text x="480" y="73" text-anchor="end" fill="' + barColor + '" font-size="13" font-weight="700">' + esc(labelPct) + '</text>' +
      '<text x="30" y="106" fill="var(--mut,#475569)" font-size="13" font-weight="600">' + esc(subText) + '</text>' +
      '<text x="30" y="126" fill="var(--mut,#64748b)" font-size="12">' + esc(state.faixaTexto || '') + '</text>' +
      '</svg>';
  }
  return { render: render };
})();
