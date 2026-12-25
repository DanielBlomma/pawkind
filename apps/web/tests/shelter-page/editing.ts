import { act, fireEvent } from "@testing-library/react";

import { field } from "../new-campaign/helpers";

export const lang = (label: string) => field(label).getAttribute("lang");

/** Types a new value in a field and leaves the field, which saves it. */
export async function write(label: string, value: string) {
  fireEvent.change(field(label), { target: { value } });
  await act(async () => {
    fireEvent.blur(field(label));
  });
}
