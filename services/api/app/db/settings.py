import os


def database_url() -> str:
    """The database connection, from DATABASE_URL (for example postgresql+psycopg://...)."""
    url = os.environ.get("DATABASE_URL")
    if not url:
        raise RuntimeError("Set DATABASE_URL. See .env.example and the README.")
    return url
