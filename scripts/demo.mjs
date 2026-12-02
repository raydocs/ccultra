import { fork, spawnSync } from 'node:child_process';
import { createServer } from 'node:net';
import { fileURLToPath } from 'node:url';
import { demoPreviewPort, demoSites } from '../src/demo-start.mjs';

const directory = new URL('./',import.meta.url);
const cwd = fileURLToPath(new URL('../',directory));
const host = '127.0.0.1';
// These match the first-visit links in the review and observation sheets.
const services = [
  {file:'preview.mjs',ports:[demoPreviewPort],args:['--demo-start']},
  {file:'preview-catalog.mjs',ports:demoSites.map(({port})=>port)},
];

function canListen(port) {
  return new Promise((resolve)=>{
    const check = createServer();
    check.once('error',()=>resolve(false));
    check.listen(port,host,()=>check.close(()=>resolve(true)));
  });
}

function startPreviews() {
  const children = [];
  const ready = new Set();
  const expected = services.flatMap(({ports})=>ports);
  let stopping = false;
  const timer = setTimeout(()=>stop(1,'预览未能及时启动。已停止本次启动的服务。'),10_000);

  function stop(code,message) {
    if (stopping) return;
    stopping = true;
    clearTimeout(timer);
    if (message) console.error(message);
    process.exitCode = code;
    for (const child of children) {
      if (child.exitCode === null && child.signalCode === null) child.kill();
    }
  }

  process.on('SIGINT',()=>stop(0));
  process.on('SIGTERM',()=>stop(0));
  for (const {file,ports,args = []} of services) {
    const child = fork(fileURLToPath(new URL(file,directory)),args,{
      cwd,env:{...process.env,PORT:String(ports[0])},execArgv:[],
    });
    children.push(child);
    child.on('message',(message)=>{
      if (stopping || message?.kind !== 'preview-ready' || !ports.includes(message.port) || ready.has(message.port)) return;
      ready.add(message.port);
      if (ready.size !== expected.length) return;
      clearTimeout(timer);
      console.log(`\n三站本地预览已启动。\n体验三站：http://${host}:${demoPreviewPort}/\n同题对照：http://${host}:${demoPreviewPort}/review/study/\n对照只查公开页面，不运行示例命令、不登录、不下单。按 Ctrl+C 可停止。`);
    });
    child.on('error',()=>stop(1,'无法启动本地预览。'));
    child.on('exit',(_code,signal)=>{
      if (!stopping) stop(signal==='SIGINT'||signal==='SIGTERM' ? 0 : 1,signal ? '' : '一个预览服务退出，已停止本次启动的其他服务。');
    });
  }
}

if (process.argv.length !== 2) {
  console.error('用法：npm run demo');
  process.exitCode = 2;
} else {
  const checks = await Promise.all(services.flatMap(({ports})=>ports).map(async port=>[port,await canListen(port)]));
  const unavailable = checks.filter(([,free])=>!free).map(([port])=>port);
  if (unavailable.length) {
    console.error(`无法使用本机端口 ${unavailable.join('、')}。若已有预览，可直接打开；本命令不会停止现有服务。`);
    process.exitCode = 1;
  } else {
    const build = spawnSync(process.execPath,[fileURLToPath(new URL('build.mjs',directory))],{cwd,stdio:'inherit'});
    if (build.status !== 0) {
      console.error('构建失败，未启动本地预览。');
      process.exitCode = 1;
    } else startPreviews();
  }
}
