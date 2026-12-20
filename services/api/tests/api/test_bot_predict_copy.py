"""app/bot/predict.py must stay a byte copy of ml/notebooks/bot_predict.py (B-72)."""

from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]


def test_the_api_copy_of_bot_predict_is_the_same_as_the_ml_file() -> None:
    api = ROOT / "services" / "api" / "app" / "bot" / "predict.py"
    ml = ROOT / "ml" / "notebooks" / "bot_predict.py"
    assert api.read_bytes() == ml.read_bytes(), "Copy ml/notebooks/bot_predict.py to app/bot/"
