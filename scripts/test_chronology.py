import json
import re
import unittest

from build_archive import ROOT, BASE_URL, CARD
from chronology import load_events, TRACKS, STATUS
from reader_tools import NOTES, SOURCES, recent, reference_list
from research_data import load


class IndexTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        data, cls.articles = load()
        cls.records = data['records']
        cls.events = load_events(cls.articles, cls.records)

    def test_public_data(self):
        self.assertEqual(set(TRACKS), {e['track'] for e in self.events})
        self.assertEqual(set(STATUS), {e['status'] for e in self.events if 'status' in e})
        for path in ('timeline-data.json', 'field-notes-data.json', 'llms.txt', 'site-meta.json'):
            self.assertNotRegex((ROOT / path).read_text(), r'isSample|試作|src-sample|localhost|example\.com')
        for key, note in NOTES.items():
            self.assertIn(note['record'], self.records)
            for anchor, text in note['points']:
                self.assertIn(anchor, self.articles[key]['anchors'])
            self.assertEqual(len(note['checks']), len({c[0] for c in note['checks']}))

    def test_references(self):
        for name in ('timeline', 'changes'):
            html = (ROOT / (name + '.html')).read_text()
            for e in self.events:
                included = name == 'timeline' or 'status' in e
                for prefix in ('', 'ref-', 'fn-'):
                    self.assertEqual(html.count(f'id="{prefix}{e["id"]}"'), int(included))
                if included:
                    uid = e['id']
                    footnote = re.search(rf'id="fn-{uid}" class="cite-ref" href="#ref-{uid}" aria-label="出典 (\d+)">\[(\d+)\]', html)
                    self.assertIsNotNone(footnote, uid)
                    self.assertEqual(footnote[1], footnote[2])
                    self.assertIn(f'id="ref-{uid}" tabindex="-1" value="{footnote[1]}"', html)
                    self.assertIn(f'href="#fn-{uid}"', html)
                    self.assertIn(f'href="{e["href"]}"', html)
                    self.assertIn(f'href="archives.html#book-{e["key"]}"', html)
        for track in TRACKS:
            years = [e['date'][:4] for e in self.events if e['track'] == track]
            self.assertEqual(years, sorted(years))

    def test_sea_references(self):
        note = NOTES['sea']
        article = (ROOT / 'bgs-sea.html').read_text()
        archive = (ROOT / 'archives.html').read_text()
        bibliography = reference_list('sea')
        self.assertTrue(bibliography)
        self.assertIn(bibliography, article)
        self.assertIn(bibliography, archive)
        urls = [SOURCES[key]['url'] for key in note['references']]
        self.assertEqual(len(urls), len(set(urls)))
        self.assertEqual(set(note['citations']), {a for a, _ in note['points']})
        for i, (anchor, _) in enumerate(note['points'], 1):
            footnote = article.split(f'id="ref-{i}"')[1].split('</li>')[0]
            self.assertIn(f'href="#{anchor}"', footnote)
            self.assertTrue(note['citations'][anchor])
            for key in note['citations'][anchor]:
                self.assertIn(key, note['references'])
                self.assertIn(SOURCES[key]['url'], footnote)

    def test_sea_chronology(self):
        sea = {e['id']: e for e in self.events if e['key'] == 'sea'}
        article = (ROOT / 'bgs-sea.html').read_text()
        self.assertEqual(sea['fic-1538']['date'], '1538年8月12日')
        self.assertEqual(sea['fic-1938-nile']['park'], 'dlr')
        self.assertEqual(sea['fic-1938-nile']['record'], 'sea')
        self.assertEqual(sea['chg-2026-hazel']['track'], 'facilities')
        self.assertEqual(sea['chg-2026-notebook']['type'], '公式発表')
        for uid, event in sea.items():
            self.assertTrue(event.get('sources'), uid)
            self.assertTrue(set(event['sources']) <= NOTES['sea']['references'].keys(), uid)
            if uid.startswith(('fic-', 'paddle-')):
                self.assertEqual(event['track'], 'fictional')
                anchor = event['chapter'].split('#')[1]
                chapter = article.split(f'id="{anchor}"')[1].split('</section>')[0]
                self.assertIn(event['date'], chapter, uid)
        self.assertEqual({e['date'] for uid, e in sea.items() if uid.startswith('paddle-')},
                         set(re.findall(r'<td>([0-9]{4}年)</td>', article.split('id="paddles"')[1].split('</section>')[0])))

    def test_index_and_new(self):
        self.assertTrue(recent('2026-11-25', '2026-12-25'))
        self.assertFalse(recent('2026-11-25', '2026-12-26'))
        self.assertFalse(recent('2026-12-27', '2026-12-26'))
        meta = json.loads((ROOT / 'site-meta.json').read_text())
        llms = (ROOT / 'llms.txt').read_text()
        cards = {m[1]:m[0] for m in CARD.finditer((ROOT / 'index.html').read_text())}
        self.assertEqual(list(cards), [a['href'] for a in meta['articles']])
        for a in meta['articles']:
            self.assertEqual(llms.count(BASE_URL + a['href'] + ')'), 1)
            self.assertEqual(cards[a['href']].count('class="badge-new"'), int(recent(a['updated'], meta['checkedDate'])))
