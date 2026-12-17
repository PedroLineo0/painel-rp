/* Camada de dados: tudo em localStorage. Todo registro carrega o campo `unidade`. */
(function () {
  const KEY = 'radioprot.v1';
  const UNIDADES = ['Nazareno', 'São João'];
  const base = () => ({ versao: 1, unidade: 'Todas', prazos: [], tarefas: [], conclusoes: {} });
  let state = base();
  const subs = new Set();

  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && s.versao) state = Object.assign(base(), s);
  } catch (e) { /* dados corrompidos: começa vazio */ }

  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const visivel = u => state.unidade === 'Todas' || u === state.unidade;

  function commit() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); }
    catch (e) { alert('Não foi possível salvar: o armazenamento do navegador está cheio ou bloqueado. Exporte um backup.'); }
    subs.forEach(f => f());
  }

  window.Store = {
    UNIDADES,
    get unidade() { return state.unidade; },
    setUnidade(u) { state.unidade = u; commit(); },
    subscribe(f) { subs.add(f); },

    prazos: {
      listar: () => state.prazos.filter(p => visivel(p.unidade)),
      obter: id => state.prazos.find(p => p.id === id),
      salvar(d) {
        const i = d.id ? state.prazos.findIndex(p => p.id === d.id) : -1;
        if (i > -1) state.prazos[i] = Object.assign({}, state.prazos[i], d);
        else state.prazos.push(Object.assign({}, d, { id: uid() }));
        commit();
      },
      remover(id) { state.prazos = state.prazos.filter(p => p.id !== id); commit(); }
    },

    tarefas: {
      // Tarefas são modelos recorrentes; a conclusão é registrada por mês ("AAAA-MM").
      listar: () => state.tarefas.filter(t => visivel(t.unidade)),
      adicionar(titulo, unidade) { state.tarefas.push({ id: uid(), unidade, titulo }); commit(); },
      remover(id) {
        state.tarefas = state.tarefas.filter(t => t.id !== id);
        Object.keys(state.conclusoes).forEach(m => { delete state.conclusoes[m][id]; });
        commit();
      },
      feita: (mes, id) => !!(state.conclusoes[mes] && state.conclusoes[mes][id]),
      alternar(mes, id) {
        const m = state.conclusoes[mes] || (state.conclusoes[mes] = {});
        if (m[id]) delete m[id]; else m[id] = true;
        commit();
      }
    },

    exportar() {
      return JSON.stringify(Object.assign({}, state, { exportadoEm: new Date().toISOString() }), null, 2);
    },
    importar(texto) {
      const d = JSON.parse(texto);
      if (!d || typeof d !== 'object' || !Array.isArray(d.prazos) || !Array.isArray(d.tarefas)) {
        throw new Error('Arquivo de backup inválido.');
      }
      const unidadeOk = u => UNIDADES.includes(u);
      state = Object.assign(base(), {
        unidade: ['Todas'].concat(UNIDADES).includes(d.unidade) ? d.unidade : 'Todas',
        prazos: d.prazos.filter(p => p && p.id && unidadeOk(p.unidade)),
        tarefas: d.tarefas.filter(t => t && t.id && unidadeOk(t.unidade)),
        conclusoes: d.conclusoes && typeof d.conclusoes === 'object' ? d.conclusoes : {}
      });
      commit();
    }
  };
})();
