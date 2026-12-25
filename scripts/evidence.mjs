import assert from 'node:assert/strict';
import { read, sources } from './runtime.mjs';

export const tickets = new Map([['FL17P','ink'],['FL17S','seal']]);

export function readTicket(id, object) {
  const folder = tickets.get(id);
  assert.ok(folder, 'unknown ticket; ask for an exact job ID');
  const path = 'skills/' + folder + '/SKILL.md';
  const parts = object.content.split('\n\n');
  const header = parts.shift().split('\n');
  assert.equal(header[0], 'source: ' + path, 'job and source disagree');
  assert.match(header[1], /^locator: lines 1-\d+$/);
  const body = parts.join('\n\n');
  assert.equal(body, read(sources(folder)).replaceAll('\r\n','\n').trim());
  const blocks = [...body.matchAll(/^```json\n(.+)\n```$/gm)];
  assert.equal(blocks.length, 1);
  const spec = JSON.parse(blocks[0][1]);
  assert.equal(spec.id, id);
  return {spec, path, locator:header[1].slice(9)};
}

// Run only on a bundle verified by the CLI against this local image.
// Bind the plan and authorized hit to the requested docket and a live get.
export function bind(id, object, bundle, pin) {
  const {receipt} = bundle;
  const result = receipt.queryResult;
  assert.equal(bundle.type, 'openclaw-knolo-query-v1');
  assert.equal(receipt.query, id, 'receipt belongs to a different ticket');
  assert.deepEqual(result.plan.textQuery.terms, [{text:id.toLowerCase(),phrase:false}]);
  assert.equal(receipt.imageId, object.imageId);
  assert.equal(receipt.stateRoot, pin.stateRoot);
  assert.equal(object.stateRoot, pin.stateRoot);
  assert.equal(receipt.byteSha256, pin.sha256);
  assert.equal(receipt.authorization.decision, 'allow');
  const hit = {objectId:object.objectId,kind:'chunk'};
  assert.deepEqual(result.hits,[hit]);
  assert.deepEqual(receipt.authorization.allowedHits,[hit]);
  return readTicket(id,object);
}

export function checkBundle(ctx, file, image, pin) {
  const verify = ctx.cli('receipt','verify',file,'--pack',image);
  const cite = ctx.cli('receipt','cite',file,'--pack',image);
  const audit = JSON.parse(verify), proof = JSON.parse(cite);
  assert.equal(audit.ok,true);
  assert.equal(audit.decision,'allow');
  assert.equal(audit.integrity,'record-and-replay');
  assert.equal(audit.stateRoot,pin.stateRoot);
  assert.equal(audit.byteSha256,pin.sha256);
  assert.equal(audit.redactedCaller,true);
  assert.equal(proof.version,'knolo-verified-answer-v1');
  assert.equal(proof.pack.stateRoot,pin.stateRoot);
  assert.equal(proof.pack.byteSha256,pin.sha256);
  return {verify,cite};
}
