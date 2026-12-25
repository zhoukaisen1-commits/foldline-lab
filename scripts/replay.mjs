import assert from 'node:assert/strict';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { sandbox, root, release, read, json } from './runtime.mjs';
import { bind, checkBundle, tickets } from './evidence.mjs';
import '../geometry.js';
import '../artwork.js';

const publish = process.argv[2] === '--prepare';
const work = sandbox();
const packed = name => join(release,name);
const asJSON = obj => JSON.stringify(obj,null,2) + '\n';
const stage = new Map();
const saved = new Map();
const objects = new Map();

function compareOrStage(file, contents) {
  const text = contents.replaceAll('\r\n','\n');
  if (publish) stage.set(file,text);
  else assert.equal(read(file).replaceAll('\r\n','\n'), text, 'out of sync: ' + file);
}

try {
  const built = work.build();
  const { pin } = built;
  console.log('Image SHA-256', pin.sha256);
  console.log('State root   ', pin.stateRoot);
  if (publish) {
    assert(!existsSync(release), 'release already exists; prepare a new version in a fresh directory');
  } else {
    const cd = readFileSync(packed('skills.v5'));
    assert.ok(cd.equals(readFileSync(built.image)), 'rebuild differs from the published image');
  }
  compareOrStage(packed('pin.json'), asJSON(pin));
  compareOrStage(packed('policy.json'), read(built.policy));
  const mount = publish ? built : { image:packed('skills.v5'), policy:packed('policy.json'), pin };
  const config = work.mount(mount);
  const browserData = {};
  await work.session(config,async tool => {
    const {mounts} = await tool('knolo_status');
    assert.equal(mounts.length,1);
    assert.equal(mounts[0].status,'ready');
    const {results} = await tool('knolo_verify',{imageId:'sleeve'});
    assert.equal(results[0].valid,true);
    assert.equal(results[0].byteSha256,pin.sha256);
    assert.equal(results[0].stateRoot,pin.stateRoot);

    for (const [id,folder] of tickets) {
      const search = await tool('knolo_search',{query:id,imageIds:['sleeve'],limit:2});
      assert.equal(search.hits.length,1,'one exact ticket required');
      const hit = search.hits[0];
      assert.equal(hit.stateRoot,pin.stateRoot);
      const {objectId,imageId,stateRoot} = hit;
      const object = await tool('knolo_get',{objectId,imageId,stateRoot});
      assert.equal(object.objectId, objectId);
      objects.set(id,object);
      const fresh = work.here(folder+'.json');
      work.cli('receipt','export',hit.receiptId,'--config',config,'--redact','--out',fresh);
      const live = checkBundle(work, fresh, mount.image, pin);
      const liveBundle = json(fresh);
      assert.equal(JSON.parse(live.verify).receiptId,hit.receiptId);
      assert.equal(liveBundle.receipt.queryResult.resultRoot,hit.resultRoot);
      assert.equal(liveBundle.receipt.queryResult.planRoot,hit.planRoot);
      const trace = bind(id, object, liveBundle, pin);
      const bundleFile = packed(folder+'.receipt.json');
      if (publish) {
        const raw = read(fresh);
        assert(!raw.includes(work.work) && !/([A-Z]:[\\/]|\/home\/|\/Users\/)/i.test(raw));
        stage.set(bundleFile, raw);
      }
      const file = publish ? fresh : bundleFile;
      const log = publish ? live : checkBundle(work,file,mount.image,pin);
      const bundle = json(file);
      saved.set(id,bundle);
      assert.deepEqual(bind(id,object,bundle,pin),trace);
      assert.equal(bundle.receipt.queryResult.planRoot,hit.planRoot);
      assert.equal(bundle.receipt.queryResult.resultRoot,hit.resultRoot);
      compareOrStage(packed(folder+'.verify.json'),log.verify+'\n');
      compareOrStage(packed(folder+'.cite.json'),log.cite+'\n');

      const art = {job:id,...globalThis.KiteProof};
      const check = globalThis.Foldline.evaluate(trace.spec,art);
      const plan = globalThis.Foldline.nearest(trace.spec,art);
      assert.equal(check.ok, id === 'FL17P');
      assert.equal(plan.cost, id === 'FL17P' ? 0 : 10);
      assert(globalThis.Foldline.evaluate(trace.spec,{...art,box:plan.box}).ok);
      browserData[id] = {...trace, objectId, citation:JSON.parse(log.cite).bundleSha256};
      console.log(id, 'receipt verified', objectId.slice(0,15), 'gap',check.marks[0].separation/10,
        'mm,', plan.status, plan.delta.map(c=>c/10), 'mm');
    }
    const unknown = await tool('knolo_search',{query:'FL17X',imageIds:['sleeve'],limit:2});
    assert.equal(unknown.hits.length,0);
    // Both receipts passed official verification, but neither may stand in for the other.
    for (const id of tickets.keys()) {
      const other = id === 'FL17S' ? 'FL17P' : 'FL17S';
      assert.throws(()=>bind(id, objects.get(id),saved.get(other),pin),/different ticket/);
    }
    console.log('Held the unknown ticket and rejected both valid but swapped receipts.');
  });
  compareOrStage(join(root,'tickets.js'),
    '// Generated from two retrieved objects. Run npm run replay to check.\n' +
    'globalThis.FoldlineTickets = ' + asJSON({pin,tickets:browserData}).trimEnd() + ';\n');
  if (publish) {
    mkdirSync(release);
    copyFileSync(built.image,packed('skills.v5'));
    for (const [file,text] of stage) writeFileSync(file,text,{flag:'wx'});
  }
  console.log('Rebuilt six sources, mounted locally, verified and cited both jobs.');
} finally {
  work.close();
}
