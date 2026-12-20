"""B-80: the status write detector sees each common form of a campaign status write."""

import pytest

from tests.api.status_writes import status_writes


@pytest.mark.parametrize(
    "source",
    [
        'campaign.status = "rejected"',
        'Campaign(\n    slug="x",\n    status = "rejected",\n)',
        'session.execute(update(Campaign).values(status="rejected"))',
        'session.execute(update(Campaign).values({Campaign.status: "rejected"}))',
        'session.execute(update(Campaign).values({"status": "rejected"}))',
        'def f():\n    return Campaign(status="rejected")',
        'campaign = Campaign(slug="x", status="rejected")',
        'campaign = Campaign(status = "rejected")',
        'setattr(campaign, "status", "rejected")',
        'builtins.setattr(campaign, "status", "rejected")',
        'campaign.__setattr__("status", "rejected")',
        'fields = dict([("status", "rejected")])\ncampaign = Campaign(**fields)',
        'fields = {}\nfields.update([("status", "rejected")])\ncampaign = Campaign(**fields)',
        'fields.update((("slug", "x"), (Campaign.status, "rejected")))',
        'fields = dict([["status", "rejected"]])\ncampaign = Campaign(**fields)',
        'fields.update([["status", "rejected"]])',
        'setattr(\n    campaign,\n    "status",\n    "rejected",\n)',
        'campaign.status: str = "rejected"',
        'campaign.status, = ("rejected",)',
        'return_value = Campaign(**{"status": "rejected"})',
        'fields = {"status": "rejected"}\ncampaign = Campaign(**fields)',
        'fields = {}\nfields["status"] = "rejected"\ncampaign = Campaign(**fields)',
        'fields[Campaign.status] = "rejected"',
        'session.query(Campaign).filter(Campaign.id == cid).update({"status": "rejected"})',
        'session.query(Campaign).update({Campaign.status: "rejected"})',
    ],
)
def test_the_detector_sees_a_status_write(source: str) -> None:
    assert any("rejected" in value for value in status_writes(source))


@pytest.mark.parametrize(
    "source",
    [
        'if campaign.status == "rejected":\n    pass',
        "status: str",
        "status = review(shelter)",
        'value = fields["status"]',
    ],
)
def test_the_detector_ignores_a_status_read(source: str) -> None:
    assert status_writes(source) == []


def test_the_detector_counts_each_status_target() -> None:
    source = 'campaign.status = other.status = "rejected"\nfirst.status, second.status = x'
    assert status_writes(source) == ["'rejected'", "'rejected'", "x", "x"]


def test_the_detector_counts_a_dict_argument_once() -> None:
    assert status_writes('Campaign(**{"status": "rejected"})') == ["'rejected'"]
