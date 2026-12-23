import { h, childrenOf } from './mindmap.js';

export function openFlashcards(dlg, nodes, startId, rate) {
  const queue = [];
  (function walk(n, path) {
    const kids = childrenOf(nodes, n.id), answers = kids.map(k => k.content).filter(t => t.trim());
    if (answers.length) queue.push({ n, path, answers });
    kids.forEach(k => walk(k, [...path, n.content]));
  })(nodes.find(n => startId ? n.id === startId : n.parentId === null), []);
  const total = queue.length, stats = [0, 0, 0];
  const close = () => h('button', { textContent: 'Đóng', onclick: () => dlg.close() });
  function show() {
    const c = queue[0];
    if (!c) return dlg.replaceChildren(h('h2', { textContent: total ? 'Hoàn thành!' : 'Chưa có thẻ. Hãy thêm ý con.' }),
      h('p', { textContent: total ? `${total} thẻ · Quên ${stats[0]} lần · Tạm nhớ ${stats[1]} · Thuộc ${stats[2]}` : '' }), close());
    const buttons = ['Quên', 'Tạm nhớ', 'Thuộc làu'].map((t, level) => h('button', { textContent: t, disabled: true, onclick: () => {
      stats[level]++; rate(c.n.id, level); queue.shift();
      if (level === 0) queue.push(c);
      show();
    } }));
    const flip = h('div', { className: 'flip' },
      h('div', { className: 'face' }, h('small', { textContent: c.path.join(' › ') }), h('h2', { textContent: c.n.content }), 'Bấm để lật thẻ'),
      h('div', { className: 'face' }, h('ul', {}, ...c.answers.map(a => h('li', { textContent: a })))));
    const card = h('div', { className: 'card', onclick: () => { flip.classList.toggle('back'); buttons.forEach(b => b.disabled = false); } }, flip);
    dlg.replaceChildren(h('small', { textContent: `${total - queue.length} / ${total}` }),
      h('progress', { max: total, value: total - queue.length }), card, ...buttons, ' ', close());
  }
  show();
  dlg.showModal();
}
