"""수식 문자열을 안전하게 계산하는 엔진.

`eval()` 대신 `ast` 모듈로 파싱한 뒤 허용된 노드만 직접 계산하므로
사용자가 입력한 임의의 파이썬 코드가 실행되지 않는다.
"""

from __future__ import annotations

import ast
import math
import operator
import re

MAX_EXPRESSION_LENGTH = 200
MAX_NODES = 200
MAX_EXPONENT = 1000

#: 계산 결과를 화면에 표시할 때 사용하는 유효 자릿수.
DISPLAY_PRECISION = 12


class CalculatorError(Exception):
    """계산할 수 없는 수식일 때 발생한다."""


_BIN_OPS = {
    ast.Add: operator.add,
    ast.Sub: operator.sub,
    ast.Mult: operator.mul,
    ast.Div: operator.truediv,
    ast.FloorDiv: operator.floordiv,
    ast.Mod: operator.mod,
    ast.Pow: operator.pow,
}

_UNARY_OPS = {
    ast.UAdd: operator.pos,
    ast.USub: operator.neg,
}

_FUNCTIONS = {
    "abs": abs,
    "round": round,
    "sqrt": math.sqrt,
    "log": math.log10,
    "ln": math.log,
    "exp": math.exp,
    "sin": math.sin,
    "cos": math.cos,
    "tan": math.tan,
    "floor": math.floor,
    "ceil": math.ceil,
}

_CONSTANTS = {
    "pi": math.pi,
    "e": math.e,
}

_SYMBOL_REPLACEMENTS = {
    "×": "*",
    "÷": "/",
    "−": "-",
    "–": "-",
    "π": "pi",
    "√": "sqrt",
    "^": "**",
}

# 숫자나 닫는 괄호 뒤의 % 는 "백분율"로 해석한다. (예: 15% -> 15/100)
_PERCENT_RE = re.compile(r"(?<=[\d.)])\s*%")
# 생략된 곱셈 기호를 복원한다. (예: 2pi -> 2*pi, 3(4+5) -> 3*(4+5))
_IMPLICIT_MUL_RE = re.compile(r"(?<=[\d.)])\s*(?=[(a-zA-Z])")


def normalize(expression: str) -> str:
    """UI에서 쓰는 기호를 파이썬 문법으로 바꾼다."""
    text = expression.strip()
    for symbol, replacement in _SYMBOL_REPLACEMENTS.items():
        text = text.replace(symbol, replacement)
    text = _PERCENT_RE.sub("/100", text)
    text = _IMPLICIT_MUL_RE.sub("*", text)
    return text


def evaluate(expression: str) -> float:
    """수식을 계산해 숫자를 돌려준다.

    계산할 수 없으면 :class:`CalculatorError` 를 발생시킨다.
    """
    if len(expression) > MAX_EXPRESSION_LENGTH:
        raise CalculatorError("수식이 너무 깁니다")

    text = normalize(expression)
    if not text:
        raise CalculatorError("수식이 비어 있습니다")

    try:
        tree = ast.parse(text, mode="eval")
    except SyntaxError as exc:
        raise CalculatorError("잘못된 수식입니다") from exc

    if sum(1 for _ in ast.walk(tree)) > MAX_NODES:
        raise CalculatorError("수식이 너무 복잡합니다")

    value = _eval_node(tree.body)
    if isinstance(value, complex):
        raise CalculatorError("실수 범위를 벗어났습니다")
    if math.isnan(value) or math.isinf(value):
        raise CalculatorError("계산 결과가 너무 큽니다")
    return value


def _eval_node(node: ast.AST) -> float:
    if isinstance(node, ast.Constant):
        if isinstance(node.value, bool) or not isinstance(node.value, (int, float)):
            raise CalculatorError("숫자만 사용할 수 있습니다")
        return node.value

    if isinstance(node, ast.BinOp):
        op = _BIN_OPS.get(type(node.op))
        if op is None:
            raise CalculatorError("지원하지 않는 연산자입니다")
        left = _eval_node(node.left)
        right = _eval_node(node.right)
        if isinstance(node.op, ast.Pow) and abs(right) > MAX_EXPONENT:
            raise CalculatorError("지수가 너무 큽니다")
        try:
            return op(left, right)
        except ZeroDivisionError as exc:
            raise CalculatorError("0으로 나눌 수 없습니다") from exc
        except (OverflowError, ValueError) as exc:
            raise CalculatorError("계산할 수 없습니다") from exc

    if isinstance(node, ast.UnaryOp):
        op = _UNARY_OPS.get(type(node.op))
        if op is None:
            raise CalculatorError("지원하지 않는 연산자입니다")
        return op(_eval_node(node.operand))

    if isinstance(node, ast.Name):
        if node.id not in _CONSTANTS:
            raise CalculatorError(f"알 수 없는 이름입니다: {node.id}")
        return _CONSTANTS[node.id]

    if isinstance(node, ast.Call):
        if not isinstance(node.func, ast.Name) or node.func.id not in _FUNCTIONS:
            raise CalculatorError("지원하지 않는 함수입니다")
        if node.keywords:
            raise CalculatorError("함수 인자 이름은 쓸 수 없습니다")
        args = [_eval_node(arg) for arg in node.args]
        try:
            return _FUNCTIONS[node.func.id](*args)
        except (ValueError, TypeError, OverflowError, ZeroDivisionError) as exc:
            raise CalculatorError("함수를 계산할 수 없습니다") from exc

    raise CalculatorError("잘못된 수식입니다")


def format_number(value: float) -> str:
    """부동소수점 오차를 감춘 표시용 문자열을 만든다."""
    if value == int(value) and abs(value) < 1e16:
        return str(int(value))

    text = f"{value:.{DISPLAY_PRECISION}g}"
    if "e" in text:
        return text
    if "." in text:
        text = text.rstrip("0").rstrip(".")
    return text or "0"
