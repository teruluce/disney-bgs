"""Static reading aids and dated homepage metadata."""
from datetime import date
from html import escape
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
NOTES = json.loads((ROOT / 'field-notes-data.json').read_text())
WINDOW = 30


def updated(url):
    html = (ROOT / url).read_text()
    return re.search(r'class="last-edited"[^>]*>.*?<time datetime="([\d-]+)"', html, re.S)[1]


def recent(stamp, today):
    return 0 <= (date.fromisoformat(today) - date.fromisoformat(stamp)).days <= WINDOW


def dated_card(card, stamp, today):
    card = re.sub(r'      <span class="badge-new"[^>]*>[^<]*</span>\n', '', card)
    card = re.sub(r'<time class="card-updated".*?</time>', '', card)
    if recent(stamp, today):
        card = card.replace('>\n', '>\n      <span class="badge-new" lang="en">Revised</span>\n', 1)
    label = f'<time class="card-updated" datetime="{stamp}" lang="en">Revised {stamp.replace("-", ".")}</time>'
    return card.replace('<span class="card-time">', label + '<span class="card-time">')


def revision_date(stamp):
    months = ('JAN.', 'FEB.', 'MAR.', 'APR.', 'MAY', 'JUN.',
              'JUL.', 'AUG.', 'SEP.', 'OCT.', 'NOV.', 'DEC.')
    return f'{months[stamp.month - 1]} {stamp.day}, {stamp.year}'


def revision_label(html):
    def label(match):
        stamp = date.fromisoformat(match[2])
        return (f'{match[1]}<span lang="en">LAST REVISED · '
                f'<time datetime="{match[2]}">{revision_date(stamp)}</time></span>')

    return re.sub(r'(<p class="last-edited"[^>]*>).*?<time datetime="([\d-]+)">[^<]*</time>(?:</span>)?',
                  label, html, flags=re.S)


CITATION_SCRIPT = '<script src="citations.js" defer></script>'


CITATION_CHECKED = "2026年12月26日"


SOURCES = json.loads((ROOT / 'research.json').read_text())['sources']


def japanese_date(value):
    stamp = date.fromisoformat(value)
    return f'{stamp.year}年{stamp.month}月{stamp.day}日'


def article_checked(entry):
    return japanese_date(entry['articleChecked']) if 'articleChecked' in entry else CITATION_CHECKED


def source_detail(key):
    source = SOURCES[key]
    label = '二次資料' if source.get('secondary') else '公式資料'
    stamp = japanese_date(source['checked'])
    link = f'<a href="{escape(source["url"])}" rel="noreferrer">{escape(source["title"])}</a>'
    return label, f'{link}（{stamp}参照）'


def citations(keys):
    return ''.join(f'<div><dt>{label}</dt><dd>{link}</dd></div>'
                   for label, link in map(source_detail, keys))


def reference_list(key):
    note = NOTES.get(key, {})
    items = []
    for uid, topic in note.get('references', {}).items():
        label, link = source_detail(uid)
        items.append(f'<li>{label} · {link} — {escape(topic)}</li>')
    for item in note.get('unlinked', []):
        items.append(f'<li>{escape(item)}</li>')
    return '\n      '.join(items)


def primary_source():
    source = SOURCES['tower']
    return (f'<div><dt>一次資料 · 見学ツアーの主催者</dt><dd><a href="{source["url"]}">'
            f'{escape(source["title"])}</a>（2026年12月26日参照）</dd></div>')


def tools(key):
    if key not in NOTES:
        return ''
    note = NOTES[key]
    points, notes = [], []
    for n, (anchor, text) in enumerate(note['points'], 1):
        points.append(f'<li>{escape(text)}<a class="cite-ref" id="fn-{n}" href="#ref-{n}" aria-label="出典 {n}">[{n}]</a></li>')
        official = primary_source() if key == 'tot' and anchor == 'conflict' else ''
        official += citations(note.get('citations', {}).get(anchor, []))
        article_links = f'<a href="#{anchor}">BGS Chronicles · 該当章へ</a>'
        if key == 'tot' and anchor == 'conflict':
            article_links = ('<a href="#prologue">1912年の見学開始</a>・'
                             '<a href="#conflict">見学用エレベーターと公園のベンチ</a>')
        if key == 'ss-columbia' and anchor == 'design':
            article_links = ('<a href="#design">船名と金色の線</a>・'
                             '<a href="#liners">三本の煙突</a>')
        notes.append(f'<li id="ref-{n}" tabindex="-1"><dl class="cite-dl"><div><dt>対応する記述</dt><dd>{escape(text)}</dd></div>'
                     f'<div><dt>掲載記事（二次資料）</dt><dd>{article_links}</dd></div>'
                     f'{official}<div><dt>記事との照合日</dt><dd>{article_checked(note)}</dd></div></dl><div class="cite-dialog-footer"><a href="archives.html#book-{key}">資料室</a>'
                     f'<a href="#fn-{n}">要点へ戻る ↑</a></div></li>')
    checks = ''.join(f'<li class="bgs-check-item"><label><input type="checkbox" value="{uid}"><span>'
                     f'<span class="bgs-check-cat">{cat}</span><span class="bgs-check-title">{title}</span>'
                     f'<span class="bgs-check-meta">{place}</span></span></label></li>'
                     for uid, cat, title, place in note['checks'])
    return f"""<section class="bgs-tools-wrap" aria-label="記事の要点と現地発見">
  <details class="bgs-tool-box"><summary>3分で読むBGS</summary>
    <div class="bgs-tool-body"><p class="bgs-tool-era">{note['era']}</p><ul>{''.join(points)}</ul>
    <details class="citation-sources"><summary>要点の出典</summary><ol>{''.join(notes)}</ol></details>
    <div class="bgs-tool-links"><a href="timeline.html?track=fictional">年表</a><a href="connections.html#{note['record']}">相関図</a><a href="archives.html#book-{key}">参考文献</a></div></div>
  </details>
  <details class="bgs-tool-box"><summary><span><span class="field-note-label" lang="en">Field Note</span> 現地発見</span><span class="bgs-tool-badge" aria-live="polite"></span></summary>
    <div class="bgs-tool-body"><ul class="bgs-check-list">{checks}</ul>
    <div class="bgs-check-foot" hidden><span>このブラウザーに保存します。</span><button class="bgs-check-reset" type="button">チェックをすべて解除</button></div></div>
  </details>
{CITATION_SCRIPT}
</section>
<script src="article-tools.js" defer></script>
"""
