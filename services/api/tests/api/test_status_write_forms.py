"""B-80: the status write guard sees each common form of a campaign status write."""

import pytest

from tests.api.test_reject_only_by_moderator import WRITES


@pytest.mark.parametrize(
    "line",
    [
        'campaign.status = "rejected"',
        '        status="rejected",',
        'session.execute(update(Campaign).values(status="rejected"))',
        'return Campaign(status="rejected")',
        'campaign = Campaign(slug="x", status="rejected")',
        'campaign = Campaign(status = "rejected")',
    ],
)
def test_the_guard_sees_a_status_write(line: str) -> None:
    assert WRITES.search(line)


@pytest.mark.parametrize("line", ['if campaign.status == "rejected":', "status: str"])
def test_the_guard_ignores_a_status_read(line: str) -> None:
    assert not WRITES.search(line)
