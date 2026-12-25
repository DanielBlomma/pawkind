"""The contract between the API and the shelter text translation workflow (B-148) in
services/workflows. Only standard library imports here, because the worker has no FastAPI.

A job translates the about text ({"about"}) or the texts of one team card ({"role", "text"},
text only when it is not empty). The name of a person never goes to the model. The data of a job:
{"person_id": the id of the card, or None for the about text, "locale", "parts"}.
"""

from app.shelter_campaigns.translation_contract import DEADLINE, MAX_ATTEMPTS, OTHER

KIND = "shelter_text_translation"
NODE = "translate"
# The maximum length of each part, the same for the source and the translation (PersonIn, AboutIn).
LIMITS = {"about": 1000, "role": 80, "text": 300}

__all__ = ["DEADLINE", "KIND", "LIMITS", "MAX_ATTEMPTS", "NODE", "OTHER"]
