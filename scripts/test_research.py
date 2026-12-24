import unittest

from research_data import bibliography, load, validate


class ResearchTests(unittest.TestCase):
    def setUp(self):
        self.data, self.articles = load()

    def test_unconfirmed_and_grouped_notes(self):
        self.assertEqual(bibliography('<main><li>本文</li></main>'), [])
        self.assertEqual(bibliography('<details class="source-note" id="sources">'
                                      '<ol><li><cite>A &amp; B</cite></li></ol>'
                                      '<ol><li>C</li></ol></details>'), ['A & B', 'C'])

    def test_relation_needs_evidence(self):
        self.data['relations'][0]['sources'] = []
        with self.assertRaises(ValueError):
            validate(self.data, self.articles)

    def test_duplicate_relation(self):
        edge = self.data['relations'][0]
        self.data['relations'].append({**edge, 'from': edge['to'], 'to': edge['from']})
        with self.assertRaises(ValueError):
            validate(self.data, self.articles)

    def test_bad_chapter(self):
        self.data['records']['sea']['articles'] = ['sea#unknown']
        with self.assertRaises(ValueError):
            validate(self.data, self.articles)

    def test_unsafe_link(self):
        self.data['sources']['society']['url'] = 'javascript:alert(1)'
        with self.assertRaises(ValueError):
            validate(self.data, self.articles)
