"""B-18 K2: the seed loads each demo fixture with all its values, and each record is a demo."""

import os
import subprocess
import sys
import uuid
from datetime import date
from decimal import Decimal
from typing import Any

from sqlalchemy import URL, Engine, func, select
from sqlalchemy.orm import Session

from app.db.base import Base
from app.db.models import (
    Animal,
    Campaign,
    DonationSimulation,
    MediaAsset,
    ProgressUpdate,
    Shelter,
    TeamMember,
)
from app.seed import demo_id, load_fixtures
from tests.conftest import API_DIR
from tests.db.test_seed import run_seed_command


def rows(session: Session, model: Any, *columns: str) -> set[tuple[Any, ...]]:
    return {tuple(getattr(r, c) for c in columns) for r in session.scalars(select(model))}


def money(value: float | None) -> Decimal | None:
    return None if value is None else Decimal(value).quantize(Decimal("0.01"))


def shelter(key: str) -> uuid.UUID:
    return demo_id("shelter", key)


def expected(fx: dict[str, Any]) -> dict[str, set[tuple[Any, ...]]]:
    return {
        "shelters": {
            (shelter(s["slug"]), s["slug"], s["name"], s["location"], s["about"])
            for s in fx["shelters"]
        },
        "animals": {
            (demo_id("animal", a["key"]), shelter(a["shelter"]), a["name"], a["species"])
            for a in fx["animals"]
        },
        "media": {
            (demo_id("animal", a["key"]), shelter(a["shelter"]), a["image"]) for a in fx["animals"]
        }
        # B-75: the photo of each shelter page.
        | {(None, shelter(s["slug"]), s["photo"]) for s in fx["shelters"]},
        # B-75: the invented team persons, each with consent and no photo.
        "team": {
            (shelter(s["slug"]), p["name"], p["role"], p["text"], True)
            for s in fx["shelters"]
            for p in s["team"]
        },
        "campaigns": {
            (
                demo_id("campaign", c["slug"]),
                c["slug"],
                shelter(c["shelter"]),
                demo_id("animal", c["animal"]),
                c["status"],
                c.get("cause"),
                c["name"]["en"],
                c["name"]["ms"],
                str(c.get("purpose")),
                str(c.get("verification")),
                str(c.get("story")),
                money(c.get("target")),
                money(sum(d["amount"] for d in c.get("donations", []))),
            )
            for c in fx["campaigns"]
        },
        "updates": {
            (
                demo_id("campaign", c["slug"]),
                shelter(c["shelter"]),
                date.fromisoformat(u["date"]),
                u["text"]["en"],
                u["text"]["ms"],
            )
            for c in fx["campaigns"]
            for u in c.get("updates", [])
        },
        "donations": {
            (demo_id("campaign", c["slug"]), shelter(c["shelter"]), money(d["amount"]), d["date"])
            for c in fx["campaigns"]
            for d in c.get("donations", [])
        },
    }


def actual(session: Session) -> dict[str, set[tuple[Any, ...]]]:
    campaigns = {
        (
            c.id,
            c.slug,
            c.shelter_id,
            c.animal_id,
            c.status,
            c.cause,
            c.name["en"],
            c.name["ms"],
            str(c.purpose),
            str(c.verification),
            str(c.story),
            c.target_amount,
            c.raised_amount,
        )
        for c in session.scalars(select(Campaign))
    }
    updates = {
        (u.campaign_id, u.shelter_id, u.published_on, u.text["en"], u.text["ms"])
        for u in session.scalars(select(ProgressUpdate))
    }
    return {
        "shelters": rows(session, Shelter, "id", "slug", "name", "location", "about"),
        "animals": rows(session, Animal, "id", "shelter_id", "name", "species"),
        "media": rows(session, MediaAsset, "animal_id", "shelter_id", "uri"),
        "team": rows(session, TeamMember, "shelter_id", "name", "role", "text", "consent"),
        "campaigns": campaigns,
        "updates": updates,
        "donations": {
            (d.campaign_id, d.shelter_id, d.amount, d.created_at.date().isoformat())
            for d in session.scalars(select(DonationSimulation))
        },
    }


def test_the_seed_keeps_each_value_of_each_fixture(migrated_db: URL, engine: Engine) -> None:
    run_seed_command(migrated_db)

    with Session(engine) as session:
        assert actual(session) == expected(load_fixtures())


def test_each_row_is_a_demo_and_a_second_seed_adds_no_row(migrated_db: URL, engine: Engine) -> None:
    run_seed_command(migrated_db)
    with Session(engine) as session:
        first = {
            t: set(session.scalars(select(Base.metadata.tables[t].c.id)))
            for t in Base.metadata.tables
        }
    run_seed_command(migrated_db)

    with Session(engine) as session:
        for name, table in Base.metadata.tables.items():
            assert set(session.scalars(select(table.c.id))) == first[name], name
            not_demo = select(func.count()).select_from(table).where(table.c.is_demo.is_not(True))
            assert session.scalar(not_demo) == 0, name
    assert (
        sum(len(ids) for ids in first.values()) == 80
    )  # B-75: 4 shelter photos and 10 team persons.


def test_the_seed_without_migrations_gives_a_clear_error(empty_db: URL) -> None:
    env = {**os.environ, "DATABASE_URL": empty_db.render_as_string(False)}
    result = subprocess.run(
        [sys.executable, "-m", "app.seed"], cwd=API_DIR, env=env, capture_output=True, text=True
    )

    output = result.stdout + result.stderr
    assert result.returncode != 0
    assert "Traceback" not in output, output
    assert "alembic upgrade head" in output, output
