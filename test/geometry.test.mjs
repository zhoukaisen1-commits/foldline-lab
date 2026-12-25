import test from 'node:test';
import assert from 'node:assert/strict';
import '../geometry.js';
import '../artwork.js';
import '../tickets.js';

const {evaluate,nearest} = globalThis.Foldline;
const {tickets} = globalThis.FoldlineTickets;
const shared = tickets.FL17P.spec;
const seal = tickets.FL17S.spec;
const drawing = (t, overrides={}) => ({...globalThis.KiteProof,job:t.id,...overrides});

test('equal nominal drawings, different physically attainable gaps', () => {
  const ink = evaluate(shared,drawing(shared));
  const sticker = evaluate(seal,drawing(seal));
  assert.equal(ink.ok,true);
  assert.equal(sticker.ok,false);
  assert.deepEqual(ink.cuts,[2,2]);
  assert.deepEqual(sticker.edges,[74,728,254,248]);
  assert.equal(ink.marks[0].separation,24);
  assert.equal(sticker.marks[0].separation,10);
  assert.equal(sticker.marks[0].ink[0],6);
  assert.equal(sticker.marks[0].mark[0],-8);
});

test('one grid step under the repair fails, equality passes', () => {
  const plan = nearest(seal,drawing(seal));
  assert.deepEqual(plan,{status:'move',box:[110,770,460,100],delta:[-10,0],cost:10});
  assert.equal(evaluate(seal,drawing(seal,{box:plan.box})).ok,true);
  assert.equal(evaluate(seal,drawing(seal,{box:[111,770,460,100]})).marks[0].reserve,-1);
  assert.equal(nearest(shared,drawing(shared)).status,'keep');
});

test('an independent census of all 221 positions closer than or tied with the recommended move', () => {
  const pass = [];
  let n=0;
  for (let dx=-10;dx<=10;dx++) for (let dy=-10;dy<=10;dy++) {
    if (Math.abs(dx)+Math.abs(dy)>10) continue;
    n++;
    // At these offsets, vertical projections always intersect. Use the two
    // extreme actual x coordinates directly, independent of the search code.
    if (604-8 - (120+dx+460+6) >= 20) pass.push([dx,dy]);
  }
  assert.equal(n,221);
  assert.deepEqual(pass,[[-10,0]]);
  assert.deepEqual(nearest(seal,drawing(seal)).delta,pass[0]);
});

test('a short background needs its own repair; the face borders are inclusive', () => {
  const failed=drawing(shared,{bleed:[25,26]});
  assert.equal(evaluate(shared,failed).copyOK,true);
  assert.deepEqual(evaluate(shared,failed).cuts,[-1,0]);
  assert.equal(nearest(shared,failed).status,'fix-background');
  assert.equal(evaluate(shared,drawing(shared,{box:[46,42,10,10],bleed:[26,26]})).ok,true);
  assert.equal(evaluate(shared,drawing(shared,{box:[45,42,10,10]})).ok,false);
  assert.equal(nearest(seal,drawing(seal,{box:[1,1,900,1]})).status,'no-fit');
});

test('reject unknown or mismatched job data before scoring', () => {
  assert.throws(()=>evaluate(seal,drawing(shared)),/job ID/);
  for (const patch of [{unit:'pt'},{gap:NaN},{print:[0]},{panel:[2.5,3]},
    {marks:[{...seal.marks[0],mode:'maybe'}]}, {marks:[{...seal.marks[0],mode:'shared'}]},
    {marks:[{...seal.marks[0],box:[604,718,900,40]}]}]) {
    assert.throws(()=>nearest({...seal,...patch},drawing(seal)),/Check/);
  }
  for (const box of [[3,7,0,9],[3,7,-1,9],[0,0,5],[0,0,undefined,9]]) {
    assert.throws(()=>evaluate(seal,drawing(seal,{box})),/Check/);
  }
});

function small(marks=[]) {
  return {id:'LAB',unit:'0.1mm',panel:[12,12],print:[0,0],insets:[0,0,0,0],
    overhang:0,gap:0,marks:marks.map(box=>({box,mode:'shared',drift:[0,0]}))};
}

test('blocked sheet, edge contact, equal-cost tie and two-axis repair', () => {
  const a={job:'LAB',box:[5,5,2,2],bleed:[0,0]};
  assert.equal(nearest(small([[0,0,12,12]]),a).status,'no-fit');
  assert.deepEqual(nearest(small([[5,5,2,2]]),a).delta,[-2,0]);
  assert.deepEqual(nearest(small([[5,0,7,12],[0,5,12,7]]),a).delta,[-2,-2]);
  assert.equal(evaluate(small([[7,5,2,2]]),a).ok,true);
  assert.equal(nearest(small(), {...a,box:[-1,-4,2,2]}).cost,5);
});

// Direct physical interval comparison. No contact candidate generation.
// For continuous rectangle motions the minimum of each V-shaped separation
// is at an endpoint or center alignment. All such coordinates are on the
// half grid for these integer inputs.
function actual(a, b, ix,iy,mx,my) {
  const x = a[0]+ix, y = a[1]+iy, u = b[0]+mx, v = b[1]+my;
  return Math.max(x-u-b[2], u-x-a[2], y-v-b[3], v-y-a[3]);
}
function shifts(radius) {
  return Array.from({length:radius*4+1},(_,i) => i/2-radius);
}
function census(t, box, m) {
  let gap=Infinity;
  for (const ix of shifts(t.print[0])) for (const iy of shifts(t.print[1])) {
    const xs=m.mode==='shared' ? [ix] : shifts(m.drift[0]);
    const ys=m.mode==='shared' ? [iy] : shifts(m.drift[1]);
    for (const mx of xs) for (const my of ys) {
      gap=Math.min(gap,actual(box,m.box,ix,iy,mx,my));
    }
  }
  return gap;
}
function generator() {
  let seed = 4297;
  return limit => {
    seed = (Math.imul(1664525,seed) + 1013904223)>>>0;
    return Math.floor(seed / 2**32 * limit);
  };
}

test('500 worst-case witnesses agree with independent offset enumeration', () => {
  const pick=generator();
  for (let i=0;i<500;i++) {
    const t=small([[pick(8),pick(8),1+pick(5),1+pick(5)]]);
    t.print=[pick(3),pick(3)];
    const m=t.marks[0];
    if (i%3) { m.mode='independent'; m.drift=[pick(3),pick(3)]; }
    const box=[pick(10),pick(10),1+pick(5),1+pick(5)];
    const w=evaluate(t,drawing(t,{box})).marks[0];
    assert.equal(w.separation,census(t,box,m));
    assert.equal(actual(box,m.box,...w.ink,...w.mark),w.separation);
    for (const k of [0,1]) {
      assert(Math.abs(w.ink[k])<=t.print[k]);
      if (m.mode==='shared') assert.equal(w.ink[k],w.mark[k]);
      else assert(Math.abs(w.mark[k])<=m.drift[k]);
    }
  }
});

function brute(t,a) {
  const [ox,oy,w,h] = a.box;
  const valid=[];
  for (let y=0;y<=t.panel[1]-h;++y) for (let x=0;x<=t.panel[0]-w;++x) {
    const [l,u,r,b] = t.insets;
    if(x-t.print[0]<l || y-t.print[1]<u || x+w+t.print[0]>t.panel[0]-r ||
       y+h+t.print[1]>t.panel[1]-b) continue;
    if (t.marks.some(m=>census(t,[x,y,w,h],m)<t.gap)) continue;
    valid.push([Math.abs(x-ox)+Math.abs(y-oy),Math.abs(y-oy),y,x]);
  }
  valid.sort((a,b)=>a[0]-b[0] || a[1]-b[1] || a[2]-b[2] || a[3]-b[3]);
  if (!valid.length) return {status:'no-fit'};
  const [cost,,y,x] = valid[0];
  return {status:cost?'move':'keep',box:[x,y,w,h],delta:[x-ox,y-oy],cost};
}

test('320 layouts against exhaustive placement and motion, up to four keep-outs', () => {
  const pick=generator();
  for(let i=0;i<320;i++) {
    const t=small(Array.from({length:i%5},()=>[pick(9),pick(9),1+pick(4),1+pick(4)]));
    t.gap=pick(3);
    t.print=[pick(2),pick(2)];
    t.insets=[pick(2),pick(2),pick(2),pick(2)];
    for (const m of t.marks) if (pick(2)) {
      m.mode='independent';
      m.drift=[pick(2),pick(2)];
    }
    const a=drawing(t,{box:[pick(17)-2,pick(17)-2,1+pick(5),1+pick(5)]});
    assert.deepEqual(nearest(t,a),brute(t,a),JSON.stringify({t,a}));
  }
});
