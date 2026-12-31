"""Check tracked images without printing metadata values or decoding pixels."""
from hashlib import sha256
from pathlib import Path
import re
import subprocess

ROOT = Path(__file__).resolve().parents[1]
FORMATS = {".jpg", ".jpeg", ".png", ".webp", ".svg"}
# Reviewed XMP packet with editing credit and digital source type only.
CREDIT_XMP = "c8522d55b0d7fef0676bfdeb3365c6194a23cbc30157f499399742d89818d85d"


def check_jpeg(data):
    if not data.startswith(b"\xff\xd8"):
        return "invalid JPEG"
    pos = 2
    # Entropy-coded FF bytes are escaped with 00. Skip restart markers and
    # respect segment lengths so ICC data cannot be mistaken for metadata.
    marker = re.compile(rb"\xff[\x01-\xfe]")
    while match := marker.search(data, pos):
        code = data[match.start() + 1]
        pos = match.end()
        if code == 0xD9:
            return None if pos == len(data) else "trailing JPEG data"
        if 0xD0 <= code <= 0xD7 or code == 1:
            continue
        size = int.from_bytes(data[pos:pos + 2], "big")
        if size < 2 or pos + size > len(data):
            return "invalid JPEG segment"
        if code == 0xE1:
            if sha256(data[pos + 2:pos + size]).hexdigest() != CREDIT_XMP:
                return "APP1 (EXIF/XMP)"
        if code in (0xED, 0xFE):
            return "APP13 (IPTC) or comment"
        pos += size
    return "missing JPEG end"


def check_image(ext, data):
    if ext in (".jpg", ".jpeg"):
        return check_jpeg(data)
    if ext == ".svg":
        if re.search(rb"<(?:[\w.-]+:)?(?:metadata|RDF|xmpmeta)\b", data, re.I):
            return "SVG metadata"
        return None
    png = ext == ".png"
    if png and not data.startswith(b"\x89PNG\r\n\x1a\n"):
        return "invalid PNG"
    if not png and (data[:4] != b"RIFF" or data[8:12] != b"WEBP"):
        return "invalid WebP"
    pos = 8 if png else 12
    while pos < len(data):
        if pos + 8 > len(data):
            return "invalid chunk"
        a, b = data[pos:pos + 4], data[pos + 4:pos + 8]
        tag = b if png else a
        if tag in (b"eXIf", b"tEXt", b"zTXt", b"iTXt", b"EXIF", b"XMP ", b"IPTC"):
            return "EXIF, IPTC or text/XMP chunk"
        size = int.from_bytes(a, "big") if png else int.from_bytes(b, "little")
        pos += 8 + size + (4 if png else size % 2)
    return None if pos == len(data) else "invalid chunk length"


def main():
    paths = subprocess.check_output(["git", "ls-files", "-z"], cwd=ROOT).split(b"\0")
    checked = failed = 0
    for name in paths:
        path = Path(name.decode())
        ext = path.suffix.lower()
        if ext not in FORMATS:
            continue
        checked += 1
        if issue := check_image(ext, (ROOT / path).read_bytes()):
            print(f"{path}: {issue}")
            failed += 1
    print(f"Image metadata: {checked} checked, {failed} need review.")
    return int(bool(failed) or not checked)


if __name__ == "__main__":
    raise SystemExit(main())
