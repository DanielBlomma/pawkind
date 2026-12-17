"""Column types that more than one model uses."""

from sqlalchemy import Numeric
from sqlalchemy.dialects.postgresql import JSONB

# An amount in MYR (RM), with two decimals.
Money = Numeric(10, 2)

# A text in each demo language, for example {"en": "...", "ms": "..."}.
LocalText = JSONB
