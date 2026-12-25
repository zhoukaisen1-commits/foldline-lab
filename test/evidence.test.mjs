import test from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { json, release, read, sources } from '../scripts/runtime.mjs';
import { bind, tickets } from '../scripts/evidence.mjs';
import { parseDrawing } from '../scripts/job.mjs';
import '../tickets.js';

const data = globalThis.FoldlineTickets;
function fixture(id) {
  const folder=tickets.get(id), card=data.tickets[id];
  const bundle=json(join(release,folder+'.receipt.json'));
  const object={imageId:'sleeve',objectId:card.objectId,stateRoot:data.pin.stateRoot,
    content:'source: '+card.path+'\nlocator: '+card.locator+'\n\n'+
      read(sources(folder)).replaceAll('\r\n','\n').trim()};
  return {id,object,bundle};
}

test('a matching saved ticket resolves exact source and browser values', () => {
  for(const id of tickets.keys()) {
    const f=fixture(id);
    const t=bind(id,f.object,f.bundle,data.pin);
    assert.deepEqual(t.spec,data.tickets[id].spec);
    assert.equal(t.path,data.tickets[id].path);
    assert.equal(t.locator,data.tickets[id].locator);
    assert.equal(f.bundle.redacted.caller,true);
    assert(!Object.hasOwn(f.bundle.receipt,'caller'));
  }
});

test('two individually valid receipts cannot be interchanged between jobs', () => {
  const a=fixture('FL17P'), b=fixture('FL17S');
  for (const [job,wrong] of [[a,b],[b,a]]) {
    assert.throws(()=>bind(job.id,job.object,wrong.bundle,data.pin),/different ticket/);
    assert.throws(()=>bind(job.id,wrong.object,job.bundle,data.pin));
  }
});

test('reject ambiguous hits, stale source, missing authorization and a conflicting query plan', () => {
  for(const change of [
    f=>f.bundle.receipt.queryResult.hits.push({objectId:'other',kind:'chunk'}),
    f=>f.object.content+=' extra',
    f=>f.bundle.receipt.authorization.allowedHits=[],
    f=>f.bundle.receipt.queryResult.plan.textQuery.terms[0].text='unrelated',
    f=>f.object.stateRoot='other',
  ]) {
    const f=fixture('FL17P');
    change(f);
    assert.throws(()=>bind(f.id,f.object,f.bundle,data.pin));
  }
});

test('agent handoff accepts exactly six optional integers and a known job', () => {
  assert.deepEqual(parseDrawing(['FL17P','110','770','460','100','28','28']).box,[110,770,460,100]);
  for (const args of [[],['FL17X'],['FL17S','1'],['FL17P','1.2','1','5','5','6','6']]) {
    assert.throws(()=>parseDrawing(args));
  }
});
