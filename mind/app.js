import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import * as A from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import * as F from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
import { firebaseConfig } from './firebase-config.js';
import { h, color, childrenOf, renderMindmap } from './mindmap.js';
import { openFlashcards } from './flashcard.js';

const app = initializeApp(firebaseConfig), auth = A.getAuth(app);
const db = F.initializeFirestore(app, { localCache: F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() }) });
const $ = id => document.getElementById(id);
const docs = new Map(), timers = new Map(), shown = new Set(), view = { x: 40, y: 200, s: 1 };
let current = null, map = false, recall = false, unsub = null, meta = {};

const ref = id => F.doc(db, 'users', auth.currentUser.uid, 'documents', id);
const fail = e => alert('Lỗi: ' + e.message);
const cur = () => docs.get(current);
const root = () => cur().nodes.find(n => n.parentId === null);
const node = (parentId, content = '') => ({ id: crypto.randomUUID(), parentId, content, orderIndex: 0, isCollapsed: false, memoryLevel: 0, updatedAt: Date.now() });

/* Đúng định dạng SyncRepository.kt: nodes là mảng trong tài liệu, trường gập là "collapsed". */
function normalize(d) { d.nodes.forEach(n => n.isCollapsed = !!n.collapsed); return d; }
function push(id) {
  clearTimeout(timers.get(id)); timers.delete(id);
  const d = docs.get(id);
  if (!d) return;
  const nodes = d.nodes.map(({ isCollapsed, ...n }) => ({ ...n, collapsed: isCollapsed }));
  F.setDoc(ref(id), { title: d.title, createdAt: d.createdAt, updatedAt: d.updatedAt, nodes }).catch(fail);
}
function commit(fn, rerender = true) {
  const d = cur(), id = current;
  fn(d.nodes);
  d.updatedAt = Math.max(Date.now(), d.updatedAt + 1);
  d.title = root().content;
  clearTimeout(timers.get(id)); timers.set(id, setTimeout(() => push(id), 400));
  if (rerender) render(); else renderList();
}
const change = (id, patch, rerender) => commit(ns => Object.assign(ns.find(n => n.id === id) ?? {}, patch, { updatedAt: Date.now() }), rerender);
const order = (list, parentId) => list.forEach((n, i) => Object.assign(n, { parentId, orderIndex: i, updatedAt: Date.now() }));

function focus(id, pos) {
  const el = document.querySelector(`[data-id="${id}"]`);
  if (!el) return;
  el.focus();
  el.setSelectionRange(pos ?? el.value.length, pos ?? el.value.length);
}
function add(after) {
  const n = node(after.parentId ?? after.id);
  commit(ns => {
    const list = childrenOf(ns, n.parentId);
    list.splice(after.parentId ? list.findIndex(x => x.id === after.id) + 1 : 0, 0, n);
    ns.push(n); order(list, n.parentId);
  });
  focus(n.id);
}
function indent(n) {
  const list = childrenOf(cur().nodes, n.parentId), prev = list[list.indexOf(n) - 1];
  if (!prev) return;
  commit(ns => { order([...childrenOf(ns, prev.id), n], prev.id); prev.isCollapsed = false; });
}
function outdent(n) {
  const p = cur().nodes.find(x => x.id === n.parentId);
  if (!p?.parentId) return;
  commit(ns => { const list = childrenOf(ns, p.parentId); list.splice(list.indexOf(p) + 1, 0, n); order(list, p.parentId); });
}
function onKey(e, n) {
  if (e.isComposing) return; // không cắt ngang bộ gõ tiếng Việt
  const inputs = [...document.querySelectorAll('.row input')], i = inputs.indexOf(e.target), at = e.target.selectionStart;
  if (e.key === 'Enter') add(n);
  else if (e.key === 'Tab') { e.shiftKey ? outdent(n) : indent(n); focus(n.id, at); }
  else if (e.key === 'ArrowUp' && i > 0) focus(inputs[i - 1].dataset.id);
  else if (e.key === 'ArrowDown' && inputs[i + 1]) focus(inputs[i + 1].dataset.id);
  else if (e.key === 'Backspace' && !n.content && !childrenOf(cur().nodes, n.id).length) {
    const prev = inputs[i - 1]?.dataset.id;
    commit(ns => ns.splice(ns.indexOf(n), 1));
    if (prev) focus(prev);
  } else return;
  e.preventDefault();
}

const hidden = (n, depth) => recall && depth > 0 && !shown.has(n.id);
const reveal = id => { shown.add(id); render(); };
const toggle = id => change(id, { isCollapsed: !cur().nodes.find(n => n.id === id).isCollapsed });

function renderOutline() {
  const box = h('div', { className: 'outline' });
  (function walk(parent, depth) {
    for (const n of childrenOf(cur().nodes, parent)) {
      const count = childrenOf(cur().nodes, n.id).length, row = h('div', { className: 'row' });
      for (let i = 1; i < depth; i++) { const g = h('span', { className: 'guide' }); g.style.borderColor = color(i); row.append(g); }
      const chip = h('button', { className: 'chip', tabIndex: -1, textContent: !count ? '•' : n.isCollapsed ? `+${count}` : '▾', onclick: () => count && toggle(n.id) });
      chip.style.color = color(depth);
      row.append(chip, hidden(n, depth)
        ? h('button', { className: 'hide', textContent: 'Bấm để xem', onclick: () => reveal(n.id) })
        : h('input', { value: n.content, oninput: e => change(n.id, { content: e.target.value }, false), onkeydown: e => onKey(e, n) }));
      if (!hidden(n, depth)) row.lastChild.dataset.id = n.id;
      box.append(row);
      if (!n.isCollapsed) walk(n.id, depth + 1);
    }
  })(root().id, 1);
  box.append(h('button', { textContent: '＋ Thêm ý', onclick: () => add(root()) }));
  $('view').replaceChildren(box);
}
function editNode(id) {
  const n = cur().nodes.find(x => x.id === id), dlg = $('dlg');
  const text = h('textarea', { value: n.content, rows: 3 });
  const level = h('select', {}, ...['Chưa nhớ', 'Tạm nhớ', 'Thuộc làu'].map((t, i) => h('option', { value: i, textContent: t })));
  level.value = n.memoryLevel;
  const save = () => { change(id, { content: text.value, memoryLevel: +level.value }); dlg.close(); };
  dlg.replaceChildren(text, level, ' ', h('button', { textContent: 'Lưu', onclick: save }), ' ',
    h('button', { textContent: 'Flashcard nhánh', onclick: () => { save(); cards(id); } }), ' ', h('button', { textContent: 'Hủy', onclick: () => dlg.close() }));
  dlg.showModal();
}
const cards = start => openFlashcards($('dlg'), cur().nodes, start, (id, memoryLevel) => change(id, { memoryLevel }));

function renderList() {
  const q = $('search').value.toLowerCase();
  $('docs').replaceChildren(...[...docs].filter(([, d]) => d.title.toLowerCase().includes(q)).sort((a, b) => b[1].updatedAt - a[1].updatedAt)
    .map(([id, d]) => h('li', { className: id === current ? 'on' : '', onclick: () => { current = id; shown.clear(); render(); } },
      h('div', { textContent: d.title || 'Không tên' }), h('small', { textContent: `${d.nodes.length} ý · ${new Date(d.updatedAt).toLocaleString('vi')}` }))));
  $('status').textContent = !navigator.onLine ? '○ Offline' : meta.hasPendingWrites || timers.size ? '◌ Đang đồng bộ…' : meta.fromCache ? '◌ Đang kết nối…' : '● Online';
}
function render() {
  if (!docs.has(current)) current = null;
  renderList();
  const a = document.activeElement, keep = a?.dataset.id, pos = a?.selectionStart;
  for (const id of ['title', 'mode', 'eye', 'cards', 'md', 'del']) $(id).disabled = !current;
  $('mode').textContent = map ? 'Outline' : 'Mindmap';
  $('eye').classList.toggle('on', recall);
  if (!current) { $('title').value = ''; return $('view').replaceChildren(h('p', { className: 'outline', textContent: 'Chọn hoặc tạo tài liệu.' })); }
  if (document.activeElement !== $('title')) $('title').value = cur().title;
  if (map) renderMindmap($('view'), cur().nodes, view, { hidden, reveal, toggle, edit: editNode });
  else renderOutline();
  if (keep) focus(keep, pos);
}

$('new').onclick = () => {
  const id = crypto.randomUUID(), now = Date.now(), r = node(null, 'Tài liệu mới');
  docs.set(id, { title: r.content, createdAt: now, updatedAt: now, nodes: [r] });
  current = id; push(id); render(); $('title').select();
};
$('title').oninput = e => change(root().id, { content: e.target.value }, false);
$('title').onkeydown = e => { if (e.key === 'Enter' && !e.isComposing && !map) add(root()); };
$('search').oninput = renderList;
$('mode').onclick = () => { map = !map; render(); };
document.onkeydown = e => { if (e.altKey && e.code === 'KeyM' && current) { e.preventDefault(); $('mode').click(); } };
$('eye').onclick = () => { recall = !recall; shown.clear(); render(); };
$('cards').onclick = () => cards(null);
$('md').onclick = () => {
  const md = (n, d) => '  '.repeat(d) + '- ' + n.content + '\n' + childrenOf(cur().nodes, n.id).map(c => md(c, d + 1)).join('');
  const url = URL.createObjectURL(new Blob([md(root(), 0)], { type: 'text/markdown' }));
  h('a', { href: url, download: (cur().title || 'mindoutline').replace(/[\\/:*?"<>|]/g, '_') + '.md' }).click();
  URL.revokeObjectURL(url);
};
$('del').onclick = () => {
  if (!confirm(`Xóa “${cur().title}”?`)) return;
  const id = current;
  clearTimeout(timers.get(id)); timers.delete(id); docs.delete(id);
  F.setDoc(ref(id), { deleted: true }).catch(fail); // bia mộ để app Android cũng xóa
  render();
};

const creds = () => [$('email').value.trim(), $('pass').value];
$('login').onsubmit = e => { e.preventDefault(); A.signInWithEmailAndPassword(auth, ...creds()).catch(fail); };
$('register').onclick = () => $('login').reportValidity() && A.createUserWithEmailAndPassword(auth, ...creds()).catch(fail);
$('anon').onclick = () => A.signInAnonymously(auth).catch(fail);
$('account').onclick = () => {
  if (!auth.currentUser.isAnonymous || confirm('Đăng xuất ẩn danh sẽ không vào lại được dữ liệu này. Tiếp tục?')) { [...timers.keys()].forEach(push); A.signOut(auth); }
};

A.onAuthStateChanged(auth, user => {
  unsub?.(); docs.clear(); current = null;
  $('login').hidden = !!user; $('app').hidden = !user;
  if (!user) return;
  $('account').textContent = `Đăng xuất (${user.email ?? 'ẩn danh'})`;
  unsub = F.onSnapshot(F.collection(db, 'users', user.uid, 'documents'), { includeMetadataChanges: true }, snap => {
    meta = snap.metadata;
    let changed = false;
    for (const c of snap.docChanges()) {
      const id = c.doc.id, d = c.doc.data();
      if (timers.has(id)) continue; // đang gõ: giữ bản cục bộ, sẽ ghi đè sau
      if (c.type === 'removed' || d.deleted) changed = docs.delete(id) || changed;
      else if (docs.get(id)?.updatedAt !== d.updatedAt) { docs.set(id, normalize(d)); changed = true; }
    }
    changed ? render() : renderList();
  }, fail);
  render();
});
addEventListener('online', renderList);
addEventListener('offline', renderList);
addEventListener('pagehide', () => [...timers.keys()].forEach(push));
