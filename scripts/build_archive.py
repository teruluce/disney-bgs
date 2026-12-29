#!/usr/bin/env python3
"""Generate the homepage, article display numbers and article navigation from archive-order.json.

Card prose/media remain authored in index.html. Edit the park, order and basic title in the JSON,
then run python scripts/build_archive.py and commit the JSON and changed HTML.
"""
import argparse
from reader_tools import reference_list, WINDOW, dated_card, revision_label, tools as reader_tools, updated
from html import escape, unescape
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
BASE_URL = 'https://teruluce.github.io/disney-bgs/'
CARD = re.compile(r'    <a href="([^"]+)" class="card\b[^>]*>.*?</a>', re.S)


def load_order(path):
    groups = json.loads(path.read_text(encoding='utf-8'))['groups']
    if [(g['category'], g['prefix']) for g in groups] != [('tdl', 'L'), ('tds', 'S'), ('history', 'W')]:
        raise ValueError('archive-order.json: expected TDL/L, TDS/S, Worldwide/W groups')
    articles = [a for g in groups for a in g['articles']]
    for field in ('url', 'id'):
        values = [a[field] for a in articles]
        if len(values) != len(set(values)):
            raise ValueError(f'archive-order.json: duplicate {field}')
    for a in articles:
        if not re.fullmatch(r'[a-z0-9-]+\.html', a['url']) or not re.fullmatch(r'[a-z][a-z0-9-]*-card', a['id']):
            raise ValueError('Use stable article URLs and card IDs, without display numbers')
        if any(re.match(r'[LSW]\d{2}(?:-|\.|$)', a[field], re.I) for field in ('url', 'id')):
            raise ValueError('Display numbers must not be used in URLs/card IDs')
        if not a['tocTitle'].strip():
            raise ValueError('Empty quick-contents title')
    return groups


def recent_revisions(records):
    # Match the index order for records revised on the same day.
    latest = sorted(records, key=lambda record: (-int(record[0].replace('-', '')), record[1]))[:3]
    entries = []
    for stamp, number, article in latest:
        entries.append(
            f'      <li><a href="{escape(article["url"])}"><span class="recent-revisions-no">{number}</span>'
            f'<time class="recent-revisions-date" datetime="{stamp}">{stamp.replace("-", ".")}</time>'
            f'<span class="recent-revisions-title">{escape(article["tocTitle"])}</span></a></li>')
    date_label = latest[0][0].replace('-', '.')
    return '\n'.join([
        '<section class="recent-revisions" aria-label="最近改訂された記録">',
        '    <details class="recent-revisions-details">',
        '      <summary><span class="recent-revisions-kicker" lang="en">Revised</span>'
        f'<span class="recent-revisions-summary-meta">最近の改訂 {len(latest)}件（最新 {date_label}）</span>'
        '<span class="recent-revisions-chevron" aria-hidden="true"></span></summary>',
        '      <ul class="recent-revisions-list">',
        *entries,
        '      </ul>',
        '    </details>',
        '  </section>',
    ])


def render(source, groups):
    articles = [a for g in groups for a in g['articles']]
    source = re.sub(r'data-new-window="\d+"', f'data-new-window="{WINDOW}"', source)
    matches = list(CARD.finditer(source))
    urls = [m[1] for m in matches]
    expected = [a['url'] for a in articles]
    if len(urls) != len(set(urls)) or set(urls) != set(expected):
        raise ValueError('Archive cards must occur once each and match archive-order.json')
    cards = {m[1]: m[0] for m in matches}
    today = re.search(r'data-archive-date="([0-9-]+)"', source)[1]
    toc, ordered, revisions = [], [], []
    for group in groups:
        cls = 'toc-group toc-group-worldwide' if group['category'] == 'history' else 'toc-group'
        toc.append(f'    <div class="{cls}">\n      <span class="toc-group-label">— {escape(group["label"])}</span>\n      <div class="toc-links">')
        for i, article in enumerate(group['articles'], 1):
            number = f'{group["prefix"]}{i:02d}'
            card = cards[article['url']]
            if re.search(r'\bid="([^"]+)"', card)[1] != article['id']:
                raise ValueError(f'{article["url"]}: card ID differs from stable manifest ID')
            card = re.sub(r'\bdata-cat="[^"]+"', f'data-cat="{group["category"]}"', card, count=1)
            park = {'tdl': 'TDL', 'tds': 'TDS', 'history': 'Worldwide'}[group['category']]
            card, count = re.subn(
                r'(<span class="card-cat">)(?:No\. \d{3}|[LSW]\d+)( · [^<]+ · )(?:TDL|TDS|Worldwide)(</span>)',
                rf'\g<1>{number}\g<2>{park}\g<3>', card)
            if count != 1:
                raise ValueError(f'{article["url"]}: missing/invalid card display number')
            card = re.sub(r'(<span class="stories-number">)File No\. (?:\d{3}|[LSW]\d+)( · )',
                          rf'\g<1>File No. {number}\g<2>', card)
            card, count = re.subn(r'(<h3 class="card-title">)[^<]*(</h3>)',
                                  lambda m: m[1] + escape(article['tocTitle'], quote=False) + m[2], card)
            if count != 1:
                raise ValueError(f'{article["url"]}: expected one plain-text card title')
            stamp = updated(article['url'])
            revisions.append((stamp, number, article))
            ordered.append(dated_card(card, stamp, today))
            toc.append(f'        <a href="#{article["id"]}"><span class="toc-record-no">{number}</span> <span>{escape(article["tocTitle"])}</span></a>')
        toc.append('      </div>\n    </div>')
    source = source[:matches[0].start()] + '\n\n'.join(ordered) + source[matches[-1].end():]
    source, count = re.subn(r'<section class="recent-revisions"[^>]*>.*?</section>',
                            lambda _: recent_revisions(revisions), source, flags=re.S)
    if count != 1:
        raise ValueError('Expected one recent revisions section')
    toc_markup = '\n'.join(toc)
    toc_container = re.compile(r'(<div id="toc-groups">\n).*?(^    </div>)', re.S | re.M)
    source, count = toc_container.subn(
        lambda m: m[1] + ''.join(f'  {line}\n' for line in toc_markup.splitlines()) + m[2],
        source,
    )
    if count != 1:
        raise ValueError('Expected one homepage contents container')
    schema = re.search(r'("itemListElement": \[\n)(.*?)(\n\s*\])', source, re.S)
    entries = json.loads('[' + schema[2] + ']')
    entry_urls = [e['url'] for e in entries]
    if len(entry_urls) != len(set(entry_urls)) or set(entry_urls) != {BASE_URL + u for u in expected}:
        raise ValueError('ItemList must contain each archive URL exactly once')
    by_url = {e['url']: e for e in entries}
    items = []
    for position, article in enumerate(articles, 1):
        item = dict(by_url[BASE_URL + article['url']], position=position)
        items.append('          ' + json.dumps(item, ensure_ascii=False))
    return source[:schema.start(2)] + ',\n'.join(items) + source[schema.end(2):]


# New articles may start with their permanent three-digit accession in the strip.
FILE_STRIP = re.compile(
    r'<span class="file-no"(?: data-accession="(?P<accession>[0-9]{3})")?>'
    r'File No\. (?P<label>[LSW][0-9]+|[0-9]{3})</span>', re.I)


def article_strip(source, url):
    matches = list(FILE_STRIP.finditer(source))
    if len(matches) != 1:
        raise ValueError(f'{url}: expected exactly one File No. in the article')
    match = matches[0]
    accession = match['accession'] or match['label']
    if not re.fullmatch(r'[0-9]{3}', accession):
        raise ValueError(f'{url}: missing permanent accession')
    return match, accession


def render_article(source, url, number):
    match, accession = article_strip(source, url)
    strip = f'<span class="file-no" data-accession="{accession}">FILE NO. {number}</span>'
    source = source[:match.start()] + strip + source[match.end():]
    return re.sub(r'(<div [^>]*\bdata-file-label>)[^<]*(</div>)',
                  rf'\g<1>FILE NO. {number}\g<2>', source)


PAGINATION = re.compile(r'(<nav class="article-pagination"[^>]*>).*?(</nav>)', re.S)


READING_HELP = """<section class="reading-help" aria-label="記事の理解を深める" hidden>
  <a href="https://chatgpt.com/" target="_blank" rel="noopener noreferrer" aria-label="ChatGPTで深掘り（外部リンク、新しいタブ）">ChatGPTで深掘り<span aria-hidden="true">↗</span></a>
  <details>
    <summary>用途を選ぶ・質問文を確認</summary>
    <p>記事名・URL・概要・章見出し・質問文を外部のChatGPTに渡します。<br>AIの回答はBGS Chroniclesの見解ではありません。記事や原典と照らし合わせてください。</p>
    <textarea readonly rows="6" aria-label="ChatGPTへの質問文"></textarea>
    <button type="button">質問文をコピー</button>
    <span role="status"></span>
  </details>
</section>
<script src="reading-help.js" defer></script>
"""


ARTICLE_SOURCES = re.compile(r'<details class="source-note" id="sources">.*?</details>', re.S)
OVERVIEW = re.compile(r'<details class="article-overview">[^\n]+</details>\n')
TIMELINE = json.loads((ROOT / 'timeline-data.json').read_text())


def format_sources(match):
    note = match[0]
    count = len(re.findall(r'<li\b', note))
    return re.sub(r'<summary>参考資料(?:（\d+件）)?</summary>',
                  f'<summary>参考資料（{count}件）</summary>', note, count=1)


def render_archive_article(source, group, position):
    articles = group['articles']
    url = articles[position]['url']
    prefix = group['prefix']
    source = revision_label(render_article(source, url, f'{prefix}{position+1:02d}'))
    links = []
    for direction, index, label in (('prev', position-1, '← 前の記事'),
                                    ('next', position+1, '次の記事 →')):
        if 0 <= index < len(articles):
            article = articles[index]
            title = f'{prefix}{index+1:02d} · {escape(article["tocTitle"])}'
            links.append(
                f'<a class="pagination-{direction}" href="{article["url"]}">'
                f'<span class="pagination-label">{label}</span>'
                f'<span class="pagination-title">{title}</span></a>')
        else:
            links.append(f'<span class="pagination-{direction} is-empty" aria-hidden="true"></span>')
    home = ('<a class="pagination-home" href="./#toc"><span class="pagination-label">ARCHIVE</span>'
            '<span class="pagination-title">記事目次へ</span></a>')
    navigation = '\n  ' + '\n  '.join((links[0], home, links[1])) + '\n'
    key = articles[position]['id'].removesuffix('-card')
    source = re.sub(r'<span>Reading · (\d+) min</span>',
                    r'<span lang="ja">読了目安 · \1分</span>', source, count=1)
    if items := reference_list(key):
        def replace_list(match):
            return re.sub(r'<ol>.*?</ol>', lambda _: f'<ol>\n      {items}\n    </ol>', match[0], flags=re.S)
        source = ARTICLE_SOURCES.sub(replace_list, source)
    source = ARTICLE_SOURCES.sub(format_sources, source)
    related = re.search(r'<nav class="related-records"(?: id="related-records")? aria-label=', source)
    if related:
        source = source[:related.start()] + '<nav class="related-records" id="related-records" aria-label=' + source[related.end():]
    event = next((item for item in TIMELINE if item['chapter'].split('#')[0] == key), None)
    timeline = (f'timeline.html?track={event["track"]}#{event["id"]}' if event else 'timeline.html')
    tools = '<nav class="research-links" aria-label="資料を調べる">'
    if related:
        tools += '<a href="#related-records">関連記事</a>'
    if ARTICLE_SOURCES.search(source):
        tools += f'<a href="archives.html#book-{key}">資料室で出典を調べる</a>'
    else:
        tools += f'<a href="archives.html#book-{key}">資料室の書誌</a>'
    tools += (f'<a href="{timeline}">{"年表の関連記録" if event else "年表"}</a>'
              '<a href="connections.html">相関図</a><a href="changes.html">変遷の記録</a></nav>\n')
    aid = reader_tools(key)
    overview = ''
    if not aid:
        description = re.search(r'<meta name="description" content="([^"]+)"', source)[1]
        overview = ('<details class="article-overview"><summary>記事の概要</summary>'
                    f'<p>{escape(unescape(description), quote=False)}</p></details>\n')
    source = OVERVIEW.sub('', source)
    source = re.sub(r'<section class="reading-help"[^>]*>'
                    r'(?:(?!</section>).)*</section>\s*<script src="reading-help.js" defer></script>\n',
                    '', source, flags=re.S)
    source = re.sub(r'<nav class="research-links"[^\n]+\n', '', source)
    source = re.sub(r'<section class="bgs-tools-wrap".*?</section>\n<script src="article-tools.js" defer></script>\n', '', source, flags=re.S)
    source, count = re.subn(r'</header>\n', lambda m: m[0] + READING_HELP + overview + aid, source)
    if count != 1:
        raise ValueError(f'{url}: expected exactly one article header')
    source, count = PAGINATION.subn(lambda match: tools + match[1] + navigation + match[2], source)
    if count != 1:
        raise ValueError(f'{url}: expected exactly one article pagination')
    return source


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    page = ROOT / 'index.html'
    source = page.read_text(encoding='utf-8')
    groups = load_order(ROOT / 'archive-order.json')
    if not args.check:
        from datetime import datetime
        from zoneinfo import ZoneInfo
        today = datetime.now(ZoneInfo('Asia/Tokyo')).date()
        source = re.sub(r'data-archive-date="[0-9-]+"', f'data-archive-date="{today}"', source)
    outputs = [(page, page.read_text(), render(source, groups))]
    for group in groups:
        for position, article in enumerate(group['articles']):
            page = ROOT / article['url']
            source = page.read_text(encoding='utf-8')
            outputs.append((page, source, render_archive_article(source, group, position)))

    for page, source, generated in outputs:
        if source != generated:
            if args.check:
                raise SystemExit(f'{page.name}: stale archive HTML; run python scripts/build_archive.py')
            page.write_text(generated, encoding='utf-8')
    # Rebuild dependent indexes after writing the synchronized articles.
    from build_research import pages
    for path, html in pages():
        if not path.exists() or path.read_text(encoding='utf-8') != html:
            if args.check:
                raise SystemExit(f'{path.name}: stale research index')
            path.write_text(html, encoding='utf-8')
    print('Static archive order, display numbers and navigation verified.' if args.check else 'Static archive HTML generated.')


if __name__ == '__main__':
    main()
