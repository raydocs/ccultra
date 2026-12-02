export const formatLabels = {
  'anthropic-messages': 'Anthropic Messages',
  'openai-responses': 'OpenAI Responses',
  'openai-completions': 'OpenAI Chat Completions',
  'gemini-generatecontent': 'Gemini GenerateContent',
};

export const sdkLabels = {
  openai: 'OpenAI SDK',
  anthropic: 'Anthropic SDK',
  'google-genai': 'Google Gen AI SDK',
};

const sampleFormats = {
  anthropic: 'anthropic-messages',
  openai: 'openai-responses',
  google: 'gemini-generatecontent',
};

export function exampleFormats(model) {
  return model?.formats ?? [sampleFormats[model?.vendor]].filter(Boolean);
}

export function exampleLink(page, id, format, sample) {
  const params = new URLSearchParams({ model:id });
  if (format) params.set('format',format);
  if (sample === 'python') params.set('sample',sample);
  return `${page}?${params}#guide-title`;
}

export function exampleLanguage(search) {
  const values = new URLSearchParams(search).getAll('sample');
  return values.length === 1 && values[0] === 'python' ? 'python' : 'curl';
}

export function recoveryFormatIntent(params, knownModels) {
  const ids = params.getAll('model');
  const formats = params.getAll('format');
  return ids.length === 1 && formats.length === 1 && knownModels.some(({id})=>id === ids[0]) &&
    Object.hasOwn(formatLabels,formats[0]) ? formats[0] : null;
}

// A Key preview can preserve an explicit intent while the catalogue is unreadable.
// This does not say the model supports the format; the returning guide checks that.
export function pendingKeyPreviewSearch(params, knownModels) {
  const format = recoveryFormatIntent(params,knownModels);
  const samples = params.getAll('sample');
  if (!format || samples.length > 1 || (samples.length === 1 && samples[0] !== 'python')) return null;
  const selection = new URLSearchParams({model:params.get('model'),format});
  if (samples.length) selection.set('sample','python');
  return selection;
}

export function exampleSelection(search, listings) {
  const params = new URLSearchParams(search);
  const model = params.has('model') ? listings.find(({id})=>id === params.get('model')) : listings[0];
  if (!model) return {model,issue:params.has('model') ? 'model' : null};
  const formats = exampleFormats(model);
  const requested = params.get('format');
  const format = formats.includes(requested) ? requested : model.exampleFormat ?? formats[0];
  return {model,format,issue:requested && requested !== format ? 'format' : null};
}

export function requestParameters(model, endpoint, format) {
  const modelId = model?.id;
  if (typeof modelId !== 'string' || !modelId || typeof endpoint !== 'string' || !endpoint ||
    !exampleFormats(model).includes(format)) return null;
  let path;
  const modelInAddress = format === 'gemini-generatecontent';
  switch (format) {
    case 'anthropic-messages': path = '/v1/messages'; break;
    case 'openai-responses': path = '/v1/responses'; break;
    case 'openai-completions': path = '/v1/chat/completions'; break;
    case 'gemini-generatecontent': path = `/v1beta/models/${encodeURIComponent(modelId)}:generateContent`; break;
    default: return null;
  }
  return {address:`${endpoint}${path}`,modelId,modelInAddress};
}

export function sdkConfiguration(model, endpoint, format) {
  if (!requestParameters(model,endpoint,format)) return null;
  let url;
  try { url = new URL(endpoint); }
  catch { return null; }
  if (url.username || url.password || url.search || url.hash || url.pathname !== '/') return null;
  const loopback = url.protocol === 'http:' && ['127.0.0.1','[::1]','localhost'].includes(url.hostname);
  if (url.protocol !== 'https:' && !loopback) return null;

  // OpenAI appends the resource path. Anthropic and Gemini add the API version themselves.
  switch (format) {
    case 'openai-responses':
    case 'openai-completions': return {sdk:'openai',baseUrl:`${url.origin}/v1`};
    case 'anthropic-messages': return {sdk:'anthropic',baseUrl:url.origin};
    case 'gemini-generatecontent': return {sdk:'google-genai',baseUrl:url.origin,version:'v1beta'};
    default: return null;
  }
}

function requestSpec(model, endpoint, hans, format) {
  if (!model) return null;
  const choice = format ?? model.exampleFormat ?? exampleFormats(model)[0];
  const parameters = requestParameters(model,endpoint,choice);
  if (!parameters) return null;
  const {address,modelId} = parameters;
  const prompt = hans ? '用一句话解释什么是缓存。' : '用一句話解釋什麼是快取。';
  const messages = [{role:'user',content:prompt}];
  const styles = {
    'anthropic-messages': {auth:['x-api-key',''],headers:[['anthropic-version','2023-06-01']],body:{model:modelId,max_tokens:512,messages}},
    'openai-responses': {auth:['Authorization','Bearer '],body:{model:modelId,input:prompt}},
    'openai-completions': {auth:['Authorization','Bearer '],body:{model:modelId,messages}},
    'gemini-generatecontent': {auth:['x-goog-api-key',''],body:{contents:[{parts:[{text:prompt}]}]}},
  };
  const preset = styles[choice];
  return {address,auth:preset.auth,headers:[...(preset.headers ?? []),['Content-Type','application/json']],body:preset.body};
}

export function requestExample(model, endpoint, hans, format) {
  const spec = requestSpec(model,endpoint,hans,format);
  if (!spec) return '';
  const {address,auth:[authName,authPrefix],headers,body} = spec;
  const lines = [`curl "${address}"`, `  -H "${authName}: ${authPrefix}$CCSO_API_KEY"`,
    ...headers.map(([name,value])=>name === 'Content-Type' ? `  -H '${name}: ${value}'` : `  -H "${name}: ${value}"`),
    `  -d '${JSON.stringify(body,null,2)}'`];
  return lines.join(' \\' + '\n');
}

export function pythonExample(model, endpoint, hans, format) {
  const spec = requestSpec(model,endpoint,hans,format);
  if (!spec) return '';
  let url;
  try { url = new URL(spec.address); }
  catch { return ''; }
  if (url.username || url.password || url.hash) return '';
  const connection = url.protocol === 'https:' ? 'HTTPSConnection'
    : url.protocol === 'http:' && ['127.0.0.1','[::1]','localhost'].includes(url.hostname) ? 'HTTPConnection' : null;
  if (!connection) return '';

  const quote = JSON.stringify;
  const [authName,authPrefix] = spec.auth;
  const auth = authPrefix ? `${quote(authPrefix)} + key` : 'key';
  const headers = [`    ${quote(authName)}: ${auth},`, ...spec.headers.map(([name,value])=>`    ${quote(name)}: ${quote(value)},`)];
  // Preserve the UTF-8 JSON inside a readable Python literal.
  const json = JSON.stringify(spec.body,null,2).replaceAll('\\','\\\\').replaceAll("'''","\\'\\'\\'");
  const missingKey = hans ? '请先在终端设置 CCSO_API_KEY。密钥不能为空，也不能包含空格或控制字符。' : '請先在終端機設定 CCSO_API_KEY。金鑰不能為空，也不能含有空格或控制字元。';
  const requestFailed = hans ? '未收到完整响应。重试前，请先核对这次调用。' : '未收到完整回應。重試前，請先核對這次呼叫。';
  return `from http.client import ${connection}, HTTPException
import os
import sys

key = os.environ.get("CCSO_API_KEY", "")
if not key or any(not 33 <= ord(c) <= 126 for c in key):
    raise SystemExit(${quote(missingKey)})

body = '''${json}'''.encode("utf-8")
headers = {
${headers.join('\n')}
}

conn = ${connection}(${quote(url.host)}, timeout=60)
try:
    conn.request("POST", ${quote(url.pathname+url.search)}, body, headers)
    response = conn.getresponse()
    print("HTTP", response.status)
    request_id = response.getheader("X-Request-Id")
    if request_id:
        print("X-Request-Id:", request_id)
    if not 200 <= response.status < 300:
        for name in ("X-Fells-Deny", "Retry-After", "X-Should-Retry"):
            value = response.getheader(name)
            if value and len(value) <= 120 and key not in value:
                if all(32 <= ord(c) <= 126 for c in value):
                    print(name + ":", value)
    sys.stdout.flush()
    sys.stdout.buffer.write(response.read() + b"\\n")
except (HTTPException, OSError, ValueError):
    raise SystemExit(${quote(requestFailed)}) from None
finally:
    conn.close()

raise SystemExit(0 if 200 <= response.status < 300 else 1)`;
}

export function responseExample(format, hans) {
  const text = hans ? '缓存会暂存常用数据，下次读取时就不用重新获取。' : '快取會暫存常用資料，下次讀取時就不用重新取得。';
  // These are excerpts of single-text replies, not fixed paths for all replies.
  switch (format) {
    case 'anthropic-messages':
      return {textPath:'content[0].text',text,body:{content:[{type:'text',text}]}};
    case 'openai-responses':
      return {textPath:'output[0].content[0].text',text,body:{output:[{type:'message',role:'assistant',content:[{type:'output_text',text}]}]}};
    case 'openai-completions':
      return {textPath:'choices[0].message.content',text,body:{choices:[{message:{role:'assistant',content:text}}]}};
    case 'gemini-generatecontent':
      return {textPath:'candidates[0].content.parts[0].text',text,body:{candidates:[{content:{role:'model',parts:[{text}]}}]}};
    default:
      return null;
  }
}

export function requestLines(example) {
  return example.split('\n').map((line)=>{
    const parts = /^(\s*)(curl|-[Hd])(\s.*)$/.exec(line);
    return parts ? {indent:parts[1],keyword:parts[2],value:parts[3]} : {indent:'',keyword:'',value:line};
  });
}

// Keep highlighting and copyable shell text in lockstep in both renderers.
export function requestTokens(example) {
  const tokens = [];
  const emit = (text,kind = '')=>{ if (text) tokens.push({text,kind}); };
  const scan = (line,pattern,kind)=>{
    let offset = 0;
    for (const match of line.matchAll(pattern)) {
      const end = match.index + match[0].length;
      emit(line.slice(offset,match.index));
      emit(match[0],kind(match[0],line.slice(end)));
      offset = end;
    }
    emit(line.slice(offset));
  };
  let payload = false;
  for (const [i,{indent,keyword,value}] of requestLines(example).entries()) {
    if (i) emit('\n');
    emit(indent);
    emit(keyword,'command');
    if (keyword === 'curl') {
      const endpoint = /^(\s*")(https?:\/\/[^/"]+)(\/[^"]*)(".*)$/.exec(value);
      if (!endpoint) emit(value);
      else {
        emit(endpoint[1]); emit(endpoint[2],'host'); emit(endpoint[3],'route'); emit(endpoint[4]);
      }
    } else if (keyword === '-H') {
      const header = /^(\s*["'])([^:"']+)(: )/.exec(value);
      if (header) {
        emit(header[1]); emit(header[2],'field'); emit(header[3]);
        scan(value.slice(header[0].length),/\$[A-Z_][A-Z_0-9]*/g,()=>'variable');
      } else emit(value);
    } else {
      if (keyword === '-d') payload = true;
      if (payload) {
        scan(value,/"(?:[^"\\]|\\.)*"|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|true|false|null/g,(match,rest)=>
          match.startsWith('"') ? /^\s*:/.test(rest) ? 'field' : 'string' : 'literal');
      } else emit(value);
    }
  }
  return tokens;
}

// Only decorate the constructs used in the generated snippet. Joining the
// token text always gives back the original runnable Python source.
export function pythonTokens(example) {
  const tokens = [];
  const emit = (text,kind = '')=>{ if (text) tokens.push({text,kind}); };
  const syntax = /"(?:[^"\\]|\\.)*"|\b(?:from|import|if|not|or|for|in|try|except|finally|raise|else|None|key|true|false|null)\b|\b\d+\b/g;
  for (const [index,line] of example.split('\n').entries()) {
    if (index) emit('\n');
    let offset = 0;
    for (const match of line.matchAll(syntax)) {
      const text = match[0];
      emit(line.slice(offset,match.index));
      offset = match.index + text.length;
      let kind;
      if (text === 'key' || text === '"CCSO_API_KEY"') kind = 'variable';
      else if (text.startsWith('"')) {
        if (line.startsWith('conn = ')) kind = 'host';
        else if (line.trimStart().startsWith('conn.request(')) kind = text === '"POST"' ? 'command' : 'route';
        else kind = /^\s*:/.test(line.slice(offset)) ? 'field' : 'string';
      } else kind = /^(?:\d|None|true|false|null)/.test(text) ? 'literal' : 'command';
      emit(text,kind);
    }
    emit(line.slice(offset));
  }
  return tokens;
}
