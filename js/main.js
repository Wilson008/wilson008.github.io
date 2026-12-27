// 全站脚本（index.html、news.html、publications.html、courses.html 共用），页面上有哪个容器就渲染哪个：
//   #news-list                    主页 News & Updates：data/news.json 中最近的 HOME_NEWS_LIMIT 条
//   #news-all-list                News 页面：全部新闻
//   #selected-publications-list   主页 Selected Publications：publications.json 中 "selected": true 的条目，按文件中的顺序
//   #publications-list            Publications 页面：全部论文，按 year 分组，年份降序，组内保持文件中的顺序
//   #publication-year-nav         Publications 页面左侧导航里的年份跳转链接
// 另外处理导航的平滑滚动。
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
//   "selected": true              可选，出现在主页的 Selected Publications 中
// }

const SELF_NAME = 'Weixing Zhang';

// 合作者个人主页：论文列表里出现这些名字时自动加上链接（名字需与 publications.json 中一致）
const AUTHOR_LINKS = {
    'Daniel Strüber': 'https://www.danielstrueber.de/',
    'Yuhong Fu': 'https://aries-fu.github.io/',
    'Bowen Jiang': 'https://ingridjiang.github.io/',
    'Vincenzo Scotti': 'https://vincenzo-scotti.github.io/index.html',
    'Jan-Philipp Steghöfer': 'https://jpsteghofer.net/',
    'Regina Hebig': 'https://se.informatik.uni-rostock.de/team/lehrstuhlinhaber/prof-dr-rer-nat-regina-hebig/',
    'Anne Koziolek': 'https://mcse.kastel.kit.edu/staff_anne_koziolek.php',
};

// 主页 News & Updates 显示的条数
const HOME_NEWS_LIMIT = 10;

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
    if (AUTHOR_LINKS[name]) {
        return `<a href="${AUTHOR_LINKS[name]}" target="_blank" rel="noopener noreferrer" class="text-blue-600 hover:underline">${escapeHtml(name)}</a>${star}`;
    }
    const html = escapeHtml(name) + star;
    return name === SELF_NAME ? `<span class="font-bold text-gray-900">${html}</span>` : html;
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
            <summary class="link-color text-sm italic hover:underline cursor-pointer inline">BibTeX</summary>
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
        <div id="year-${year}" class="mb-6 scroll-mt-4">
            <h4 class="text-xl font-bold text-gray-800 mb-3 border-b pb-1">${year}</h4>
            <ul class="space-y-3 text-gray-700">
                ${byYear.get(year).map(renderPublication).join('\n')}
            </ul>
        </div>`).join('\n');
}

function groupYears(pubs) {
    return [...new Set(pubs.map(p => p.year))].sort((a, b) => b - a);
}

function renderSelectedPublications(pubs) {
    return `<ul class="space-y-3 text-gray-700">
        ${pubs.filter(p => p.selected).map(renderPublication).join('\n')}
    </ul>`;
}

function renderYearNav(pubs) {
    return groupYears(pubs).map(year =>
        `<a href="#year-${year}" class="text-gray-700 hover:text-blue-600 transition duration-150 p-2 pl-6 rounded-lg hover:bg-gray-100">${year}</a>`
    ).join('\n');
}

function sortNews(items) {
    // 按日期从新到旧；同一天的保持文件中的顺序
    return [...items].sort((a, b) => b.date.localeCompare(a.date));
}

function renderRecentNews(items) {
    return renderNews(sortNews(items).slice(0, HOME_NEWS_LIMIT));
}

function renderAllNews(items) {
    return renderNews(sortNews(items));
}

function renderNews(items) {
    return items.map(n => `
        <li class="text-gray-700">
            <span class="font-semibold text-blue-600 w-24 inline-block flex-shrink-0">${escapeHtml(n.date)}:</span>
            ${n.text}
        </li>`).join('\n');
}

const cache = {};

function load(url, targetId, render, type = 'json') {
    const target = document.getElementById(targetId);
    if (!target) return Promise.resolve();
    cache[url] = cache[url] || fetch(url);
    return cache[url]
        .then(r => r.clone())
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

Promise.all([
    load('data/news.json', 'news-list', renderRecentNews),
    load('data/news.json', 'news-all-list', renderAllNews),
    load('data/publications.json', 'selected-publications-list', renderSelectedPublications),
    load('data/publications.json', 'publications-list', renderPublications),
    load('data/publications.json', 'publication-year-nav', renderYearNav),
]).then(() => {
    // 内容是异步插入的：如果地址里带 #锚点，等内容出来后再跳过去
    const target = location.hash && document.querySelector(location.hash);
    if (target) target.scrollIntoView();
});

// 平滑滚动（事件委托，动态插入的锚点也有效）
document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const target = document.querySelector(a.getAttribute('href'));
    if (!target) return;
    e.preventDefault();
    target.scrollIntoView({ behavior: 'smooth' });
});
