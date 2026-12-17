/* Módulo Tarefas Mensais: checklist recorrente por mês/ano, separado por unidade. */
window.ModTarefas = (function () {
  const pad = n => String(n).padStart(2, '0');
  const hoje = new Date();
  let mes = `${hoje.getFullYear()}-${pad(hoje.getMonth() + 1)}`;

  function deslocar(n) {
    const [y, m] = mes.split('-').map(Number);
    const d = new Date(y, m - 1 + n, 1);
    mes = `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
  }
  function rotulo() {
    const [y, m] = mes.split('-').map(Number);
    const s = new Date(y, m - 1, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  function render(root) {
    const { icon } = UI;
    const unis = Store.unidade === 'Todas' ? Store.UNIDADES : [Store.unidade];
    root.innerHTML = `
      <div class="toolbar">
        <div class="month">
          <button class="btn icon" type="button" data-m="-1" aria-label="Mês anterior">${icon('chevL')}</button>
          <input type="month" id="tf-mes" value="${mes}" aria-label="Mês de referência">
          <button class="btn icon" type="button" data-m="1" aria-label="Próximo mês">${icon('chevR')}</button>
        </div>
        <form class="addrow" id="tf-add">
          <input type="text" id="tf-t" required placeholder="Nova tarefa recorrente" aria-label="Nova tarefa">
          <select id="tf-u" aria-label="Unidade da tarefa">${unis.map(u => `<option>${u}</option>`).join('')}</select>
          <button class="btn primary">${icon('plus')}Adicionar</button>
        </form>
      </div>
      <h2 id="tf-rot" style="font-size:16px;margin:0 0 12px"></h2>
      <div id="tf-body"></div>`;

    root.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { deslocar(+b.dataset.m); root.querySelector('#tf-mes').value = mes; desenhar(root); });
    root.querySelector('#tf-mes').onchange = e => { if (e.target.value) { mes = e.target.value; desenhar(root); } };
    root.querySelector('#tf-add').onsubmit = e => {
      e.preventDefault();
      const t = root.querySelector('#tf-t');
      Store.tarefas.adicionar(t.value.trim(), root.querySelector('#tf-u').value);
      UI.toast('Tarefa adicionada');
    };
    root.querySelector('#tf-body').onclick = e => {
      const b = e.target.closest('[data-rm]');
      if (b && confirm('Excluir esta tarefa de todos os meses?')) Store.tarefas.remover(b.dataset.rm);
    };
    root.querySelector('#tf-body').onchange = e => {
      if (e.target.matches('[data-ck]')) Store.tarefas.alternar(mes, e.target.dataset.ck);
    };
    desenhar(root);
  }

  function bloco(titulo, tarefas) {
    const { esc, icon } = UI;
    const feitas = tarefas.filter(t => Store.tarefas.feita(mes, t.id)).length;
    const pct = tarefas.length ? Math.round(feitas / tarefas.length * 100) : 0;
    return `<section class="card bloco">
      <div class="bloco-h"><h2>${esc(titulo)}</h2>
        <div class="prog" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="width:${pct}%"></i></div>
        <span class="num">${feitas}/${tarefas.length} · ${pct}%</span></div>
      ${tarefas.length ? tarefas.map(t => {
        const ok = Store.tarefas.feita(mes, t.id);
        return `<div class="item${ok ? ' feita' : ''}"><label><input type="checkbox" data-ck="${t.id}"${ok ? ' checked' : ''}><span>${esc(t.titulo)}</span></label>
          <button class="btn icon ghost danger" data-rm="${t.id}" type="button" aria-label="Excluir tarefa">${icon('trash')}</button></div>`;
      }).join('') : '<div class="vazio">Nenhuma tarefa cadastrada para esta unidade.</div>'}
    </section>`;
  }

  function desenhar(root) {
    root.querySelector('#tf-rot').textContent = rotulo();
    const todas = Store.tarefas.listar();
    const unis = Store.unidade === 'Todas' ? Store.UNIDADES : [Store.unidade];
    let html = '';
    if (unis.length > 1) html += bloco('Todas as unidades', todas);
    html += unis.map(u => bloco(u, todas.filter(t => t.unidade === u))).join('');
    root.querySelector('#tf-body').innerHTML = html;
  }

  return { render };
})();
