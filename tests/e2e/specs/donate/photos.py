"""B-174: the photo rows of the files that the e2e reset removes with the media folder.

Each upload path (campaign photo, shelter photo, team photo) keeps its file under a "shelters/" key.
The script deletes the rows of these files. A row of a web file (for example /demo/cat.svg of
B-26) stays. An upload of a shelter photo deleted the seed photo row, so the
script adds the seed photo again for each fixture shelter that exists. One transaction.
"""

import os

from sqlalchemy import create_engine, delete, select
from sqlalchemy.dialects.postgresql import insert

from app.db.models import MediaAsset, Shelter
from app.seed import demo_shelter_photo, load_fixtures

uploaded = delete(MediaAsset).where(
    MediaAsset.is_demo.is_(False), MediaAsset.uri.startswith("shelters/")
)

with create_engine(os.environ["DATABASE_URL"], hide_parameters=True).begin() as connection:
    connection.execute(uploaded)
    shelters = set(connection.scalars(select(Shelter.id)))
    photos = [demo_shelter_photo(item) for item in load_fixtures()["shelters"]]
    rows = [photo for photo in photos if photo["shelter_id"] in shelters]
    if rows:
        restore = insert(MediaAsset).values(rows).on_conflict_do_nothing(index_elements=["id"])
        connection.execute(restore)
