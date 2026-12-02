import assert from 'node:assert/strict';
import test from 'node:test';

const documentBefore = globalThis.document;
globalThis.document = {querySelector:()=>null};
const {trackClaudccPreflightReturn} = await import('../src/assets/subscriptions.mjs');
if (documentBefore === undefined) delete globalThis.document;
else globalThis.document = documentBefore;

const state = {purchaseTermsType:'#offers-shared-title'};
const windows = 'https://code.claude.com/docs/zh-CN/setup#set-up-on-windows';
const preflight = 'claudcc-local-check-title';

function fire(target,type,attrs) {
  const event = Object.assign(new Event(type,{cancelable:true}),attrs);
  target.dispatchEvent(event);
  return event;
}

function fixture({navigation='navigate',historyState=state,top=240} = {}) {
  const browser = new EventTarget();
  const link = new EventTarget();
  const frames = [];
  const scrolls = [];
  Object.assign(link,{href:windows,target:'',getBoundingClientRect:()=>({top,height:44})});
  Object.assign(browser,{
    location:{hash:`#${preflight}`},
    history:{state:historyState,replaceState(next){ this.state = next; }},
    innerHeight:844,
    performance:{getEntriesByType:()=>[{type:navigation}]},
    requestAnimationFrame:(callback)=>frames.push(callback),
    scrollBy:(options)=>scrolls.push(options),
  });
  trackClaudccPreflightReturn({id:preflight,parentElement:{querySelectorAll:()=>[link]}},browser);
  return {browser,link,frames,scrolls};
}

test('a normal activation keeps native docs navigation and records only this preflight entry',()=>{
  const {browser,link} = fixture();
  fire(link,'click',{button:0,metaKey:true});
  assert.deepEqual(browser.history.state,state);
  browser.location.hash = '#guide';
  fire(link,'click',{button:0});
  assert.deepEqual(browser.history.state,state);
  browser.location.hash = `#${preflight}`;
  assert.equal(fire(link,'click',{button:0}).defaultPrevented,false);
  assert.deepEqual(browser.history.state,{...state,claudccSetupDocs:{href:windows,top:240}});
});

test('cold Back consumes its saved offset, keeps group context, and corrects only the displacement',()=>{
  const historyState = {...state,claudccSetupDocs:{href:windows,top:240}};
  const {browser,frames,scrolls} = fixture({navigation:'back_forward',historyState,top:-300});
  fire(browser,'pageshow',{persisted:false});
  assert.deepEqual(browser.history.state,state);
  assert.equal(frames.length,1);
  frames[0]();
  assert.deepEqual(scrolls,[{top:-540,behavior:'instant'}]);
});

test('a restored document leaves its scroll to BFCache',()=>{
  const {browser,link,frames,scrolls} = fixture();
  fire(link,'click',{button:0});
  fire(browser,'pageshow',{persisted:true});
  assert.deepEqual(browser.history.state,state);
  assert.equal(frames.length,0);
  assert.deepEqual(scrolls,[]);
});

test('Back never overrides user input or a new destination',()=>{
  const historyState = {...state,claudccSetupDocs:{href:windows,top:240}};
  for (const interrupt of [
    (browser)=>fire(browser,'wheel'),
    (browser)=>{ browser.location.hash = '#guide'; },
  ]) {
    const {browser,frames,scrolls} = fixture({navigation:'back_forward',historyState,top:-300});
    fire(browser,'pageshow',{persisted:false});
    interrupt(browser);
    frames[0]();
    assert.deepEqual(scrolls,[]);
  }
});
