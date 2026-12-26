"""The bot files of app/bot must stay byte copies of the ml files (B-72)."""

from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[4]
API = ROOT / "services" / "api" / "app" / "bot"
COPIES = {
    "predict.py": ROOT / "ml" / "notebooks" / "bot_predict.py",
    "bot-manifest.json": ROOT / "ml" / "models" / "bot-manifest.json",
    "bot-logreg-1.1.0.model.json": ROOT / "ml" / "models" / "bot-logreg-1.1.0.model.json",
}


@pytest.mark.parametrize("name", COPIES)
def test_the_api_copy_is_the_same_as_the_ml_file(name: str) -> None:
    ml = COPIES[name]
    assert (API / name).read_bytes() == ml.read_bytes(), f"Copy {ml.relative_to(ROOT)} to app/bot/"
