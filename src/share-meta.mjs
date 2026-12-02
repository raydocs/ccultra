export const shareWidth = 1200;
export const shareHeight = 630;

export const shareCardPath = (brand, locale) => `share-cards/${brand.key}-${locale.toLowerCase()}.png`;

const copy = {
  ccso: [
    ['多模型 API', '多模型 API'],
    ['Claude、GPT 和 Gemini 模型 API。输入和输出分别按 Token 计费。','Claude、GPT 和 Gemini 模型 API。輸入和輸出分別按 Token 計費。'],
    ['深绿色卡片，左侧是多模型 API 按量计费，右侧是请求终端。','深綠色卡片，左側是多模型 API 按用量計費，右側是請求終端機。'],
  ],
  ccultr: [
    ['Claude Code 使用权','Claude Code 使用權'],
    ['比较共享和独享。购买的是约定期限内的使用权，不转让账号。','比較共享與獨享。購買的是約定期間內的使用權，不轉讓帳號。'],
    ['暖色纸面上写着共享与独享，旁边是双圆和菱形的铜版图。','暖色紙面上寫著共享與獨享，旁邊是雙圓和菱形的銅版圖。'],
  ],
  claudcc: [
    ['Claude Code 开通流程','Claude Code 開通流程'],
    ['套餐提供使用权，不转让账号，也不含 API 额度。查看独享和共享的开通步骤。','方案提供使用權，不轉讓帳號，也不含 API 額度。查看獨享與共享的開通步驟。'],
    ['蓝色流程图依次列出选套餐、等开通和开始使用。','藍色流程圖依序列出選方案、等候開通和開始使用。'],
  ],
};

export function shareCardMeta({brand,locale,t,assets,href}) {
  const origin = `https://${brand.domain}`;
  const [title,description,alt] = copy[brand.key].map((pair)=>t(...pair));
  return {
    title:`${brand.name} · ${title}`,
    description,
    alt,
    locale:t('zh_CN','zh_TW'),
    alternate:t('zh_TW','zh_CN'),
    url:new URL(href('home'),origin).href,
    image:new URL(assets + shareCardPath(brand,locale),origin).href,
  };
}
