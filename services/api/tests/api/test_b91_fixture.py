"""B-91: the B-71 e2e model is the synthetic test model, with a name that the ML check permits."""

import json

from app import adoption
from tests.api.test_adoption_model import API, TEST_MODEL

FOLDER = API.parents[1] / "tests/e2e/specs/b71t/model"


def test_the_e2e_model_file_name_is_not_a_weights_file() -> None:
    """ml/tests/test_repo_hygiene.py refuses each tracked *.weights.json file."""
    manifest = json.loads((FOLDER / adoption.MANIFEST).read_text(encoding="utf-8"))
    assert not manifest["file"].endswith(".weights.json")
    assert (FOLDER / manifest["file"]).is_file()


def test_the_e2e_model_is_the_synthetic_test_model() -> None:
    assert adoption.load(FOLDER / adoption.MANIFEST) == TEST_MODEL
