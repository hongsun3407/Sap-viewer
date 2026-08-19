"""tkinter 로 만든 계산기 UI."""

from __future__ import annotations

import re
import tkinter as tk
from tkinter import font as tkfont

from .engine import CalculatorError, evaluate, format_number

COLORS = {
    "bg": "#1e1f26",
    "display_bg": "#15161c",
    "display_fg": "#f5f6fa",
    "preview_fg": "#8a8f9e",
    "error_fg": "#ff6b6b",
    "digit_bg": "#2c2e38",
    "digit_active": "#3a3d4a",
    "function_bg": "#3a3d4a",
    "function_active": "#494d5d",
    "operator_bg": "#f5a524",
    "operator_active": "#ffb84d",
    "equal_bg": "#2f9e6e",
    "equal_active": "#3bbd85",
    "button_fg": "#f5f6fa",
    "history_fg": "#a9aebc",
}

# (표시 문자, 버튼 종류, 눌렀을 때 보낼 명령)
BUTTON_ROWS = [
    [("C", "function", "clear"), ("( )", "function", "paren"),
     ("%", "function", "%"), ("⌫", "function", "backspace")],
    [("√", "function", "sqrt("), ("x²", "function", "^2"),
     ("1/x", "function", "reciprocal"), ("÷", "operator", "/")],
    [("7", "digit", "7"), ("8", "digit", "8"), ("9", "digit", "9"),
     ("×", "operator", "*")],
    [("4", "digit", "4"), ("5", "digit", "5"), ("6", "digit", "6"),
     ("−", "operator", "-")],
    [("1", "digit", "1"), ("2", "digit", "2"), ("3", "digit", "3"),
     ("+", "operator", "+")],
    [("±", "function", "negate"), ("0", "digit", "0"), (".", "digit", "."),
     ("=", "equal", "equals")],
]

STYLE_BY_KIND = {
    "digit": (COLORS["digit_bg"], COLORS["digit_active"]),
    "function": (COLORS["function_bg"], COLORS["function_active"]),
    "operator": (COLORS["operator_bg"], COLORS["operator_active"]),
    "equal": (COLORS["equal_bg"], COLORS["equal_active"]),
}

HISTORY_LIMIT = 20

# 수식 끝에 붙은 숫자 / 이미 부호가 바뀐 숫자. (± 버튼에서 사용)
_TRAILING_NUMBER_RE = re.compile(r"\d*\.?\d+$")
_TRAILING_NEGATIVE_RE = re.compile(r"\(-(\d*\.?\d+)\)$")


class CalculatorApp(tk.Frame):
    """수식 입력줄, 버튼판, 계산 기록으로 이루어진 계산기 화면."""

    def __init__(self, master: tk.Misc) -> None:
        super().__init__(master, bg=COLORS["bg"], padx=12, pady=12)
        self.expression = ""
        self.history: list[str] = []
        self._just_evaluated = False
        self._error = ""

        self.expression_var = tk.StringVar(value="0")
        self.preview_var = tk.StringVar(value="")
        self.history_var = tk.StringVar(value="")

        self._build_display()
        self._build_buttons()
        self._build_history()
        self._bind_keys()

        self.columnconfigure(0, weight=1)
        self.rowconfigure(1, weight=1)

    # ------------------------------------------------------------------ UI
    def _build_display(self) -> None:
        display = tk.Frame(self, bg=COLORS["display_bg"], padx=14, pady=12)
        display.grid(row=0, column=0, sticky="nsew", pady=(0, 10))
        display.columnconfigure(0, weight=1)

        tk.Label(
            display,
            textvariable=self.expression_var,
            font=tkfont.Font(family="Helvetica", size=28, weight="bold"),
            bg=COLORS["display_bg"],
            fg=COLORS["display_fg"],
            anchor="e",
        ).grid(row=0, column=0, sticky="ew")

        self.preview_label = tk.Label(
            display,
            textvariable=self.preview_var,
            font=tkfont.Font(family="Helvetica", size=14),
            bg=COLORS["display_bg"],
            fg=COLORS["preview_fg"],
            anchor="e",
        )
        self.preview_label.grid(row=1, column=0, sticky="ew", pady=(6, 0))

    def _build_buttons(self) -> None:
        pad = tk.Frame(self, bg=COLORS["bg"])
        pad.grid(row=1, column=0, sticky="nsew")

        button_font = tkfont.Font(family="Helvetica", size=16, weight="bold")
        for column in range(4):
            pad.columnconfigure(column, weight=1, uniform="col")
        for row in range(len(BUTTON_ROWS)):
            pad.rowconfigure(row, weight=1, uniform="row")

        for row, definitions in enumerate(BUTTON_ROWS):
            for column, (label, kind, command) in enumerate(definitions):
                background, active = STYLE_BY_KIND[kind]
                tk.Button(
                    pad,
                    text=label,
                    font=button_font,
                    bg=background,
                    fg=COLORS["button_fg"],
                    activebackground=active,
                    activeforeground=COLORS["button_fg"],
                    relief="flat",
                    borderwidth=0,
                    highlightthickness=0,
                    takefocus=False,
                    command=lambda token=command: self.press(token),
                ).grid(row=row, column=column, sticky="nsew", padx=3, pady=3,
                       ipady=8)

    def _build_history(self) -> None:
        tk.Label(
            self,
            textvariable=self.history_var,
            font=tkfont.Font(family="Helvetica", size=11),
            bg=COLORS["bg"],
            fg=COLORS["history_fg"],
            anchor="e",
            justify="right",
        ).grid(row=2, column=0, sticky="ew", pady=(10, 0))

    def _bind_keys(self) -> None:
        root = self.winfo_toplevel()
        for key in "0123456789.+-*/()%^":
            root.bind(key, lambda event: self.press(event.char))
        root.bind("<Return>", lambda event: self.press("equals"))
        root.bind("<KP_Enter>", lambda event: self.press("equals"))
        root.bind("=", lambda event: self.press("equals"))
        root.bind("<BackSpace>", lambda event: self.press("backspace"))
        root.bind("<Escape>", lambda event: self.press("clear"))
        root.bind("<Delete>", lambda event: self.press("clear"))

    # ------------------------------------------------------------- 동작 처리
    def press(self, token: str) -> None:
        """버튼 또는 키보드 입력 하나를 처리한다."""
        self._error = ""
        handlers = {
            "clear": self._clear,
            "backspace": self._backspace,
            "equals": self._equals,
            "negate": self._negate,
            "reciprocal": self._reciprocal,
            "paren": self._toggle_paren,
        }
        handler = handlers.get(token)
        if handler is not None:
            handler()
        else:
            self._append(token)
        self._refresh()

    def _append(self, token: str) -> None:
        if self._just_evaluated:
            # 계산 직후 숫자를 누르면 새 수식을, 연산자를 누르면 이어서 쓴다.
            if token[0].isdigit() or token in {".", "("} or token.endswith("("):
                self.expression = ""
            self._just_evaluated = False
        self.expression += token

    def _clear(self) -> None:
        self.expression = ""
        self._just_evaluated = False

    def _backspace(self) -> None:
        self._just_evaluated = False
        self.expression = self.expression[:-1]

    def _negate(self) -> None:
        """마지막 숫자의 부호를 바꾼다. 한 번 더 누르면 원래대로 돌아온다."""
        self._just_evaluated = False
        negated = _TRAILING_NEGATIVE_RE.search(self.expression)
        if negated is not None:
            self.expression = (self.expression[:negated.start()]
                               + negated.group(1))
            return
        number = _TRAILING_NUMBER_RE.search(self.expression)
        if number is not None:
            self.expression = (self.expression[:number.start()]
                               + f"(-{number.group()})")

    def _reciprocal(self) -> None:
        if not self.expression:
            return
        self._just_evaluated = False
        self.expression = f"1/({self.expression})"

    def _toggle_paren(self) -> None:
        """열린 괄호가 남아 있으면 닫고, 아니면 새로 연다."""
        self._just_evaluated = False
        opened = self.expression.count("(") - self.expression.count(")")
        last = self.expression[-1:]
        if opened > 0 and (last.isdigit() or last in {")", "."}):
            self.expression += ")"
        else:
            self.expression += "("

    def _equals(self) -> None:
        if not self.expression:
            return
        try:
            result = format_number(evaluate(self.expression))
        except CalculatorError as error:
            self._error = str(error)
            return

        self._add_history(f"{self.expression} = {result}")
        self.expression = result
        self._just_evaluated = True

    def _add_history(self, entry: str) -> None:
        self.history.append(entry)
        del self.history[:-HISTORY_LIMIT]
        self.history_var.set("\n".join(self.history[-3:]))

    # ------------------------------------------------------------- 화면 갱신
    def _refresh(self) -> None:
        self.expression_var.set(self.expression or "0")

        if self._error:
            self.preview_var.set(self._error)
            self.preview_label.configure(fg=COLORS["error_fg"])
            return

        self.preview_label.configure(fg=COLORS["preview_fg"])
        if self._just_evaluated or not self.expression:
            self.preview_var.set("")
            return
        try:
            self.preview_var.set(f"= {format_number(evaluate(self.expression))}")
        except CalculatorError:
            # 아직 입력 중인 수식이라 미리보기만 비워 둔다.
            self.preview_var.set("")


def main() -> None:
    root = tk.Tk()
    root.title("계산기")
    root.geometry("360x520")
    root.minsize(300, 440)
    root.configure(bg=COLORS["bg"])

    app = CalculatorApp(root)
    app.pack(fill="both", expand=True)
    root.mainloop()
