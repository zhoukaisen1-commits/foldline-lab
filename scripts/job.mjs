// Local, machine-readable handoff for an agent. No file paths or arbitrary
// expressions in the drawing arguments. A scope mismatch produces no verdict.
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { json, release, sandbox } from './runtime.mjs';
import { bind, checkBundle, tickets } from './evidence.mjs';
import '../geometry.js';
import '../artwork.js';

export function parseDrawing([job,...args]) {
  if (!tickets.has(job)) throw new Error('Expected an exact ticket ID: FL17P or FL17S');
  if (!args.length) return {job, ...globalThis.KiteProof};
  if (args.length !== 6 || !args.every(v=>/^-?(0|[1-9][0-9]{0,5})$/.test(v))) {
    throw new Error('Use ID [x y width height topBleed bottomBleed] in tenths of a millimetre');
  }
  return {job,box:args.slice(0,4).map(Number),bleed:args.slice(4).map(Number)};
}

export async function inspect(art) {
  const {job} = art;
  if (!tickets.has(job)) throw new Error('Unknown job');
  const ctx=sandbox();
  try {
    const image=join(release,'skills.v5');
    const policy=join(release,'policy.json');
    const pin=json(join(release,'pin.json'));
    const file=join(release,tickets.get(job)+'.receipt.json');
    const checked=checkBundle(ctx,file,image,pin);
    const bundle=json(file);
    const config=ctx.mount({image,policy,pin});
    return await ctx.session(config,async call=>{
      const {hits}=await call('knolo_search',{query:job,imageIds:['sleeve'],limit:2});
      assert.equal(hits.length,1,'ambiguous or missing ticket');
      const {objectId,imageId,stateRoot,planRoot,resultRoot}=hits[0];
      assert.equal(bundle.receipt.queryResult.planRoot,planRoot);
      assert.equal(bundle.receipt.queryResult.resultRoot,resultRoot);
      const item=await call('knolo_get',{imageId,objectId,stateRoot});
      const {spec,path,locator}=bind(job,item,bundle,pin);
      const check=globalThis.Foldline.evaluate(spec,art);
      const placement=globalThis.Foldline.nearest(spec,art);
      if (placement.box) assert(globalThis.Foldline.evaluate(spec,{...art,box:placement.box}).ok);
      return { job, unit:spec.unit, art, check, placement,
        evidence:{ path,locator,objectId,receiptId:bundle.receipt.receiptId,
          cite:JSON.parse(checked.cite) },
        scope:'Receipt covers retrieval. The geometry is a separate calculation under the named synthetic ticket.' };
    });
  } finally { ctx.close(); }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const answer=await inspect(parseDrawing(process.argv.slice(2)));
    console.log(JSON.stringify(answer,null,2));
  } catch(error) {
    console.error('Hold for review:',error.message);
    process.exitCode=1;
  }
}
