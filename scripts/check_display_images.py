"""Validate display candidates and responsive preloads without runtime dependencies."""
from html.parser import HTMLParser
from pathlib import Path
import json

ROOT = Path(__file__).resolve().parents[1]

class Images(HTMLParser):
    def __init__(self):
        super().__init__()
        self.images = []
        self.preloads = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == 'img':
            self.images.append(attrs)
        if tag == 'link' and attrs.get('rel') == 'preload' and attrs.get('as') == 'image':
            self.preloads.append(attrs)


def main():
    manifest = json.loads((ROOT / 'scripts/display-images.json').read_text())
    for name, spec in manifest.items():
        assert (ROOT / name).is_file(), name
        assert (ROOT / spec['source']).is_file(), spec['source']
        assert spec['width'] in (640, 800, 1000, 1200), name
    count = 0
    for page in ROOT.glob('*.html'):
        parser = Images()
        parser.feed(page.read_text())
        for img in parser.images:
            assert not (img.get('loading') == 'lazy' and img.get('fetchpriority') == 'high'), page
            if img.get('sizes', '').startswith('auto,'):
                assert img.get('width') and img.get('height'), (page, 'auto sizes requires intrinsic dimensions')
            if 'srcset' not in img:
                continue
            widths = []
            for candidate in img['srcset'].split(','):
                name, width = candidate.strip().rsplit(None, 1)
                assert (ROOT / name).is_file(), (page, name)
                assert width.endswith('w'), (page, width)
                widths.append(int(width[:-1]))
            assert widths == sorted(set(widths)), (page, widths)
            assert img.get('sizes'), page
            count += 1
        for preload in parser.preloads:
            matches = [i for i in parser.images if i['src'] == preload.get('href')]
            assert len(matches) == 1, page
            img = matches[0]
            if img.get('srcset'):
                assert preload.get('imagesrcset') == img['srcset'], page
                assert preload.get('imagesizes') == img['sizes'], page
    print(f'Display images: {len(manifest)} variants, {count} responsive images; preloads match.')

if __name__ == '__main__':
    main()
