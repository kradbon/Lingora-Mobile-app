"""Small, dependency-free boundaries for the browser administration surface."""
from urllib.parse import urlsplit


def same_origin(origin: str | None, base: str) -> bool:
    if not origin or origin == "null":
        return False
    try:
        source, target = urlsplit(origin), urlsplit(base)
        return (
            source.scheme in ("http", "https")
            and bool(source.netloc)
            and not (source.username or source.password or source.path or source.query or source.fragment)
            and (source.scheme, source.hostname, source.port)
            == (target.scheme, target.hostname, target.port)
        )
    except ValueError:
        return False


def csv_cell(value: str) -> str:
    """Keep ordinary Unicode names intact and neutralize spreadsheet expressions."""
    candidate = value.lstrip().lstrip("\ufeff").lstrip()
    if value.startswith(("\r", "\n", "\t")) or candidate.startswith(("=", "+", "-", "@", "＝", "＋", "－", "＠")):
        return "'" + value
    return value
