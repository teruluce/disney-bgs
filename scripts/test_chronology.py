import json
import re
import unittest

from build_archive import ROOT, BASE_URL, CARD
from chronology import load_events, TRACKS, STATUS
from reader_tools import NOTES, recent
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
