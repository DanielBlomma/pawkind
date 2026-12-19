"""B-80: the detector sees a status write through a dict in a local variable."""

from tests.api.status_writes import status_writes


def test_the_detector_sees_a_status_dict_in_a_variable() -> None:
    source = 'def f():\n    fields = {"status": "rejected"}\n    return Campaign(**fields)'
    assert any("rejected" in value for value in status_writes(source))
