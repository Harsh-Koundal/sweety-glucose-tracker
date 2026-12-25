import { test, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { Editor } from "./Dashboard";
vi.mock("./api", () => ({
  api: {
    get: async () => ({ data: { data: [{ id: "1", slot: "AFTER_LUNCH" }] } }),
  },
}));
test("occupied slot and decimal validation", async () => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  render(
    <Editor
      today="2024-01-01"
      item={{ date: "2024-01-01", slot: "AFTER_DINNER" }}
    />,
  );
  expect((await screen.findByText(/Recorded/)).disabled).toBe(true);
  fireEvent.change(screen.getByLabelText(/Glucose/), {
    target: { value: "42.5" },
  });
  fireEvent.click(screen.getByText("Save reading"));
  expect((await screen.findByRole("alert")).textContent).toContain("between");
});
test("edit prefilled and required", async () => {
  const view = render(
    <Editor
      today="2024-01-01"
      item={{ id: "1", date: "2024-01-01", slot: "AFTER_LUNCH", value: 120 }}
    />,
  );
  const input = view.container.querySelector("[name=value]");
  expect(input.value).toBe("120");
  await vi.waitFor(() =>
    expect(view.container.querySelector("button:not([type])").disabled).toBe(
      false,
    ),
  );
  fireEvent.change(input, { target: { value: "" } });
  fireEvent.submit(view.container.querySelector("form"));
  expect(await screen.findByText("Please enter a glucose value.")).toBeTruthy();
});
