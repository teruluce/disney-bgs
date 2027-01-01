"""Build the research index from the existing manifest, article notes and checked relations."""
from datetime import date
from html import escape, unescape
import json
import re
from urllib.parse import urlsplit

from build_archive import ROOT, load_order

KINDS = ('人物', '組織', '施設', '船舶', '出来事', '資料・品物', '動物')
PARKS = {'tdl': '東京ディズニーランド', 'tds': '東京ディズニーシー',
         'dlr': 'カリフォルニア ディズニーランド・リゾート',
         'hk': '香港ディズニーランド', 'wdw': 'ウォルト・ディズニー・ワールド'}
GROUPS = {**PARKS, 'history': '世界のパーク'}


def bibliography(html, *, linked=False):
    """Preserve the wording and order of each article's numbered source lists."""
    note = re.search(r'<details\b[^>]*class="source-note"[^>]*>(.*?)</details>', html, re.S)
    if not note:
        return []
    items = re.findall(r'<li\b[^>]*>(.*?)</li>', note[1], re.S)
    if not items or 'id="sources"' not in note[0]:
        raise ValueError('Expected numbered references and a sources anchor')
    def plain(fragment):
        return unescape(re.sub('<[^>]+>', '', fragment))

    if not linked:
        return [plain(item).strip() for item in items]
    rendered = []
    anchor = re.compile(r'<a\s+href="([^"]+)"[^>]*>(.*?)</a>', re.S)
    for item in items:
        parts = []
        end = 0
        for match in anchor.finditer(item):
            url = unescape(match[1])
            if not url.startswith('https://') or not urlsplit(url).hostname:
                continue
            parts.append(escape(plain(item[end:match.start()])))
            parts.append(f'<a href="{escape(url)}" rel="noreferrer">{escape(plain(match[2]))}</a>')
            end = match.end()
        parts.append(escape(plain(item[end:])))
        rendered.append(''.join(parts).strip())
    return rendered


def article_index():
    articles = {}
    for group in load_order(ROOT / 'archive-order.json'):
        for i, article in enumerate(group['articles'], 1):
            html = (ROOT / article['url']).read_text(encoding='utf-8')
            key = article['id'].removesuffix('-card')
            articles[key] = dict(article, number=f'{group["prefix"]}{i:02d}', park=group['category'],
                                 references=bibliography(html), anchors=set(re.findall(r'\bid="([^"]+)"', html)))
    return articles


def unique(pairs):
    obj = dict(pairs)
    if len(obj) != len(pairs):
        raise ValueError('Duplicate research key')
    return obj


def validate(data, articles):
    date.fromisoformat(data['checked'])
    records, sources = data['records'], data['sources']
    for key in [*records, *sources]:
        if not re.fullmatch('[a-z][a-z0-9-]*', key):
            raise ValueError(f'Invalid ID: {key}')
    for key, source in sources.items():
        if 'checked' in source:
            date.fromisoformat(source['checked'])
        url = urlsplit(source['url'])
        if url.scheme != 'https' or not url.hostname or not source['title'].strip():
            raise ValueError(f'Invalid reference: {key}')
    for key, record in records.items():
        if not all(record[field].strip() for field in ('name', 'short', 'note')):
            raise ValueError(f'Missing record text: {key}')
        if record['kind'] not in KINDS or not record['parks'] or set(record['parks']) - PARKS.keys():
            raise ValueError(f'Invalid classification: {key}')
        if not record['articles']:
            raise ValueError(f'No article: {key}')
        for link in record['articles']:
            article, _, anchor = link.partition('#')
            if article not in articles or anchor not in articles[article]['anchors']:
                raise ValueError(f'Unknown article or chapter: {link}')
    pairs = set()
    connected = set()
    for edge in data['relations']:
        pair = frozenset((edge['from'], edge['to']))
        if len(pair) != 2 or pair - records.keys() or pair in pairs:
            raise ValueError(f'Invalid relation: {pair}')
        if not edge['sources'] or set(edge['sources']) - sources.keys() or not edge['text'].strip():
            raise ValueError(f'Missing explanation or evidence: {pair}')
        pairs.add(pair)
        connected.update(pair)
    if records.keys() - connected:
        raise ValueError('Record without a documented relation')


def load():
    articles = article_index()
    data = json.loads((ROOT / 'research.json').read_text(encoding='utf-8'), object_pairs_hook=unique)
    validate(data, articles)
    return data, articles
