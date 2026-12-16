import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test } from "vitest";

import { Button, Checkbox, Radio, Select, StatusMessage, TextField } from "../src/components";
import type { StatusTone } from "../src/components";

afterEach(cleanup);

const tones: StatusTone[] = ["info", "success", "warning", "danger"];

describe("StatusMessage", () => {
  test.each(tones)("tone %s shows a visible title text and an icon", (tone) => {
    render(<StatusMessage tone={tone} title={`Title ${tone}`}>Body</StatusMessage>);

    const message = screen.getByRole(tone === "danger" ? "alert" : "status");
    expect(message.textContent).toContain(`Title ${tone}`);
    const icon = message.querySelector("svg");
    expect(icon?.getAttribute("data-icon")).toBe(tone);
    expect(icon?.getAttribute("aria-hidden")).toBe("true");
    expect(icon?.children.length).toBeGreaterThan(0);
  });

  test("each tone has a different icon", () => {
    const shapes = tones.map((tone) => {
      const { container, unmount } = render(<StatusMessage tone={tone} title="Title" />);
      const shape = container.querySelector("svg")?.innerHTML;
      unmount();
      return shape;
    });
    expect(new Set(shapes).size).toBe(tones.length);
  });
});

describe("TextField", () => {
  test("the label names the field and the hint describes it", () => {
    render(<TextField label="Name" hint="As on your ID" />);

    const input = screen.getByRole("textbox", { name: "Name" });
    expect(input.getAttribute("aria-invalid")).toBeNull();
    expect(input.getAttribute("aria-describedby")).toBe(screen.getByText("As on your ID").id);
  });

  test("an error shows an icon and a text, and marks the field as invalid", () => {
    render(<TextField label="Amount" hint="In RM" error="Enter an amount" />);

    const input = screen.getByRole("textbox", { name: "Amount" });
    expect(input.getAttribute("aria-invalid")).toBe("true");
    const error = screen.getByText("Enter an amount").parentElement!;
    expect(error.querySelector('svg[data-icon="danger"]')).not.toBeNull();
    expect(input.getAttribute("aria-describedby")?.split(" ")).toEqual([
      screen.getByText("In RM").id,
      error.id,
    ]);
  });
});

test.each(["TextField", "Select"])("%s keeps a supplied aria-invalid when it has no error", (name) => {
  if (name === "TextField") {
    render(<TextField label="Field" aria-invalid="true" />);
  } else {
    render(
      <Select label="Field" aria-invalid="true">
        <option value="">-</option>
      </Select>,
    );
  }

  expect(screen.getByLabelText("Field").getAttribute("aria-invalid")).toBe("true");
});

test("Select is a native select with a label and an error", () => {
  render(
    <Select label="Shelter" error="Select a shelter">
      <option value="">-</option>
    </Select>,
  );

  const select = screen.getByRole("combobox", { name: "Shelter" });
  expect(select.tagName).toBe("SELECT");
  expect(select.getAttribute("aria-invalid")).toBe("true");
});

test("Button is a native button with type button, and disabled is the native attribute", () => {
  render(<Button disabled>Donate</Button>);

  const button = screen.getByRole("button", { name: "Donate" });
  expect(button.getAttribute("type")).toBe("button");
  expect((button as HTMLButtonElement).disabled).toBe(true);
});

test("Checkbox and Radio are native inputs that their label names", () => {
  render(
    <fieldset>
      <legend>Updates</legend>
      <Checkbox label="Email me" />
      <Radio name="f" label="Monthly" />
    </fieldset>,
  );

  expect(screen.getByRole("checkbox", { name: "Email me" })).toBeDefined();
  expect(screen.getByRole("radio", { name: "Monthly" })).toBeDefined();
});
