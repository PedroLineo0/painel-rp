/* Shell: ícones, navegação, seletor de unidade, roteamento, backup e registro do SW. */
const UI = (function () {
  const P = {
    dashboard: '<rect x="3" y="3" width="7" height="8"/><rect x="14" y="3" width="7" height="5"/><rect x="14" y="12" width="7" height="9"/><rect x="3" y="15" width="7" height="6"/>',
    levantamentos: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    densimetros: '<path d="M4 17a8 8 0 1 1 16 0"/><path d="M12 17l4-5"/><path d="M3 17h18"/>',
    equipamentos: '<rect x="3" y="7" width="18" height="12"/><path d="M8 7V4h8v3M3 12h18"/>',
    tarefas: '<rect x="4" y="4" width="16" height="16"/><path d="M8 12l3 3 5-6"/>',
    prazos: '<rect x="3" y="5" width="18" height="16"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    treinamentos: '<path d="M3 9l9-5 9 5-9 5z"/><path d="M7 11.5V16c0 1 2.2 2.5 5 2.5s5-1.5 5-2.5v-4.5"/>',
    documentacao: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>',
    marca: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2"/><path d="M12 12V3M12 12l7.8 4.5M12 12l-7.8 4.5"/>',
    download: '<path d="M12 4v11M7 11l5 5 5-5M4 20h16"/>',
    upload: '<path d="M12 16V5M7 9l5-5 5 5M4 20h16"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
    trash: '<path d="M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13"/>',
    chevL: '<path d="M15 5l-7 7 7 7"/>',
    chevR: '<path d="M9 5l7 7-7 7"/>',
    obra: '<path d="M4 20l8-8M14 6l4 4-3 3-4-4zM13 5l6 6"/>'
  };
  const icon = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${P[n] || ''}</svg>`;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let tt;
  function toast(msg) {
    const t = document.getElementById('toast');
    t.textContent = msg; t.classList.add('on');
    clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2200);
  }
  return { icon, esc, toast };
})();

(function () {
  const ROTAS = [
    { id: 'dashboard', nome: 'Dashboard', desc: 'Visão consolidada de prazos, tarefas e pendências por unidade.' },
    { id: 'levantamentos', nome: 'Levantamentos de Área', desc: 'Registro de levantamentos radiométricos por sala e ponto de medição.' },
    { id: 'densimetros', nome: 'Densímetros', desc: 'Controle de densímetros nucleares, testes e leak tests.', so: ['Todas', 'Nazareno'] },
    { id: 'equipamentos', nome: 'Equipamentos', desc: 'Inventário de equipamentos, calibrações e testes de constância.' },
    { id: 'tarefas', nome: 'Tarefas Mensais', mod: window.ModTarefas, desc: 'Checklist recorrente por mês e unidade.' },
    { id: 'prazos', nome: 'Prazos', mod: window.ModPrazos, desc: 'Vencimentos de licenças, calibrações e testes, com semáforo automático.' },
    { id: 'treinamentos', nome: 'Treinamentos', desc: 'Controle de treinamentos e reciclagens da equipe.' },
    { id: 'documentacao', nome: 'Documentação', desc: 'Repositório de documentos e registros de radioproteção.' }
  ];
  const $ = id => document.getElementById(id);
  const ativas = () => ROTAS.filter(r => !r.so || r.so.includes(Store.unidade));

  function rotaAtual() {
    const id = location.hash.replace(/^#\/?/, '') || 'dashboard';
    return ativas().find(r => r.id === id) || ROTAS[0];
  }

  function desenharNav(atual) {
    $('nav').innerHTML = ativas().map(r =>
      `<a href="#/${r.id}"${r.id === atual.id ? ' aria-current="page"' : ''}>${UI.icon(r.id)}<span>${r.nome}</span>${r.mod ? '' : '<span class="tag">Em breve</span>'}</a>`).join('');
  }

  function desenharSeg() {
    $('seg').innerHTML = ['Todas'].concat(Store.UNIDADES).map(u =>
      `<button type="button" data-u="${u}" aria-pressed="${u === Store.unidade}">${u}</button>`).join('');
  }

  function desenhar() {
    const r = rotaAtual();
    if (location.hash !== '#/' + r.id && !(r.id === 'dashboard' && !location.hash)) history.replaceState(null, '', '#/' + r.id);
    desenharSeg(); desenharNav(r);
    const v = $('view');
    const escopo = Store.unidade === 'Todas' ? 'Todas as unidades' : 'Unidade ' + Store.unidade;
    v.innerHTML = `<h1>${r.nome}</h1><p class="sub">${escopo}</p><div id="conteudo"></div>`;
    const c = v.querySelector('#conteudo');
    if (r.mod) r.mod.render(c);
    else c.innerHTML = `<div class="card emc">${UI.icon('obra')}<h2>Em construção</h2><p>${r.desc}</p></div>`;
    document.title = r.nome + ' · Radioproteção';
  }

  function fecharMenu() { document.body.classList.remove('nav-open'); }

  function init() {
    $('brand-icon').innerHTML = UI.icon('marca');
    $('btn-menu').innerHTML = UI.icon('menu');
    $('btn-exp').innerHTML = UI.icon('download') + 'Exportar';
    $('btn-imp').innerHTML = UI.icon('upload') + 'Importar';
    $('btn-exp').title = 'Exportar backup (.json)';
    $('btn-imp').title = 'Importar backup (.json)';

    $('seg').onclick = e => { const b = e.target.closest('[data-u]'); if (b) Store.setUnidade(b.dataset.u); };
    $('btn-menu').onclick = () => document.body.classList.toggle('nav-open');
    $('scrim').onclick = fecharMenu;
    $('nav').onclick = e => { if (e.target.closest('a')) fecharMenu(); };
    window.addEventListener('hashchange', desenhar);
    Store.subscribe(desenhar);

    $('btn-exp').onclick = () => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([Store.exportar()], { type: 'application/json' }));
      a.download = `radioprotecao-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      UI.toast('Backup exportado');
    };
    $('btn-imp').onclick = () => $('file-imp').click();
    $('file-imp').onchange = e => {
      const f = e.target.files[0]; e.target.value = '';
      if (!f) return;
      if (!confirm('Importar este backup substitui todos os dados atuais deste navegador. Continuar?')) return;
      const rd = new FileReader();
      rd.onload = () => { try { Store.importar(rd.result); UI.toast('Backup importado'); } catch (err) { alert('Falha ao importar: ' + err.message); } };
      rd.readAsText(f);
    };

    desenhar();
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    }
  }
  init();
})();
