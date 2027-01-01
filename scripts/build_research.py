"""Generate searchable HTML without copying private data or requiring JS for reading."""
import argparse
from connection_chart import chart
from chronology import load_events, catalogue, chronology
from reader_tools import NOTES, WINDOW, reference_list, updated
import re
from html import escape as esc
import json
from pathlib import Path
from string import Template

from build_archive import ROOT, BASE_URL
from research_data import KINDS, PARKS, GROUPS, bibliography, load

TEMPLATE = Path(__file__).with_name('research-page.template')
GRAPH = """
<section id="tree" hidden aria-label="階層図">
  <div class="tree-tools">
    <label>中心項目<select></select></label>
    <button data-depth="1">1階層</button><button data-depth="2">2階層</button>
  </div>
  <div class="tree-scroll" tabindex="0" role="region" aria-label="階層図をスクロール"><div class="layers"></div></div>
  <div class="tree-zoom">
    <button class="larger" aria-label="階層図を拡大">＋</button>
    <button class="smaller" aria-label="階層図を縮小">−</button>
    <button class="fit">全体を表示</button>
  </div>
</section>
<section id="network" hidden aria-label="S.E.A.の相関図">
  <div class="chart">
    <p class="chart-head" lang="en">Relationship Chart</p>
    <div class="frame" tabindex="0" role="group" aria-label="相関図。矢印キーで移動、プラスとマイナスで拡大縮小">
      <div class="plot">
        @chart@
      </div>
    </div>
    <div class="controls">
      <button type="button" aria-label="縮小">−</button>
      <button type="button" aria-label="拡大">＋</button>
      <button type="button">位置と倍率を戻す</button>
      <span>ドラッグで移動</span>
    </div>
  </div>
</section>"""


def research_nav(page):
    links = (('connections', '相関図'), ('timeline', '年表'),
             ('archives', '資料室'), ('changes', '変遷の記録'))
    return ''.join(f'<a href="{key}.html"' + (' aria-current="page"' if page == key else '') + f'>{name}</a>'
                   for key, name in links)


def header(page, title, subtitle):
    if page == 'connections':
        return f'''<header>
    <div class="masthead">
      <p class="dateline" lang="en"><span>Tokyo, Japan · The BGS Archive · S.E.A. Special Folio</span></p>
      <p class="kicker" lang="en">Tokyo Disney Resort — Background Story Correlations</p>
      <h1 class="reading-start" id="reading-start" tabindex="-1"><a href="connections.html" class="brand" lang="en">BGS <em>Connections</em></a></h1>
      <p class="brand-sub"><span lang="en">An Archival Atlas of Lore · </span>物語をつなぐ、背景設定の相関資料集</p>
    </div>
    <nav aria-label="表示モード">
      <a href="./">← BGS Chronicles</a>
      <button data-view="network">ネットワーク図</button>
      <button data-view="tree">階層図</button>
      <button data-view="list">資料一覧</button>
      {research_nav(page)}
      <button id="guide">凡例・方針</button>
    </nav>
    <dialog aria-labelledby="guide-title">
      <h2 id="guide-title">凡例・方針</h2>
      <p>人物や施設を選ぶと、その項目に直接つながる資料と出典を確認できます。階層図は選んだ項目からのつながりを示し、上下関係を表すものではありません。</p>
      <p>検索条件に合わない項目は図上で薄く表示します。資料一覧では該当する項目だけを表示します。</p>
      <form method="dialog"><button>閉じる</button></form>
    </dialog>
  </header>'''
    return f'''<header>
    <nav aria-label="誌面の移動">
      <a href="./" class="brand" lang="en">BGS <em>Chronicles</em></a>
      {research_nav(page)}
    </nav>
    <h1 class="reading-start" id="reading-start" tabindex="-1" lang="en">BGS <em>{title}</em></h1>
    <p class="subtitle">{subtitle}</p>
  </header>'''


# Starting points offered on phones, where the whole chart is too small to read.
HUBS = (('sea', 'S.E.A.'), ('falco', 'ファルコ'), ('hightower', 'ハイタワー三世'),
        ('mystic', 'ミスティック卿'), ('endicott', 'エンディコット三世'), ('cruise', 'ジャングルクルーズ'))


FOOTERS = {
    'archives': '<footer><a href="./#toc">記事目次へ</a><span lang="en">BGS Chronicles</span><a href="terms/">利用規約</a></footer>',
    'connections': '''<footer>
    <p><a href="./#article-grid">記事一覧</a><a href="./#toc">記事目次へ</a><a href="archives.html">資料室</a><a href="terms/">利用規約</a></p>
    <small>&copy; 2026 TERU_LUCE_ · BGS Chronicles · All Rights Reserved</small>
  </footer>''',
}


def options(values):
    return ''.join(f'<option value="{esc(k)}">{esc(v)}</option>' for k, v in values.items())


def link_to_article(article, anchor=''):
    return (f'<a class="article" href="{esc(article["url"] + anchor)}">'
            f'<b>{article["number"]}</b> {esc(article["tocTitle"])} →</a>')


def attributes(record):
    return (f'data-kind="{record["kind"]}" data-park="{" ".join(record["parks"])}" '
            f'data-alias="{esc(record.get("alias", ""))}"')


def record_links(record, articles):
    links = []
    for ref in record['articles']:
        key, anchor = ref.split('#')
        links.append(link_to_article(articles[key], '#' + anchor))
    return '\n'.join(links)


def source_link(data, key):
    source = data['sources'][key]
    label = '本誌記事' if source.get('internal') else '二次資料' if source.get('secondary') else '公式資料'
    return (f'<a class="source" href="{esc(source["url"])}" rel="noreferrer">'
            f'{label} · {esc(source["title"])} ↗</a>')


def heading(text, english):
    return f'<h2>{text} <small lang="en">{english}</small></h2>'


def archives(data, articles, events):
    items = []
    for key, rec in data['records'].items():
        parks = '・'.join(PARKS[k] for k in rec['parks'])
        items.append(f"""<details class="entry" id="entry-{key}" {attributes(rec)}>
  <summary><span>{rec['kind']}</span>{esc(rec['name'])}</summary>
  <div><small>{parks}</small><p>{esc(rec['note'])}</p>
    {record_links(rec, articles)}
    <a class="cross" href="connections.html#{key}">相関図でたどる →</a>
  </div>
</details>""")
    books = []
    for key, article in articles.items():
        references = article['references']
        kind = '参考文献・出典' if references else '出典未確認'
        note = f'{len(references)}件' if references else kind
        refs = reference_list(key)
        if not refs and references:
            html = (ROOT / article['url']).read_text(encoding='utf-8')
            refs = ''.join(f'<li>{item}</li>' for item in bibliography(html, linked=True))
        content = f'<ol>{refs}</ol>' if refs else '<p>記事末に参考資料の記載がありません。</p>'
        for event in events:
            if event['key'] == key:
                content += f'<a class="cross" href="timeline.html?track={event["track"]}#{event["id"]}">年表 · {event["date"]} {esc(event["title"])}</a>'
        regions = NOTES.get(key, {}).get('regions', [article['park']])
        books.append(f"""<details class="entry book" id="book-{key}" data-kind="{kind}" data-park="{' '.join(regions)}">
  <summary><b>{article['number']}</b>{esc(article['tocTitle'])}<small>{note}</small></summary>
  <div>{content}{link_to_article(article, '#sources' if references else '')}</div>
</details>""")
    sources = []
    for key, source in data['sources'].items():
        edges = [edge for edge in data['relations'] if key in edge['sources']]
        if not edges:
            continue
        checked = source.get('checked', data['checked'])
        tags = ' '.join(dict.fromkeys(park for edge in edges
                                     for node in (edge['from'], edge['to']) for park in data['records'][node]['parks']))
        sources.append(f'<li class="entry" data-kind="相関図の出典" data-park="{tags}">{source_link(data, key)} <time>{checked}</time></li>')
    return f"""
<section class="collection">{heading('人物・組織・施設・船舶・出来事・資料・動物', 'Index')}
  <div class="shelves">{''.join(items)}</div>
</section>
<section class="collection" id="bibliography">{heading('参考文献・出典目録', 'Bibliography')}
  <p>記事名を開くと、巻末の参考資料を掲載順に読めます。書誌情報と原典の参照日は各記事の表記に従います。</p>
  {''.join(books)}
</section>
<section class="collection">{heading('相関図の出典', 'Sources')}
  <p>関係を調べる際に照合した資料と確認日です。</p>
  <ul>{''.join(sources)}</ul>
</section>"""


def connections(data, articles):
    records = data['records']
    directory, notes = [], []
    neighbors = {key: [] for key in records}
    for edge in data['relations']:
        a, b = edge['from'], edge['to']
        neighbors[a].append((b, edge))
        neighbors[b].append((a, edge))
    for key, rec in records.items():
        directory.append(f"""<li class="entry" {attributes(rec)} data-short="{esc(rec['short'])}">
  <a href="#{key}"><span>{rec['kind']}</span>{esc(rec['name'])}</a>
</li>""")
        relations = []
        for other, edge in neighbors[key]:
            sources = ''.join(source_link(data, s) for s in edge['sources'])
            relations.append(f"""<li>
  <a class="neighbor" href="#{other}">{esc(records[other]['name'])}</a>
  <span class="relation">{esc(edge['label'])}</span>
  <p>{esc(edge['text'])}</p>
  <details><summary>出典</summary>{sources}</details>
</li>""")
        parks = '・'.join(PARKS[k] for k in rec['parks'])
        notes.append(f"""<article id="{key}" tabindex="-1">
  <div class="record">
  <small>{rec['kind']}　{parks}</small>
  <h2>{esc(rec['name'])}</h2>
  <p>{esc(rec['note'])}</p>
  {record_links(rec, articles)}
  <a class="cross" href="archives.html#entry-{key}">資料室で見る →</a>
  </div>
  <div class="links">
  <h3>直接のつながり</h3>
  <ul>{''.join(relations)}</ul>
  </div>
  <a href="#directory" class="back">ほかの項目を選ぶ</a>
</article>""")
    hubs = ''.join(f'<a href="#{key}">{name}</a>' for key, name in HUBS)
    return GRAPH.replace("@chart@", chart(data)) + f"""
<nav class="hubs" aria-label="主な人物と施設">{hubs}</nav>
<section id="directory" tabindex="-1">{heading('項目一覧', 'Index')}
  <ul class="shelves">{''.join(directory)}</ul>
</section>
<div class="notes">{''.join(notes)}</div>"""


def pages():
    data, articles = load()
    template = Template(TEMPLATE.read_text(encoding='utf-8'))
    events = load_events(articles, data['records'])
    checked = re.search(r'data-archive-date="([0-9-]+)"', (ROOT / 'index.html').read_text())[1]
    metadata = dict(checkedDate=checked, newWindowDays=WINDOW, articles=[
        dict(fileNo=a['number'], href=a['url'], title=a['tocTitle'], updated=updated(a['url'])) for a in articles.values()])
    yield ROOT / 'site-meta.json', json.dumps(metadata, ensure_ascii=False, indent=2) + '\n'
    yield ROOT / 'llms.txt', catalogue(articles) + f'\n索引生成日 {checked}\n'
    search = Template(TEMPLATE.with_name('research-search.template').read_text(encoding='utf-8'))
    index_style = '\n  <link rel="stylesheet" href="record-index.css">'
    for page, brand, subtitle, description in (
        ('timeline', 'Timeline', '年表', '物語の歴史とパークの歴史を分けてたどる年表です。年代や場所から、出来事を描いた記事と参考文献へ。'),
        ('changes', 'Archive of Changes', '変遷の記録', 'パークの施設や演出は、いつ、どのように変わったのでしょう。リニューアルや営業を終えた施設を振り返ります。')):
        url = BASE_URL + page + '.html'
        title = f'{subtitle}｜BGS {brand} — BGS Chronicles'
        schema = {'@context':'https://schema.org', '@type':'CollectionPage', 'name':title,
                  'description':description, 'url':url, 'inLanguage':'ja'}
        masthead = f"""<header><div class="bgs-masthead">
    <p class="bgs-dateline" lang="en"><span>Tokyo, Japan · The BGS Archive</span></p>
    <h1 class="reading-start" id="reading-start" tabindex="-1"><a class="bgs-brand" href="{page}.html" lang="en">BGS <em>{brand}</em></a></h1>
    <p class="bgs-brand-sub">{description}</p></div>
    <nav class="bgs-nav" aria-label="誌面の移動"><a href="./">← BGS Chronicles</a>{research_nav(page)}</nav></header>"""
        yield ROOT / (page + '.html'), template.substitute(
            extra_font='', header=masthead, footer=FOOTERS['archives'], search='', script='timeline',
            styles='\n  <link rel="stylesheet" href="timeline.css">' + index_style, page='timeline-page',
            title=title, description=description, url=url, base=BASE_URL,
            schema=json.dumps(schema, ensure_ascii=False), body=chronology(page, events))
    for page in ('archives', 'connections'):
        archive = page == 'archives'
        subtitle = '資料室' if archive else 'S.E.A. をめぐる相関図'
        title = subtitle + '｜BGS ' + page.title() + ' — BGS Chronicles'
        description = ('BGS Chroniclesの資料室。記事の参考文献や出典を検索し、人物・組織・施設・船舶・出来事・資料・動物から物語をたどれます。'
                       if archive else '探険家・冒険家学会を中心に、人物や施設、船舶と出来事のつながりを出典と関連記事からたどる相関図です。')
        url = BASE_URL + page + '.html'
        schema = {'@context': 'https://schema.org', '@type': 'CollectionPage', 'name': title,
                  'description': description, 'url': url, 'inLanguage': 'ja'}
        kinds = KINDS + (('参考文献・出典', '出典未確認', '相関図の出典') if archive else ())
        switch = '\n      <a href="#bibliography">出典目録へ ↓</a>' if archive else ''
        html = template.substitute(
            extra_font='', header=header(page, page.title(), subtitle), footer=FOOTERS[page],
            styles=('' if archive else '\n  <link rel="stylesheet" href="connections.css">') + index_style,
            page=page, title=title, description=description, url=url, base=BASE_URL,
            schema=json.dumps(schema, ensure_ascii=False), subtitle=subtitle,
            script='research', search=search.substitute(subtitle=subtitle, placeholder='人名・記事名・資料名' if archive else '人名・施設名・別名',
            parks=options(GROUPS if archive else PARKS), kinds=options({k: k for k in kinds}),
            switch=switch), body=archives(data, articles, events) if archive else connections(data, articles))

        yield ROOT / (page + '.html'), html


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    for path, html in pages():
        if args.check:
            if not path.exists() or html != path.read_text(encoding='utf-8'):
                raise SystemExit(f'{path.name}: run python scripts/build_research.py')
        else:
            path.write_text(html, encoding='utf-8')
