"""Typeset the illustrated plate. Coordinates are in an 1800 x 1570 view box."""
from html import escape

# Keep the original plate intact below the additional expedition records.
TOP = 440
HEIGHT = 1130 + TOP
POSITIONS = {
    'jewel': (145, -155), 'hazel': (365, -215), 'timeskipper': (215, -365),
    'hideaway': (605, -285), 'aya': (855, -365), 'treehouse': (1430, -370),
    'lens': (1110, -310), 'alberta': (1605, -155), 'falls': (1630, 30),
    'kon': (850, -165), 'nile': (1070, -110), 'moss': (1330, -80),
    'journal': (1155, -225), 'sam': (1400, -240),
    'magellans': (465, 42), 'globe': (152, 38),
    'sea': (870, 505), 'fortress': (473, 196), 'galleon': (175, 230),
    'falco': (1170, 329), 'museum': (1190, 120), 'exhibition': (885, 80),
    'aletta': (1550, 353), 'fly': (1540, 163), 'mystic': (514, 409),
    'manor': (185, 383), 'portrait': (486, 552), 'captain': (175, 540),
    'idol': (220, 690), 'hightower': (615, 743), 'hotel': (145, 875),
    'disappearance': (490, 925), 'preserve': (473, 1057), 'tour': (130, 1057),
    'endicott': (950, 837), 'steamship': (1145, 956), 'columbia': (1480, 974),
    'ad': (1320, 804), 'press': (860, 1045), 'canteen': (1255, 515),
    'room': (1130, 664), 'fez': (905, 725), 'navigation': (1390, 665),
    'cruise': (1626, 536), 'station': (1615, 745), 'port': (780, 185),
}
PHOTOS = {
    'fortress': ('sea-fortress-og.jpg', 'Fortress'),
    'museum': ('soarin-interior-display-640.jpg', 'Flight Museum'),
    'hotel': ('tot-exterior-archive-800.jpg', 'Hotel Hightower'),
    'columbia': ('columbia-harbor-640.webp', 'S.S. Columbia'),
    'cruise': ('jungle-cruise-archive-800.jpg', 'Jungle Cruise'),
}
CAPTIONS = {
    'falco': 'Camellia Falco', 'mystic': 'Lord Henry Mystic',
    'hightower': 'Harrison Hightower III', 'endicott': 'Cornelius Endicott III',
    'disappearance': '1899. 12. 31', 'sea': '探険家・冒険家学会',
}
BENDS = {('hightower', 'hazel'): .27, ('hightower', 'jewel'): .63,
         ('sea', 'hazel'): .2, ('sea', 'kon'): .43,
         ('lens', 'alberta'): -.59, ('sam', 'journal'): -.25,
         ('alberta', 'canteen'): -.72, ('falls', 'navigation'): .09,
         ('mystic', 'hightower'): -.83, ('sea', 'canteen'): -.18,
         ('sea', 'mystic'): .15, ('sea', 'falco'): -.16}


def chart(data):
    lines, nodes = [], []
    for i, edge in enumerate(data['relations']):
        a, b = edge['from'], edge['to']
        x, y = POSITIONS[a]
        u, v = POSITIONS[b]
        bend = BENDS.get((a, b), .105 if i % 2 else -.105)
        cx = (x + u) / 2 - (v - y) * bend
        cy = (y + v) / 2 + (u - x) * bend
        label_x = (x + u + 2 * cx) / 4
        label_y = (y + v + 2 * cy) / 4
        lines.append(f'''<g data-pair="{a} {b}">
  <path d="M{x} {y} Q{cx:.1f} {cy:.1f} {u} {v}"/>
  <text x="{label_x:.1f}" y="{label_y:.1f}">{escape(edge['label'])}</text>
</g>''')
    for key, record in data['records'].items():
        x, y = POSITIONS[key]
        caption = CAPTIONS.get(key, '')
        body = escape(record['short'])
        style = 'person' if record['kind'] == '人物' else key
        if key in PHOTOS:
            path, caption = PHOTOS[key]
            style = 'photo'
            body = f'<img src="{path}" width="200" height="123" alt="">'
        if caption:
            body += f'<small>{escape(caption)}</small>'
        nodes.append(f'''<a href="#{key}" class="{style}" aria-label="{escape(record['name'])}"
  style="left:{x/18:.3f}%;top:{(y + TOP) * 100 / HEIGHT:.3f}%">{body}</a>''')
    return (f'<svg viewBox="0 {-TOP} 1800 {HEIGHT}" aria-hidden="true">' +
            '\n'.join(lines) + '</svg>\n' + '\n'.join(nodes))
