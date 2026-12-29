"""Generate the two chronological indexes from checked chapters, without runtime fetches."""
from html import escape
from itertools import groupby
import json
import re

from build_archive import ROOT, BASE_URL
from research_data import PARKS
from reader_tools import CITATION_SCRIPT, article_checked, citations, primary_source

TRACKS = {'fictional': '物語内の歴史', 'tdr': '東京ディズニーリゾートの歴史', 'facilities': '施設の開発・変遷'}
STATUS = {'scheduled': '予定', 'updated': '変更済み', 'closed': '終了済み'}


def load_events(articles, records):
    events = json.loads((ROOT / 'timeline-data.json').read_text())
    seen = set()
    for e in events:
        key, anchor = e['chapter'].split('#')
        uid = e['id']
        if (uid in seen or not re.fullmatch('[a-z0-9-]+', uid) or e.get('isSample')
                or e['park'] not in PARKS or anchor not in articles[key]['anchors'] or e['track'] not in TRACKS
                or e['record'] and e['record'] not in records
                or 'status' in e and (e['status'] not in STATUS or e['track'] != 'facilities')
                or e.get('photo') and not (ROOT / e['photo']).is_file()):
            raise ValueError(uid)
        seen.add(uid)
        year = int(e['date'][:4])
        e['era'] = f'{(year-1)//100+1}世紀' if year < 1950 else f'{year//10*10}年代'
        e['type'] = '物語の歴史' if e['track'] == 'fictional' else 'パーク史'
        if 'status' in e:
            e['type'] = e['category'] if e['category'] in ('公式発表', '展示記録', '物語の追加') else STATUS[e['status']]
        e['key'] = key
        e['href'] = articles[key]['url'] + '#' + anchor
        e['source'] = escape(articles[key]['tocTitle'])
    return events


def entry(e, number, changes):
    uid, track = e['id'], e['track']
    park, area = PARKS[e['park']], escape(e['area'])
    attrs = ' '.join(f'data-{k}="{escape(e[k])}"' for k in ('era','park','entity','area','type','status','category') if k in e)
    title = f'{escape(e["title"])}<a id="fn-{uid}" class="cite-ref" href="#ref-{uid}" aria-label="出典 {number}">[{number}]</a>'
    links = f'<a href="{e["href"]}">{e["source"]} →</a>'
    if record := e['record']:
        links += f'<a href="connections.html#{record}">相関図</a><a href="archives.html#entry-{record}">資料室</a>'
    if 'status' in e:
        target = 'timeline.html?track=facilities' if changes else 'changes.html'
        links += f'<a href="{target}#{uid}">{"年表" if changes else "変遷の記録"}</a>'
    body = f'<p class="tl-summary">{escape(e["text"])}</p><div class="tl-links">{links}</div>'
    if changes:
        image = f'<div class="chg-photo"><img src="{e["photo"]}" alt="アクアトピアの乗り場" loading="lazy"></div>' if e.get('photo') else ''
        return f"""<article class="chg-item{' has-photo' if image else ''}" id="{uid}" {attrs}>{image}
<div class="chg-body"><div class="chg-meta"><span class="chg-status chg-status-{e['status']}">{STATUS[e['status']]}</span>
<span class="chg-date">{e['date']}</span><span class="chg-cat">{park} · {e['category']}</span></div>
<h3 class="chg-title">{title}</h3>{body}</div></article>"""
    return f"""<li class="tl-item" id="{uid}" data-track="{track}" {attrs}>
  <div class="tl-meta"><span class="tl-date">{e['date']}</span><span class="tl-info-label">{e['type']}</span></div>
  <div class="tl-body"><h4 class="tl-title">{title}</h4>
    <div class="tl-place">{park} · {area}</div>{body}</div></li>"""


def chronology(page, events):
    changes = page == 'changes'
    tracks = {'changes': '変遷の記録'} if changes else TRACKS
    switch = '' if changes else '''<div class="track-switch track-switch-3" hidden>
      <button data-track="fictional">物語内の歴史<small>Fictional History</small></button>
      <button data-track="tdr">TDRの実際の歴史<small>TDR History</small></button>
      <button data-track="facilities">施設の開発・変遷<small>Facilities &amp; Changes</small></button></div>'''
    fields = [('status','状態'), ('category','分類'), ('park','パーク')] if changes else [
        ('era','時代'), ('park','パーク'), ('entity','分類'), ('area','エリア'), ('type','情報区分')]
    filters = ''.join(f'<label>{label}<select name="{name}"><option value="">すべて</option></select></label>'
                      for name, label in fields)
    ledgers, notes = [], []
    for track, label in tracks.items():
        items = ([e for e in reversed(events) if 'status' in e] if changes else
                 [e for e in events if e['track'] == track])
        ledgers.append(f'<section data-ledger="{track}"><h2 class="track-banner" data-track="{track}">{label}</h2>')
        rows = []
        for e in items:
            uid = e['id']
            number = len(notes) + 1
            rows.append((e['era'], entry(e, number, changes)))
            notes.append(f'''<li id="ref-{uid}" tabindex="-1" value="{number}"><dl class="cite-dl">
<div><dt>対応する記述</dt><dd>{e['date']}　{escape(e['title'])}</dd></div>
<div><dt>掲載記事（二次資料）</dt><dd>BGS Chronicles · <a href="{e['href']}">{e['source']}</a></dd></div>
{primary_source() if e['record'] == 'tour' else ''}
{citations(e.get('sources', []))}<div><dt>記事との照合日</dt><dd>{article_checked(e)}</dd></div></dl>
<div class="cite-dialog-footer"><a href="archives.html#book-{e['key']}">記事の参考文献・出典目録</a>
<a href="#fn-{uid}">本文へ戻る ↑</a></div></li>''')
        if changes:
            ledgers.extend(row for _, row in rows)
        else:
            for period, group in groupby(rows, key=lambda pair: pair[0]):
                content = ''.join(row for _, row in group)
                ledgers.append(f'<section class="era-section" id="{track}-{period}"><div class="era-head"><h3>{period}</h3></div><ol class="tl-list">{content}</ol></section>')
        ledgers.append('</section>')
    return f'''<div class="tl-main">{switch}
<section class="tl-filters" hidden aria-label="記録の検索">
<div class="tl-search-row"><label>キーワード検索<input type="search" name="q" placeholder="出来事・人物・施設・年代"></label>
<button class="tl-filter-toggle" aria-expanded="false" aria-controls="filters">絞り込み</button></div>
<div class="tl-filter-grid tl-filter-grid-{len(fields)}" id="filters">{filters}</div>
<div class="tl-filter-actions"><output role="status"></output><button class="tl-reset-btn">条件をクリア</button></div></section>
<ul class="era-jumps" aria-label="時代へ移動"></ul>
{''.join(ledgers)}
<details class="references citation-sources"><summary>参考文献・出典</summary><ol class="ref-ledger">{''.join(notes)}</ol></details>
{CITATION_SCRIPT}</div>'''


def catalogue(articles):
    lines = ['# BGS Chronicles', '', '> ディズニーパークの背景にある物語や歴史を読む非公式の日本語記事集です。物語の年代と現実の開園・開業日は区別してください。確認できない情報は推測で補わず、掲載記事と原典を確認してください。', '', '## 資料']
    for page, title in [('archives','資料室・参考文献'), ('connections','相関図'), ('timeline','年表'), ('changes','変遷の記録')]:
        lines.append(f'- [{title}]({BASE_URL}{page}.html)')
    lines += ['', '## 機械可読データ']
    for name in ['site-meta', 'archive-order', 'research', 'timeline-data', 'field-notes-data']:
        lines.append(f'- [{name}]({BASE_URL}{name}.json)')
    lines += ['', '## 記事']
    for a in articles.values():
        lines.append(f'- [{a["number"]} {a["tocTitle"]}]({BASE_URL}{a["url"]})')
    return '\n'.join(lines) + '\n'
