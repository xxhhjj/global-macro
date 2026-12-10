#!/usr/bin/env node
/** One-off: fetch all 33 indicator pages in zh+en and parse the editorial copy. */
import fs from 'node:fs';
import path from 'node:path';
import { pool, get } from '../scripts/lib/http.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const defs = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/indicators.json'), 'utf8'));

const HEAD = {
  zh: {
    def: '宏观经济定义与计算公式',
    formulaPrefix: '计算公式：',
    tableLabels: {
      name: '指标名称',
      code: '指标代码',
      reading: '当前实时读数',
      range: '正常基准区间',
      unit: '计量单位',
      source: '官方数据源',
      updated: '数据更新日期',
    },
    citation: '权威数据源引用',
    impact: '市场传导影响与历史极值案例',
    impactDesktop: 'Market Impact on US Equities & S&P 500',
    precedents: 'Historical Precedents & Bull/Bear Regimes',
    faq: 'Frequently Asked Questions (FAQs)',
    related: '关联宏观指标与交叉验证',
    cross: '宏观流动性映射核心标的与美股行业轮动',
  },
  en: {
    def: 'Macro Economic Definition & Formula',
    formulaPrefix: 'Formula:',
    tableLabels: {
      name: 'Indicator Name',
      code: 'Ticker Symbol',
      reading: 'Current Live Reading',
      range: 'Normal Baseline Range',
      unit: 'Unit of Measure',
      source: 'Authoritative Source',
      updated: 'Last Updated',
    },
    citation: 'Authoritative Data Source Citation',
    impact: 'Market Impact & Historical Context',
    impactDesktop: 'Market Impact on US Equities & S&P 500',
    precedents: 'Historical Precedents & Bull/Bear Regimes',
    faq: 'Frequently Asked Questions (FAQs)',
    related: 'Related Macro Indicators',
    cross: 'Macro-Sensitive US Stocks, ETFs & Sector Rotation',
  },
};

function textOf(html) {
  let body = html;
  const m = html.match(/<body[^>]*>([\s\S]*)<\/body>/i);
  if (m) body = m[1];
  return body
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
    .replace(/<\/(div|p|h[1-6]|li|tr|section|article|header|footer|nav|button|a|td|th)>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&mdash;/g, '—')
    .replace(/&middot;/g, '·')
    .replace(/[ \t]+/g, ' ')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
}

function after(lines, marker, offset = 1) {
  const i = lines.findIndex((l) => l === marker || l.includes(marker));
  return i === -1 ? null : lines[i + offset] ?? null;
}

function parse(html, lang) {
  const H = HEAD[lang];
  const lines = textOf(html);
  const findIdx = (marker) => lines.findIndex((l) => l === marker || l.includes(marker));

  const defIdx = findIdx(H.def);
  const title = lines[0] ?? '';
  const definition = defIdx >= 0 ? lines[defIdx + 1] ?? '' : '';
  const formulaLine =
    lines.find((l) => l.startsWith(H.formulaPrefix))?.slice(H.formulaPrefix.length).trim() ??
    formulaLineFromJsonLd(html);

  const readingIdx = findIdx(H.tableLabels.reading);
  const val = (label) => {
    const i = findIdx(label);
    return i >= 0 ? lines[i + 1] ?? null : null;
  };

  const citationIdx = findIdx(H.citation);
  const citation = citationIdx >= 0 ? lines[citationIdx + 1] ?? '' : '';

  const impactIdx = findIdx(H.impact);
  const impact = impactIdx >= 0 ? [lines[impactIdx + 1], lines[impactIdx + 2]].filter(Boolean) : [];

  const faqIdx = findIdx(H.faq);
  const faqs = [];
  if (faqIdx >= 0) {
    for (let i = faqIdx + 1; i < lines.length; i++) {
      const l = lines[i];
      if (l.startsWith('Q:') || l.startsWith('问：')) {
        const q = l.replace(/^(Q:|问：)\s*/, '');
        const a = lines[i + 1] && !/^(Q:|问：)/.test(lines[i + 1]) ? lines[i + 1] : '';
        faqs.push({ q, a });
      }
      if (i > faqIdx + 14) break;
    }
  }

  const relIdx = findIdx(H.related);
  const crossIdx = findIdx(H.cross);
  const related = [];
  if (relIdx >= 0) {
    const end = crossIdx > relIdx ? crossIdx : Math.min(relIdx + 20, lines.length);
    for (let i = relIdx + 1; i < end; i++) {
      if (lines[i].startsWith('Range:') || lines[i].startsWith('区间:')) {
        const prev = lines[i - 1];
        const mm = prev.match(/^(\^?[A-Z][A-Z0-9.\-=\/]*)\s+(.+)$/);
        related.push({
          symbol: mm?.[1] ?? null,
          label: mm?.[2] ?? prev,
          text: prev,
          range: lines[i].replace(/^(Range:|区间:)\s*/, ''),
        });
      }
    }
  }

  return {
    title,
    definition,
    formula: formulaLine,
    spec: {
      name: val(H.tableLabels.name),
      code: val(H.tableLabels.code),
      range: val(H.tableLabels.range),
      unit: val(H.tableLabels.unit),
      source: val(H.tableLabels.source),
      updated: val(H.tableLabels.updated),
    },
    citation,
    impact,
    faqs,
    related,
  };
}

function formulaLineFromJsonLd(html) {
  const m = html.match(/"formula"\s*:\s*"((?:[^"\\]|\\.)*)"/);
  return m ? JSON.parse(`"${m[1]}"`) : '';
}

const out = {};
const tasks = [];
for (const def of defs) {
  for (const lang of ['zh', 'en']) {
    tasks.push({ id: def.id, lang });
  }
}

const results = await pool(tasks, 6, async ({ id, lang }) => {
  const prefix = lang === 'zh' ? '/zh' : '';
  const html = await get(`https://www.thetradingrange.com${prefix}/indicator/${id}`, { timeout: 30000, retries: 3 });
  return parse(html, lang);
});

let ok = 0;
results.forEach((r, i) => {
  const { id, lang } = tasks[i];
  if (!r.ok) {
    console.log('FAIL', id, lang, r.error.message);
    return;
  }
  const p = r.value;
  out[id] ??= {};
  out[id][lang] = p;
  if (p.definition && p.formula && p.spec.range) ok++;
  else console.log('THIN', id, lang, JSON.stringify({ def: !!p.definition, formula: !!p.formula, range: p.spec.range, faqs: p.faqs.length, related: p.related.length }));
});

fs.writeFileSync(path.join(ROOT, 'src/data/indicator-content.json'), JSON.stringify(out, null, 2) + '\n');
console.log(`complete pages: ${ok}/${tasks.length}`);
console.log('sample us10y zh:', JSON.stringify(out.us10y?.zh, null, 1).slice(0, 1200));
