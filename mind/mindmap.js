export const COLORS = ['#2F6B5B', '#4777B8', '#B9732F', '#8660A8'];
export const color = d => COLORS[Math.min(d, 3)];
export function h(tag, props = {}, ...kids) {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...kids);
  return e;
}
export const childrenOf = (nodes, id) => nodes.filter(n => n.parentId === id).sort((a, b) => a.orderIndex - b.orderIndex);

const W = 190, H = 64, GX = 60, GY = 14;
function layout(nodes) {
  const out = new Map();
  // Mỗi nhánh chiếm một dải dọc riêng nên các ô không đè nhau.
  function place(n, depth, top) {
    const kids = n.isCollapsed ? [] : childrenOf(nodes, n.id);
    let y = top;
    for (const k of kids) y += place(k, depth + 1, y) + GY;
    const height = Math.max(H, y - top - GY);
    out.set(n.id, { n, depth, x: depth * (W + GX), y: top + (height - H) / 2 });
    return height;
  }
  const root = nodes.find(n => n.parentId === null);
  if (root) place(root, 0, 0);
  return out;
}

export function renderMindmap(box, nodes, view, { hidden, reveal, toggle, edit }) {
  const pos = layout(nodes), NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg'), world = h('div', { className: 'world' }, svg);
  const map = h('div', { className: 'map' }, world);
  for (const p of pos.values()) {
    const par = pos.get(p.n.parentId);
    if (par) {
      const x1 = par.x + W, y1 = par.y + H / 2, y2 = p.y + H / 2, m = (x1 + p.x) / 2;
      const path = document.createElementNS(NS, 'path');
      Object.entries({ d: `M${x1} ${y1}C${m} ${y1} ${m} ${y2} ${p.x} ${y2}`, fill: 'none', stroke: color(p.depth), 'stroke-width': 3, opacity: .7 })
        .forEach(([k, v]) => path.setAttribute(k, v));
      svg.append(path);
    }
    const hide = hidden(p.n, p.depth);
    const el = h('div', { className: 'node' }, h('span', { textContent: hide ? '?' : p.n.content }));
    el.style.cssText = `left:${p.x}px;top:${p.y}px;border-color:${color(p.depth)}`;
    el.onclick = () => hide && reveal(p.n.id);
    el.ondblclick = () => !hide && edit(p.n.id);
    const count = childrenOf(nodes, p.n.id).length;
    if (count) el.append(h('button', { className: 'chip', textContent: p.n.isCollapsed ? `+${count}` : '−',
      onclick: e => { e.stopPropagation(); toggle(p.n.id); }, ondblclick: e => e.stopPropagation() }));
    world.append(el);
  }
  const apply = () => {
    world.style.transform = `translate(${view.x}px,${view.y}px) scale(${view.s})`;
    map.style.backgroundPosition = `${view.x}px ${view.y}px`;
  };
  map.onwheel = e => {
    e.preventDefault();
    const r = map.getBoundingClientRect(), cx = e.clientX - r.left, cy = e.clientY - r.top;
    const s = Math.min(3, Math.max(.2, view.s * Math.exp(-e.deltaY * .0015))), k = s / view.s;
    Object.assign(view, { s, x: cx - (cx - view.x) * k, y: cy - (cy - view.y) * k });
    apply();
  };
  map.onpointerdown = e => { if (e.target === map || e.target === world) map.setPointerCapture(e.pointerId); };
  map.onpointermove = e => {
    if (!map.hasPointerCapture(e.pointerId)) return;
    view.x += e.movementX; view.y += e.movementY; apply();
  };
  apply();
  box.replaceChildren(map);
}
