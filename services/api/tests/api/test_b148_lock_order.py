"""B-148: a card edit that starts a translation job and a removal of the same card at the same
time give no deadlock. Both lock the shelter before the person.
"""

import threading
from concurrent.futures import ThreadPoolExecutor
from typing import Any

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine

from app.shelter_pages import translations
from tests.api.pages import PERSON, added, page
from tests.api.test_shelter_page_race import member


def test_a_removal_during_a_card_edit_waits_and_gives_no_deadlock(
    client: TestClient, engine: Engine, monkeypatch: pytest.MonkeyPatch
) -> None:
    one, two = member(client, engine, "one"), member(client, engine, "two")
    person = added(one)
    reached, go = threading.Event(), threading.Event()
    start = translations.start

    def paused_start(*args: Any) -> Any:
        """The edit holds its locks here, before it adds the job."""
        reached.set()
        assert go.wait(10)
        return start(*args)

    monkeypatch.setattr(translations, "start", paused_start)
    path = page(end=f"/team/{person}")
    editing = ThreadPoolExecutor(1).submit(lambda: one.put(path, json={**PERSON, "role": "Vet"}))
    assert reached.wait(10)

    removing = ThreadPoolExecutor(1).submit(lambda: two.delete(path))
    with pytest.raises(TimeoutError):
        removing.result(timeout=0.5)  # The removal waits for the lock of the edit.
    go.set()

    assert (editing.result(10).status_code, removing.result(10).status_code) == (200, 204)
