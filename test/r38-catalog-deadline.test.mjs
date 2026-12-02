import assert from 'node:assert/strict';
import test from 'node:test';
import { fetchPublicCatalog, publicCatalogPath } from '../src/assets/catalog.mjs';

const catalog = {
  schema_version:1,
  models:[{
    model:'gpt-6.2-astra',offered:true,routable:true,availability:'available',
    client_formats:{api:['openai-responses']},priced:true,list_priced:true,
    selling_prices:{usd_in:2_000_000,usd_out:8_000_000,long_threshold:0},
  }],
  subscriptions:[{
    code:'a'.repeat(64),family:'max',currency:'CNY',price_micro:260_000_000,period_days:30,
    share_denominator:1,open:true,status:'available',free_seats:2,
  }],
};

function withoutStatic(t, method) {
  const descriptor = Object.getOwnPropertyDescriptor(AbortSignal,method);
  Reflect.deleteProperty(AbortSignal,method);
  if (descriptor) t.after(()=>Object.defineProperty(AbortSignal,method,descriptor));
}

test('without the newer timeout API a single public read normalizes both catalogs and releases its timer', async (t) => {
  withoutStatic(t,'timeout');
  t.mock.timers.enable({apis:['setTimeout']});
  const fetch = t.mock.method(globalThis,'fetch',async()=>Response.json(catalog));
  const {models,subscriptions} = await fetchPublicCatalog();
  assert.equal(fetch.mock.callCount(),1);
  const [path,options] = fetch.mock.calls[0].arguments;
  assert.equal(path,publicCatalogPath);
  assert.equal(options.mode,'same-origin');
  assert.equal(options.credentials,'omit');
  assert.equal(options.redirect,'error');
  assert.ok(options.signal instanceof AbortSignal);
  assert.deepEqual(models.map(({id,price,formats})=>[id,price.input,price.output,formats]),[['gpt-6.2-astra',2,8,['openai-responses']]]);
  assert.deepEqual(subscriptions.map(({family,price,periodDays})=>[family,price,periodDays]),[['max',260,30]]);
  t.mock.timers.tick(5_000);
  assert.equal(options.signal.aborted,false);
});

test('the fallback deadline covers the JSON body, not only response headers', async (t) => {
  withoutStatic(t,'timeout');
  t.mock.timers.enable({apis:['setTimeout']});
  let bodyReading = false;
  t.mock.method(globalThis,'fetch',async(_,{signal})=>new Response(new ReadableStream({
    start(stream) {
      stream.enqueue(new TextEncoder().encode('{"schema_version":1,'));
      signal.addEventListener('abort',()=>stream.error(signal.reason),{once:true});
    },
    pull() { bodyReading = true; },
  }),{headers:{'Content-Type':'application/json'}}));
  const rejection = assert.rejects(fetchPublicCatalog(),{name:'TimeoutError'});
  await Promise.resolve();
  await Promise.resolve();
  assert.equal(bodyReading,true);
  t.mock.timers.tick(5_000);
  await rejection;
});

test('without the composite API, the caller can cancel and completion detaches its listener', async (t) => {
  withoutStatic(t,'any');
  t.mock.timers.enable({apis:['setTimeout']});
  const fetch = t.mock.method(globalThis,'fetch',async()=>Response.json(catalog));
  const completed = new AbortController();
  await fetchPublicCatalog({signal:completed.signal});
  completed.abort();
  t.mock.timers.tick(5_000);
  assert.equal(fetch.mock.calls[0].arguments[1].signal.aborted,false);

  const pending = new AbortController();
  const reason = new DOMException('Canceled by caller','AbortError');
  fetch.mock.mockImplementation(async(_,{signal})=>new Promise((_,reject)=>{
    if (signal.aborted) reject(signal.reason);
    else signal.addEventListener('abort',()=>reject(signal.reason),{once:true});
  }));
  const rejection = assert.rejects(fetchPublicCatalog({signal:pending.signal}),(error)=>error===reason);
  pending.abort(reason);
  await rejection;
  await assert.rejects(fetchPublicCatalog({signal:pending.signal}),(error)=>error===reason);
});
