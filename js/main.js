// 站点脚本：
//   1. 从 data/news.json 渲染 News & Updates
//   2. 从 data/publications.json 渲染 Publications（按 year 分组，年份降序，组内保持 JSON 中的顺序）
//   3. 加载 courses.html 片段
//   4. 导航平滑滚动
//
// news.json 条目:         { "date": "YYYY/MM/DD", "text": "..." }   —— text 按 HTML 插入，可写 <a> 链接
// publications.json 条目:  {
//   "year": 2026,                 必填，分组用
//   "tag": "FSE'26",              可选，显示为 [FSE'26]
//   "authors": ["A", "B*"],       必填，结尾的 * 显示为上标（同等贡献）；本人名字自动加粗
//   "title": "...",               必填，不要带结尾句号和引号
//   "url": "...",                 可选，标题链接
//   "venue": "...",               必填
//   "color": "blue",              可选，venue 颜色：blue | red | green | purple，默认 blue
//   "pdf": "papers/x.pdf",        可选，显示 PDF 链接
//   "bibtex": "@article{...}"     可选，显示可折叠 BibTeX
// }

const SELF_NAME = 'Weixing Zhang';

const VENUE_COLORS = {
    blue: 'text-blue-600',
    red: 'text-red-600',
    green: 'text-green-600',
    purple: 'text-purple-600',
};

function escapeHtml(s) {
    return String(s)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function renderAuthor(name) {
    let star = '';
    if (name.endsWith('*')) {
        name = name.slice(0, -1);
        star = '<sup>*</sup>';
    }
    const html = escapeHtml(name) + star;
    return name === SELF_NAME ? `<span class="font-medium">${html}</span>` : html;
}

function renderPublication(p) {
    const parts = [];
    if (p.tag) parts.push(`[${escapeHtml(p.tag)}]`);
    parts.push(p.authors.map(renderAuthor).join(', ') + ',');

    const title = `"${escapeHtml(p.title)}."`;
    parts.push(p.url
        ? `<a href="${escapeHtml(p.url)}" class="text-blue-700 hover:underline font-semibold">${title}</a>`
        : `<span class="font-semibold">${title}</span>`);

    const color = VENUE_COLORS[p.color] || VENUE_COLORS.blue;
    parts.push(`<span class="text-sm italic ${color} ml-2">${escapeHtml(p.venue)}</span>`);

    if (p.pdf) {
        parts.push(`<a href="${escapeHtml(p.pdf)}" class="text-sm italic text-blue-600 ml-2 hover:underline">PDF</a>`);
    }
    if (p.bibtex) {
        parts.push(`<details class="inline ml-2">
            <summary class="text-sm italic text-blue-600 hover:underline cursor-pointer inline">BibTeX</summary>
            <pre class="mt-2 p-3 bg-gray-100 rounded text-xs text-gray-800 overflow-x-auto whitespace-pre-wrap">${escapeHtml(p.bibtex)}</pre>
        </details>`);
    }
    return `<li>${parts.join('\n')}</li>`;
}

function renderPublications(pubs) {
    const byYear = new Map();
    for (const p of pubs) {
        if (!byYear.has(p.year)) byYear.set(p.year, []);
        byYear.get(p.year).push(p);
    }
    const years = [...byYear.keys()].sort((a, b) => b - a);
    return years.map(year => `
        <div class="mb-6">
            <h4 class="text-xl font-bold text-gray-800 mb-3 border-b pb-1">${year}</h4>
            <ul class="space-y-3 text-gray-700">
                ${byYear.get(year).map(renderPublication).join('\n')}
            </ul>
        </div>`).join('\n');
}

function renderNews(items) {
    return items.map(n => `
        <li class="text-gray-700">
            <span class="font-semibold text-blue-600 w-24 inline-block flex-shrink-0">${escapeHtml(n.date)}:</span>
            ${n.text}
        </li>`).join('\n');
}

function load(url, targetId, render, type = 'json') {
    const target = document.getElementById(targetId);
    return fetch(url)
        .then(r => {
            if (!r.ok) throw new Error(`${r.status} ${r.statusText}`);
            return type === 'json' ? r.json() : r.text();
        })
        .then(data => { target.innerHTML = render(data); })
        .catch(err => {
            console.error(`Failed to load ${url}:`, err);
            target.innerHTML = `<p class="text-sm text-gray-400">Failed to load content.</p>`;
        });
}

load('data/news.json', 'news-list', renderNews);
load('data/publications.json', 'publications-list', renderPublications);
load('courses.html', 'courses-placeholder', html => html, 'text');

// 平滑滚动（事件委托，动态插入的锚点也有效）
document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const target = document.querySelector(a.getAttribute('href'));
    if (!target) return;
    e.preventDefault();
    target.scrollIntoView({ behavior: 'smooth' });
});
