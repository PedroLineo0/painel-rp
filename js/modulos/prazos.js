/* Módulo Prazos: cadastro, edição, exclusão e tabela com semáforo automático. */
window.ModPrazos = (function () {
  const filtro = { q: '', st: 'todos' };
  const ROT = { ok: 'Em dia', aten: 'Atenção', venc: 'Vencido' };
  const CATEGORIAS = ['Licença / autorização', 'Calibração', 'Teste de constância', 'Monitoração individual', 'Levantamento radiométrico', 'Controle de qualidade'];

  function status(v) {
    const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
    const dias = Math.round((new Date(v + 'T00:00:00') - hoje) / 864e5);
    return { dias, k: dias < 0 ? 'venc' : dias <= 30 ? 'aten' : 'ok' };
  }
  const fmt = v => v.split('-').reverse().join('/');
  const restante = s => s.dias < 0 ? `${-s.dias} d em atraso` : s.dias === 0 ? 'Vence hoje' : `${s.dias} d`;

  function render(root) {
    const { esc, icon } = UI;
    root.innerHTML = `
      <div id="pz-resumo" class="stats"></div>
      <div class="toolbar">
        <input class="grow" type="search" id="pz-q" placeholder="Buscar por prazo ou categoria" value="${esc(filtro.q)}" aria-label="Buscar">
        <select id="pz-st" aria-label="Filtrar por situação">
          <option value="todos">Todas as situações</option>
          <option value="ok">Em dia</option><option value="aten">Atenção (até 30 dias)</option><option value="venc">Vencido</option>
        </select>
        <button class="btn primary" id="pz-add" type="button">${icon('plus')}Novo prazo</button>
      </div>
      <div class="card table-wrap" id="pz-tab"></div>`;
    root.querySelector('#pz-st').value = filtro.st;
    root.querySelector('#pz-q').oninput = e => { filtro.q = e.target.value; desenhar(root); };
    root.querySelector('#pz-st').onchange = e => { filtro.st = e.target.value; desenhar(root); };
    root.querySelector('#pz-add').onclick = () => abrir();
    root.querySelector('#pz-tab').onclick = e => {
      const b = e.target.closest('[data-a]'); if (!b) return;
      if (b.dataset.a === 'ed') abrir(b.dataset.id);
      else if (confirm('Excluir este prazo?')) Store.prazos.remover(b.dataset.id);
    };
    desenhar(root);
  }

  function desenhar(root) {
    const { esc, icon } = UI;
    const todos = Store.prazos.listar().map(p => Object.assign({ s: status(p.vencimento) }, p));
    const n = k => todos.filter(p => p.s.k === k).length;
    root.querySelector('#pz-resumo').innerHTML =
      `<div class="card stat ok"><b>${n('ok')}</b><span>Em dia</span></div>
       <div class="card stat aten"><b>${n('aten')}</b><span>Atenção em 30 dias</span></div>
       <div class="card stat venc"><b>${n('venc')}</b><span>Vencidos</span></div>`;

    const q = filtro.q.trim().toLowerCase();
    const lista = todos
      .filter(p => (filtro.st === 'todos' || p.s.k === filtro.st) &&
        (!q || (p.titulo + ' ' + (p.categoria || '')).toLowerCase().includes(q)))
      .sort((a, b) => a.vencimento.localeCompare(b.vencimento));

    const tab = root.querySelector('#pz-tab');
    if (!lista.length) {
      tab.innerHTML = `<div class="vazio">${todos.length ? 'Nenhum prazo corresponde ao filtro.' : 'Nenhum prazo cadastrado. Use "Novo prazo" para começar.'}</div>`;
      return;
    }
    tab.innerHTML = `<table><thead><tr><th>Situação</th><th>Prazo</th><th>Unidade</th><th>Vencimento</th><th>Restante</th><th></th></tr></thead><tbody>` +
      lista.map(p => `<tr>
        <td><span class="badge ${p.s.k}">${ROT[p.s.k]}</span></td>
        <td>${esc(p.titulo)}<small>${esc(p.categoria || '')}${p.obs ? (p.categoria ? ' · ' : '') + esc(p.obs) : ''}</small></td>
        <td>${esc(p.unidade)}</td>
        <td class="num">${fmt(p.vencimento)}</td>
        <td class="num ${p.s.k === 'venc' ? 'txt-venc' : p.s.k === 'aten' ? 'txt-aten' : ''}">${restante(p.s)}</td>
        <td class="acoes">
          <button class="btn icon ghost" data-a="ed" data-id="${p.id}" aria-label="Editar">${icon('edit')}</button>
          <button class="btn icon ghost danger" data-a="rm" data-id="${p.id}" aria-label="Excluir">${icon('trash')}</button>
        </td></tr>`).join('') + `</tbody></table>`;
  }

  function abrir(id) {
    const { esc } = UI;
    const p = id ? Store.prazos.obter(id) : { unidade: Store.unidade === 'Todas' ? Store.UNIDADES[0] : Store.unidade, titulo: '', categoria: '', vencimento: '', obs: '' };
    const dlg = document.createElement('dialog');
    dlg.className = 'modal';
    dlg.innerHTML = `<form>
      <h2>${id ? 'Editar prazo' : 'Novo prazo'}</h2>
      <label class="f"><span>Descrição</span><input type="text" name="titulo" required value="${esc(p.titulo)}"></label>
      <div class="row">
        <label class="f"><span>Unidade</span><select name="unidade">${Store.UNIDADES.map(u => `<option${u === p.unidade ? ' selected' : ''}>${u}</option>`).join('')}</select></label>
        <label class="f"><span>Vencimento</span><input type="date" name="vencimento" required value="${esc(p.vencimento)}"></label>
      </div>
      <label class="f"><span>Categoria</span><input type="text" name="categoria" list="pz-cats" value="${esc(p.categoria || '')}"></label>
      <datalist id="pz-cats">${CATEGORIAS.map(c => `<option value="${c}">`).join('')}</datalist>
      <label class="f"><span>Observações</span><textarea name="obs">${esc(p.obs || '')}</textarea></label>
      <div class="fim"><button type="button" class="btn" data-x>Cancelar</button><button class="btn primary">Salvar</button></div>
    </form>`;
    document.body.appendChild(dlg);
    dlg.showModal();
    dlg.addEventListener('close', () => dlg.remove());
    dlg.querySelector('[data-x]').onclick = () => dlg.close();
    dlg.querySelector('form').onsubmit = e => {
      e.preventDefault();
      const f = new FormData(e.target);
      Store.prazos.salvar({
        id: id || undefined, unidade: f.get('unidade'), titulo: f.get('titulo').trim(),
        categoria: f.get('categoria').trim(), vencimento: f.get('vencimento'), obs: f.get('obs').trim()
      });
      dlg.close();
      UI.toast(id ? 'Prazo atualizado' : 'Prazo cadastrado');
    };
  }

  return { render };
})();
