import unittest

from app.admin_safety import csv_cell, same_origin


class BoundaryTests(unittest.TestCase):
    def test_csv(self):
        for value in ("=1+1", "  +1", "-1", "\t123", "\n@name", "\ufeff  =1", "＠item"):
            self.assertEqual(csv_cell(value), "'" + value)
        self.assertEqual(csv_cell("Фирӯза"), "Фирӯза")

    def test_origins(self):
        base = "https://example.org/"
        self.assertTrue(same_origin("https://example.org", base))
        for origin in (None, "null", "http://example.org", "https://example.org:99",
                       "https://other.example.org", "https://example.org.invalid",
                       "https://example.org:bad", "https://["):
            self.assertFalse(same_origin(origin, base))
