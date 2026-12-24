"""The campaign link of a post, with the source tag of its network (?src=facebook)."""

from urllib.parse import unquote_plus, urlsplit, urlunsplit

from workflows.share_kit.templates import Network


def tagged(link: str, network: Network) -> str:
    """The link with one src value. The other query values and the fragment stay as they are."""
    parts = urlsplit(link)
    query = [item for item in parts.query.split("&") if item]
    kept = [item for item in query if unquote_plus(item.split("=", 1)[0]) != "src"]
    return urlunsplit(parts._replace(query="&".join([*kept, f"src={network}"])))
