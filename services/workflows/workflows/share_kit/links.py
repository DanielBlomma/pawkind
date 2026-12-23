"""The campaign link of a post, with the source tag of its network (?src=facebook)."""

from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

from workflows.share_kit.templates import Network


def tagged(link: str, network: Network) -> str:
    """The link with one src value. The other query values and the fragment stay."""
    parts = urlsplit(link)
    query = [(key, value) for key, value in parse_qsl(parts.query, True) if key != "src"]
    return urlunsplit(parts._replace(query=urlencode([*query, ("src", network)])))
