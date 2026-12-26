export const COLORS = ['#2F6B5B', '#4777B8', '#B9732F', '#8660A8'];
export const color = d => COLORS[Math.min(d, 3)];
export function h(tag, props = {}, ...kids) {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...kids);
  return e;
}
export const childrenOf = (nodes, id) => nodes.filter(n => n.parentId === id).sort((a, b) => a.orderIndex - b.orderIndex);

const W = 190, H = 64, GX = 60, GY = 14;
function tree(nodes, root, kidsOfRoot, org) {
  const out = new Map(), size = org ? W : H, step = org ? H + GX : W + GX;
  function place(n, depth, top) {
    const kids = n.isCollapsed ? [] : n === root ? kidsOfRoot : childrenOf(nodes, n.id);
    let at = top;
    for (const k of kids) at += place(k, depth + 1, at) + GY;
    const band = Math.max(size, at - top - GY), cross = top + (band - size) / 2;
    out.set(n.id, { n, depth, x: org ? cross : depth * step, y: org ? depth * step : cross });
    return band;
  }
  place(root, 0, 0);
  return out;
}
function layout(nodes, type) {
  const root = nodes.find(n => n.parentId === null), kids = childrenOf(nodes, root.id);
  if (type !== 'BALANCED_TREE') return tree(nodes, root, kids, type === 'ORG_CHART');
  if (type === 'FISHBONE') return fishbone(nodes, root);
  const half = Math.ceil(kids.length / 2);
  const right = tree(nodes, root, kids.slice(0, half)), left = tree(nodes, root, kids.slice(half));
  const dy = right.get(root.id).y - left.get(root.id).y;
  for (const [id, p] of left) if (id !== root.id) right.set(id, { ...p, x: -p.x, y: p.y + dy });
  return right;
}

function fishbone(nodes, root) {
  const out = new Map([[root.id, { n: root, depth: 0, x: 0, y: -H / 2 }]]);
  const main = root.isCollapsed ? [] : childrenOf(nodes, root.id);
  let x = W + 80;
  for (let i = 0; i < main.length; i += 2) {
    let deepest = 1;
    main.slice(i, i + 2).forEach((branch, side) => {
      let row = 0;
      (function put(n, depth) {
        const away = H + 40 + row++ * (H + GY);
        out.set(n.id, { n, depth, x: x + (depth - 1) * 30, y: (side ? away : -away) - H / 2 });
        deepest = Math.max(deepest, depth);
        if (!n.isCollapsed) childrenOf(nodes, n.id).forEach(k => put(k, depth + 1));
      })(branch, 1);
    });
    x += W + (deepest - 1) * 30 + 80;
  }
  return out;
}

export function renderMindmap(box, nodes, view, { hidden, reveal, toggle, edit, check, layout: type }) {
  const pos = layout(nodes, type), NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg'), world = h('div', { className: 'world' }, svg);
  const map = h('div', { className: 'map' }, world);
  for (const p of pos.values()) {
    const par = pos.get(p.n.parentId);
    if (par) {
      const org = type === 'ORG_CHART', dir = p.x < par.x ? -1 : 1;
      const x1 = par.x + W / 2 + (org ? 0 : dir * W / 2), y1 = par.y + (org ? H : H / 2);
      const x2 = p.x + W / 2 - (org ? 0 : dir * W / 2), y2 = p.y + (org ? 0 : H / 2);
      const curve = org ? `C${x1} ${(y1 + y2) / 2} ${x2} ${(y1 + y2) / 2}` : `C${(x1 + x2) / 2} ${y1} ${(x1 + x2) / 2} ${y2}`;
      const path = document.createElementNS(NS, 'path');
      Object.entries({ d: type !== 'FISHBONE' ? `M${x1} ${y1}${curve} ${x2} ${y2}`
        : par.depth === 0 ? `M${par.x + W} ${par.y + H / 2}H${p.x - 50}L${p.x} ${p.y + H / 2}`
        : `M${par.x + 15} ${par.y + (p.y < par.y ? 0 : H)}V${p.y + H / 2}H${p.x}`, fill: 'none', stroke: color(p.depth), 'stroke-width': 3, opacity: .7 })
        .forEach(([k, v]) => path.setAttribute(k, v));
      svg.append(path);
    }
    const hide = hidden(p.n, p.depth);
    const el = h('div', { className: 'node' }, h('span', { className: p.n.isCompleted ? 'done' : '', textContent: hide ? '?' : p.n.content }));
    el.prepend(check(p.n));
    const done = childrenOf(nodes, p.n.id).filter(c => c.isCompleted).length;
    if (done) el.append(h('small', { textContent: `${done}/${childrenOf(nodes, p.n.id).length}` }));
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
