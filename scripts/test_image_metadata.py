import unittest

from check_image_metadata import check_image


class ImageMetadataTests(unittest.TestCase):
    def test_jpeg(self):
        for code in (0xE1, 0xED, 0xFE):
            data = b"\xff\xd8\xff" + bytes([code]) + b"\x00\x05abc\xff\xd9"
            self.assertTrue(check_image(".jpeg", data))
        self.assertIsNone(check_image(".jpg", b"\xff\xd8\xff\xe2\x00\x04\xff\xe1\xff\xd9"))
        self.assertTrue(check_image(".jpg", b"\xff\xd8\xff\xe1\x00\x00"))

    def test_png(self):
        for tag in (b"eXIf", b"iTXt", b"tEXt", b"zTXt"):
            data = b"\x89PNG\r\n\x1a\n" + bytes(4) + tag + bytes(4)
            self.assertTrue(check_image(".png", data))

    def test_webp_padding(self):
        data = b"RIFF" + bytes(4) + b"WEBPICCP\x01\0\0\0x\0"
        self.assertIsNone(check_image(".webp", data))
        for tag in (b"EXIF", b"XMP "):
            self.assertTrue(check_image(".webp", data + tag + bytes(4)))

    def test_svg(self):
        self.assertTrue(check_image(".svg", b"<svg><rdf:RDF/></svg>"))
        self.assertIsNone(check_image(".svg", b"<svg><title>Map</title></svg>"))
