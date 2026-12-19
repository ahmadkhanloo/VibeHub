import unittest
from check import evaluate

class CardTests(unittest.TestCase):
    def test_follow_but_lose(self):
        self.assertEqual(evaluate("R", "R", "L", "valid"), (True, False))

    def test_win_without_following(self):
        self.assertEqual(evaluate("L", "R", "L", "valid"), (False, True))

    def test_timeout(self):
        self.assertEqual(evaluate("", "R", "L", "timeout"), (None, None))
