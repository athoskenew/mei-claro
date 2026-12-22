(function () {
  'use strict';
  var TETO_ANUAL = 81000;
  var TETO_MENSAL = 6750;
  var MESES_NOMES = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
  ];

  var $ = function (id) { return document.getElementById(id); };
  var elModo = $('modo');
  var elAtiv = $('m-ativ');
  var elSm = $('m-sm');
  var elFat = $('m-fat');
  var elMesAbert = $('m-mes');
  var elFatAcum = $('m-acum');
  var boxDas = $('box-das');
  var boxProp = $('box-prop');
  var fig = $('fig');

  var resEmpty = $('res-empty');
  var resBody = $('res-body');
  var resLabel = $('res-label');
  var resValue = $('res-value');
  var resNote = $('res-note');
  var resRows = $('res-rows');
  var btnCopy = $('btn-copy');
  var lastCopy = '';

  function num(v) {
    if (typeof v === 'number') return v;
    var s = String(v || '').trim().replace(/\./g, '').replace(',', '.');
    var n = parseFloat(s);
    return isFinite(n) ? n : NaN;
  }

  function moeda(v) {
    return 'R$ ' + Number(v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function pctFmt(v) {
    return Number(v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + '%';
  }

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  function renderResult(data) {
    if (!data) {
      if (resEmpty) resEmpty.hidden = false;
      if (resBody) resBody.hidden = true;
      lastCopy = '';
      if (window.Kit && Kit.show) Kit.show(null);
      return;
    }
    if (resEmpty) resEmpty.hidden = true;
    if (resBody) resBody.hidden = false;
    if (resLabel) resLabel.textContent = data.label;
    if (resValue) {
      resValue.textContent = data.value;
      resValue.setAttribute('data-peek-value', data.value);
    }
    if (resNote) resNote.textContent = data.note;
    if (resRows) {
      resRows.innerHTML = data.rows.map(function (r) {
        return '<div><dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd></div>';
      }).join('');
    }
    lastCopy = data.copy || '';
    if (window.Kit && Kit.show) Kit.show(data);
  }

  function tributoAtividade(ativ) {
    if (ativ === 'comercio') return { icms: 1, iss: 0, label: 'Comércio ou Indústria (ICMS R$ 1)' };
    if (ativ === 'servicos') return { icms: 0, iss: 5, label: 'Prestação de Serviços (ISS R$ 5)' };
    return { icms: 1, iss: 5, label: 'Comércio + Serviços (ICMS R$ 1 + ISS R$ 5)' };
  }

  function statusFaixa(anual, teto) {
    if (anual <= teto) {
      return {
        cls: 'ok',
        titulo: 'Dentro do limite MEI',
        detalhe: 'Folga anual de ' + moeda(teto - anual) + ' antes do teto.'
      };
    }
    if (anual <= teto * 1.2) {
      return {
        cls: 'warn',
        titulo: 'Excesso até 20% (desenquadramento no próximo ano)',
        detalhe: 'Ultrapassou ' + moeda(anual - teto) + '. Exige DAS complementar sobre o excesso e migração para ME em janeiro.'
      };
    }
    return {
      cls: 'alert',
      titulo: 'Acima de 20% do limite (desenquadramento retroativo)',
      detalhe: 'Ultrapassou ' + moeda(anual - teto) + '. Tributação como ME retroage a janeiro (ou ao mês de abertura).'
    };
  }

  function modoAtual() {
    return (elModo && elModo.value) || 'das';
  }

  function syncModo() {
    var m = modoAtual();
    if (boxDas) boxDas.hidden = m !== 'das';
    if (boxProp) boxProp.hidden = m !== 'prop';
    calcular();
  }

  function calcular() {
    var m = modoAtual();
    var sm = num(elSm && elSm.value);
    var ativ = (elAtiv && elAtiv.value) || 'servicos';
    var trib = tributoAtividade(ativ);

    if (!(sm > 0)) {
      renderResult(null);
      window.MeiVisual.render(fig, null);
      return;
    }

    var inss = Math.round(sm * 0.05 * 100) / 100;
    var extra = trib.icms + trib.iss;
    var das = inss + extra;

    if (m === 'das') {
      var rawFat = elFat ? String(elFat.value || '').trim() : '';
      if (!rawFat) {
        renderResult(null);
        window.MeiVisual.render(fig, null);
        return;
      }
      var fatMes = Math.max(0, num(rawFat) || 0);
      var anual = fatMes * 12;
      var pct = (anual / TETO_ANUAL) * 100;
      var st = statusFaixa(anual, TETO_ANUAL);
      var dasAnual = das * 12;
      var cargaPct = fatMes > 0 ? (das / fatMes) * 100 : 0;

      renderResult({
        label: 'DAS mensal estimado (' + trib.label.split(' (')[0] + ')',
        value: moeda(das),
        note: st.titulo + ' · ' + st.detalhe,
        rows: [
          ['INSS (5% do salário mínimo)', moeda(inss)],
          ['ICMS + ISS da atividade', moeda(extra)],
          ['Total de DAS em 12 meses', moeda(dasAnual)],
          ['Faturamento anual projetado', moeda(anual) + ' (' + pctFmt(pct) + ' do teto)'],
          ['Folga ou excesso anual', anual <= TETO_ANUAL ? moeda(TETO_ANUAL - anual) + ' livre' : '+' + moeda(anual - TETO_ANUAL) + ' acima'],
          ['Peso do DAS no faturamento', fatMes > 0 ? pctFmt(cargaPct) : '—']
        ],
        copy: 'MEI Claro — DAS mensal: ' + moeda(das) + ' (INSS ' + moeda(inss) + ' + tributos ' + moeda(extra) + ') | Projeção anual: ' + moeda(anual) + ' (' + pctFmt(pct) + ' de R$ 81.000,00) | ' + st.titulo
      });

      window.MeiVisual.render(fig, {
        modo: 'das',
        anual: anual,
        teto: TETO_ANUAL,
        pct: pct,
        das: das,
        inss: inss,
        trib: extra,
        faixaTexto: st.titulo + ' · ' + st.detalhe
      });
    } else {
      var mesIdx = parseInt(elMesAbert && elMesAbert.value, 10);
      if (!isFinite(mesIdx) || mesIdx < 1 || mesIdx > 12) mesIdx = 1;
      var mesesAtivos = 13 - mesIdx;
      var tetoProp = mesesAtivos * TETO_MENSAL;
      var rawAcum = elFatAcum ? String(elFatAcum.value || '').trim() : '';
      var acum = rawAcum ? Math.max(0, num(rawAcum) || 0) : 0;
      var pctProp = tetoProp > 0 ? (acum / tetoProp) * 100 : 0;
      var stProp = statusFaixa(acum, tetoProp);
      var restante = Math.max(0, tetoProp - acum);

      renderResult({
        label: 'Limite proporcional (' + MESES_NOMES[mesIdx - 1] + ' a Dezembro — ' + mesesAtivos + (mesesAtivos === 1 ? ' mês' : ' meses') + ')',
        value: moeda(tetoProp),
        note: stProp.titulo + ' · ' + stProp.detalhe,
        rows: [
          ['Mês de abertura do CNPJ', MESES_NOMES[mesIdx - 1] + ' (' + mesesAtivos + ' meses no ano)'],
          ['Média mensal de referência', moeda(TETO_MENSAL) + '/mês'],
          ['Faturamento acumulado informado', moeda(acum) + ' (' + pctFmt(pctProp) + ')'],
          ['Margem restante no ano', moeda(restante)],
          ['Tolerância de até +20%', moeda(tetoProp * 1.2)],
          ['DAS mensal de referência', moeda(das)]
        ],
        copy: 'MEI Claro — Abertura em ' + MESES_NOMES[mesIdx - 1] + ' (' + mesesAtivos + ' meses) | Limite proporcional: ' + moeda(tetoProp) + ' | Acumulado: ' + moeda(acum) + ' (' + pctFmt(pctProp) + ') | ' + stProp.titulo
      });

      window.MeiVisual.render(fig, {
        modo: 'prop',
        meses: mesesAtivos,
        teto: tetoProp,
        anual: acum,
        pct: pctProp,
        mediaSegura: TETO_MENSAL,
        faixaTexto: stProp.titulo + ' · ' + stProp.detalhe
      });
    }
  }

  function exemplo() {
    if (elSm) elSm.value = '1621';
    if (elAtiv) elAtiv.value = 'servicos';
    if (modoAtual() === 'das') {
      if (elFat) elFat.value = '5500';
    } else {
      if (elMesAbert) elMesAbert.value = '5';
      if (elFatAcum) elFatAcum.value = '38000';
    }
    calcular();
  }

  function limpar() {
    if (elFat) elFat.value = '';
    if (elFatAcum) elFatAcum.value = '';
    renderResult(null);
    window.MeiVisual.render(fig, null);
  }

  if (btnCopy) {
    btnCopy.addEventListener('click', function () {
      if (!lastCopy) return;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(lastCopy).then(function () {
          if (window.Kit && Kit.toast) Kit.toast('Resumo copiado');
        });
      }
    });
  }

  if (elModo) {
    elModo.addEventListener('change', syncModo);
    elModo.addEventListener('ct-change', syncModo);
  }
  [elAtiv, elSm, elFat, elMesAbert, elFatAcum].forEach(function (el) {
    if (!el) return;
    el.addEventListener('input', calcular);
    el.addEventListener('change', calcular);
  });

  var btnEx = $('btn-ex');
  var btnLimpar = $('btn-limpar');
  if (btnEx) btnEx.addEventListener('click', exemplo);
  if (btnLimpar) btnLimpar.addEventListener('click', limpar);

  if (location.hash === '#proporcional' && elModo) {
    elModo.value = 'prop';
  }
  syncModo();
})();
