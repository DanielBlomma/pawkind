import { screen } from "@testing-library/react";

import en from "../../messages/en.json";

export const t = en.Login;
export const email = () => screen.getByLabelText(t.email) as HTMLInputElement;
export const password = () => screen.getByLabelText(t.password) as HTMLInputElement;
export const submit = () => screen.getByRole("button", { name: t.submit });
