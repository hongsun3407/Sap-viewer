"""계산 엔진 테스트."""

import math
import unittest

from calculator.engine import CalculatorError, evaluate, format_number


class EvaluateTest(unittest.TestCase):
    def test_operator_precedence(self):
        self.assertEqual(evaluate("1+2*3"), 7)
        self.assertEqual(evaluate("(1+2)*3"), 9)

    def test_division_returns_float(self):
        self.assertEqual(evaluate("10/4"), 2.5)

    def test_ui_symbols_are_normalized(self):
        self.assertEqual(evaluate("6×7"), 42)
        self.assertEqual(evaluate("84÷2"), 42)
        self.assertEqual(evaluate("5−3"), 2)
        self.assertEqual(evaluate("2^10"), 1024)

    def test_percent_is_a_hundredth(self):
        self.assertEqual(evaluate("50%"), 0.5)
        self.assertEqual(evaluate("200*15%"), 30)

    def test_implicit_multiplication(self):
        self.assertAlmostEqual(evaluate("2π"), 2 * math.pi)
        self.assertEqual(evaluate("3(4+5)"), 27)

    def test_functions_and_constants(self):
        self.assertEqual(evaluate("√(16)"), 4)
        self.assertEqual(evaluate("abs(-3)"), 3)
        self.assertAlmostEqual(evaluate("ln(e)"), 1)

    def test_unary_minus(self):
        self.assertEqual(evaluate("-5+2"), -3)
        self.assertEqual(evaluate("1/(-4)"), -0.25)

    def test_division_by_zero(self):
        with self.assertRaises(CalculatorError):
            evaluate("1/0")

    def test_rejects_empty_and_invalid_expressions(self):
        for expression in ["", "   ", "1+", "((1+2)", "1 2"]:
            with self.subTest(expression=expression):
                with self.assertRaises(CalculatorError):
                    evaluate(expression)

    def test_rejects_arbitrary_python_code(self):
        for expression in ['__import__("os").system("ls")', "open('x')",
                           "[1,2][0]", "lambda: 1", "True"]:
            with self.subTest(expression=expression):
                with self.assertRaises(CalculatorError):
                    evaluate(expression)

    def test_rejects_resource_heavy_expressions(self):
        with self.assertRaises(CalculatorError):
            evaluate("9**9**9")
        with self.assertRaises(CalculatorError):
            evaluate("1+" * 150 + "1")


class FormatNumberTest(unittest.TestCase):
    def test_integers_lose_the_trailing_zero(self):
        self.assertEqual(format_number(4.0), "4")
        self.assertEqual(format_number(-12), "-12")

    def test_floating_point_noise_is_hidden(self):
        self.assertEqual(format_number(evaluate("0.1+0.2")), "0.3")

    def test_large_numbers_use_scientific_notation(self):
        self.assertEqual(format_number(1.5e20), "1.5e+20")


if __name__ == "__main__":
    unittest.main()
