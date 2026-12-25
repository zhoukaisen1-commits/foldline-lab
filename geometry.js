// One grid unit = 0.1 mm. Layout positions are integers; offsets can be continuous.
// The same implementation runs in Node and in a local, network-free proof sheet.
(function (host) {
  'use strict';
  // Canonicalize signed zero, including clamping to [-0, 0].
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n)) + 0;
  function requireValue(ok, name) {
    if (!ok) throw new Error('Check ' + name);
  }
  function vector(value, n, label, min = 0) {
    requireValue(Array.isArray(value) && value.length === n, label);
    for (let i=0; i<n; ++i) {
      requireValue(Number.isInteger(value[i]) && value[i] >= min && value[i] <= 100000, label);
    }
  }
  function validate(ticket, art) {
    requireValue(ticket && ticket.unit === '0.1mm' && typeof ticket.id === 'string' &&
      /^[A-Z0-9]{3,20}$/.test(ticket.id), 'ticket and units');
    requireValue(art && art.job === ticket.id, 'job ID');
    vector(ticket.panel, 2, 'panel', 1);
    vector(ticket.print, 2, 'print tolerance');
    vector(ticket.insets, 4, 'copy insets');
    vector([ticket.overhang, ticket.gap], 2, 'cut extension and gap');
    vector(art.bleed, 2, 'top and bottom background');
    vector(art.box, 4, 'copy rectangle', -100000);
    requireValue(art.box[2] > 0 && art.box[3] > 0, 'copy dimensions');
    requireValue(Array.isArray(ticket.marks) && ticket.marks.length <= 24, 'marks (0 to 24)');
    for (const mark of ticket.marks) {
      requireValue(mark && ['shared','independent'].includes(mark.mode), 'layer coupling');
      vector(mark.drift, 2, 'mark tolerance');
      requireValue(mark.mode !== 'shared' || mark.drift.every(n => n === 0), 'shared-layer drift');
      vector(mark.box, 4, 'mark bounds');
      requireValue(mark.box[2] > 0 && mark.box[3] > 0 &&
        mark.box[0] + mark.box[2] <= ticket.panel[0] &&
        mark.box[1] + mark.box[3] <= ticket.panel[1], 'nominal mark on panel');
    }
  }
  function travel(t, m, axis) {
    return m.mode === 'shared' ? 0 : t.print[axis] + m.drift[axis];
  }
  // The larger of the two signed edge gaps on one axis is minimized by
  // aligning the centers, clamped to the reachable relative displacement.
  function axisWitness(t, box, m, axis) {
    const p = box[axis], a = box[axis+2], q = m.box[axis], b = m.box[axis+2];
    const radius = travel(t, m, axis);
    const relative = clamp((2*q + b - 2*p - a) / 2, -radius, radius);
    const ink = clamp(relative, -t.print[axis], t.print[axis]);
    return { gap: Math.max(q - p - a - relative, p - q - b + relative),
      ink, mark: ink - relative };
  }
  function worst(t, box, m) {
    const x = axisWitness(t, box, m, 0), y = axisWitness(t, box, m, 1);
    return { ink: [x.ink, y.ink], mark: [x.mark, y.mark],
      separation: Math.max(x.gap, y.gap), reserve: Math.max(x.gap, y.gap) - t.gap };
  }
  function frame(t, box) {
    const [w,h] = t.panel, [l,u,r,b] = t.insets, [dx,dy] = t.print;
    return [l+dx, u+dy, w-r-dx-box[2], h-b-dy-box[3]];
  }
  function evaluate(t, art) {
    validate(t, art);
    const [x,y] = art.box, [l,u,r,b] = frame(t,art.box);
    const edges = [x-l, y-u, r-x, b-y];
    const cuts = art.bleed.map(n => n-t.print[1]-t.overhang);
    const marks = t.marks.map(m => worst(t,art.box,m));
    const copyOK = edges.every(v => v>=0) && marks.every(m => m.reserve>=0);
    const backgroundOK = cuts.every(v => v>=0);
    return {ok:copyOK && backgroundOK, copyOK, backgroundOK, edges, cuts, marks};
  }
  function nearest(t, art) {
    const review = evaluate(t,art);
    if (!review.backgroundOK) return {status:'fix-background'};
    const [l,u,r,b] = frame(t,art.box);
    if (r < l || b < u) return {status:'no-fit'};
    const [ox,oy,w,h] = art.box;
    function candidates(axis, lo, hi) {
      const set = new Set([lo,hi,clamp(art.box[axis],lo,hi)]);
      for (const mark of t.marks) {
        const d = t.gap + travel(t,mark,axis);
        set.add(mark.box[axis] - art.box[axis+2] - d);
        set.add(mark.box[axis] + mark.box[axis+2] + d);
      }
      return [...set].filter(v => v>=lo && v<=hi);
    }
    const xs = candidates(0,l,r), ys = candidates(1,u,b);
    let best;
    // Every feasible box of half-plane choices contains its L1 projection.
    // The two coordinates of that projection are among these contacts.
    for (const x of xs) for (const y of ys) {
      const box = [x,y,w,h];
      if (t.marks.some(m => worst(t,box,m).reserve < 0)) continue;
      const rank = [Math.abs(x-ox)+Math.abs(y-oy), Math.abs(y-oy), y, x];
      if (best) {
        const k = rank.findIndex((v,i) => v !== best.rank[i]);
        if (k === -1 || rank[k] >= best.rank[k]) continue;
      }
      best = {box,rank};
    }
    if (!best) return {status:'no-fit'};
    return {status:best.rank[0] === 0 ? 'keep' : 'move', box:best.box,
      delta:[best.box[0]-ox,best.box[1]-oy], cost:best.rank[0]};
  }
  host.Foldline = Object.freeze({evaluate,nearest});
})(globalThis);
