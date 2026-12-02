import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { brands, ccsoCatalogHref, context, page } from '../src/layout.mjs';
import { home as ccso } from '../src/ccso.mjs';
import { home as ccultr } from '../src/ccultr.mjs';
import { home as claudcc } from '../src/claudcc.mjs';
import { consolePage } from '../src/console.mjs';
import { models, publicCatalogPath } from '../src/assets/catalog.mjs';
import { previewReady } from './preview-ready.mjs';

const views = { ccso, ccultr, claudcc };
const host = '127.0.0.1';
const scenario = process.argv[2] ?? 'ready';
const firstPort = Number(process.env.PORT ?? 8756);
if (!['ready','slow','empty','recover','dedicated-only','shared-only','varied'].includes(scenario) ||
    process.argv.length > 3 || !Number.isInteger(firstPort) || firstPort < 1024 || firstPort > 65533) {
  console.error('npm run preview:catalog [-- ready|slow|empty|recover|dedicated-only|shared-only|varied]');
  process.exit(2);
}

const assetRoot = fileURLToPath(new URL('../src/assets/',import.meta.url));
const types = {'.css':'text/css; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8',
  '.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2'};
const formats = {
  anthropic:['anthropic-messages'], openai:['openai-responses','openai-completions'], google:['gemini-generatecontent'],
};
const rates = { anthropic:[5,25], openai:[2,8], google:[1,4] };

function offer(brand, family, share, days, yuan, seats, open = true) {
  const code = createHash('sha256').update(JSON.stringify([brand,family,share,days,yuan])).digest('hex');
  return {code,family,share_denominator:share,period_days:days,price_micro:yuan*1_000_000,currency:'CNY',
    open,free_seats:seats,status:seats > 0 ? 'available' : 'sold_out'};
}

function catalog(site) {
  const payload = {schema_version:1,models:[],subscriptions:[]};
  if (scenario === 'empty') return payload;
  if (site === 'ccso') {
    payload.models = models.map(({id,vendor,retained})=>{
      const [input,output] = rates[vendor];
      const selling = {usd_in:input*1_000_000,usd_out:output*1_000_000,usd_cache_r:input*100_000,usd_req:0,long_threshold:0};
      if (scenario === 'varied') {
        if (id === 'gemini-4-neon') Object.assign(selling,{long_threshold:128_000,usd_in_long:2_000_000,usd_out_long:7_000_000,usd_req:500});
        if (id === 'claude-fable-5-2') Object.assign(selling,{long_threshold:64_000,usd_in_long:0,usd_out_long:0});
      }
      return {model:id,offered:true,routable:!retained,availability:retained ? 'temporarily_unavailable' : 'available',
        priced:true,list_priced:true,example_format:formats[vendor][0],client_formats:{api:formats[vendor]},
        selling_prices:selling};
    });
  } else {
    const rows = site === 'ccultr' ? [offer(site,'max',1,30,260,2),offer(site,'ultra',2,45,186,2),offer(site,'max',4,30,96,0)] :
      [offer(site,'ultra',1,45,350,2),offer(site,'max',2,30,145,2),offer(site,'ultra',4,30,88,0)];
    if (scenario === 'varied') rows.push(offer(site,'ultra',1,90,680,0,false),offer(site,'max',2,365,1_360,1));
    payload.subscriptions = rows.filter(({share_denominator:share})=>
      scenario === 'dedicated-only' ? share === 1 : scenario === 'shared-only' ? share > 1 : true);
  }
  return payload;
}

function send(req,res,status,type,data='') {
  res.writeHead(status,{'Content-Type':type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
  res.end(req.method === 'HEAD' ? undefined : data);
}

for (const [index,brand] of Object.values(brands).entries()) {
  const port = firstPort + index;
  const payload = JSON.stringify(catalog(brand.key));
  let attempts = 0;
  createServer(async (req,res)=>{
    const text = (status,body)=>send(req,res,status,'text/plain; charset=utf-8',body);
    if (!['GET','HEAD'].includes(req.method)) return text(405,'目录演示不接收写请求。');
    let url;
    try { url = new URL(req.url,'http://localhost'); }
    catch { return text(400,'网址不完整。'); }
    if (url.pathname === publicCatalogPath) {
      const attempt = req.method === 'GET' ? ++attempts : attempts;
      const failed = scenario === 'recover' && attempt <= 1;
      if (req.method === 'GET' && (scenario === 'slow' || (scenario === 'recover' && !failed))) {
        await new Promise(done=>setTimeout(done,1800));
      }
      return send(req,res,failed ? 503 : 200,'application/json; charset=utf-8',failed ? '{"fixture":"directory temporarily unavailable"}' : payload);
    }
    if (url.pathname.startsWith('/assets/')) {
      try {
        const path = resolve(assetRoot,decodeURIComponent(url.pathname.slice('/assets/'.length)));
        const type = types[extname(path)];
        if (type && path.startsWith(resolve(assetRoot)+sep)) return send(req,res,200,type,await readFile(path));
      } catch { /* Unrecognized asset; no listing is exposed. */ }
      return text(404,'找不到资源。');
    }
    const matched = /^\/(zh-hant\/)?(console\/)?$/.exec(url.pathname);
    if (!matched) return text(404,'找不到页面。');
    const [,han,subroute] = matched;
    const route = subroute ? 'console' : 'home';
    const ctx = context({brand,base:'/',assets:'/assets/',locale:han ? 'zh-Hant' : 'zh-Hans',route,live:false});
    ctx.homeCatalog = 'sluice';
    ctx.catalog = route === 'home' ? ctx.homeCatalog : 'preview';
    ctx.catalogFixture = true;
    if (route === 'home' && brand.kind === 'account') {
      ctx.apiCatalogHref = ccsoCatalogHref(`http://${host}:${firstPort}/`, ctx.locale);
    }
    const label = brand.kind === 'api'
      ? ctx.t('价格和状态是测试数据，不能调用模型。','價格和狀態是測試資料，無法呼叫模型。')
      : ctx.t('价格和名额是测试数据，不能下单。','價格和名額是測試資料，無法下單。');
    const notice = `<div class="fixture-strip"><p class="wrap"><strong>${ctx.t('本地演示','本機示範')}</strong> <span>${label}</span></p></div>`;
    const content = route === 'home' ? views[brand.key](ctx) : consolePage(ctx);
    return send(req,res,200,'text/html; charset=utf-8',page(ctx,notice+content));
  }).listen(port,host,()=>{
    console.log(`${brand.name} · ${scenario} · http://${host}:${port}/`);
    previewReady(port);
  });
}
