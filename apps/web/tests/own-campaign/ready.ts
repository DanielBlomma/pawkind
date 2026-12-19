import { screen } from "@testing-library/react";

import { messages } from "../new-campaign/helpers";

/** Waits until the editor shows the template draft (B-28), so that its controls are enabled. */
export const ready = () => screen.findByText(messages.en.AiDraft.template.title);
