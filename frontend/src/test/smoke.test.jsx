import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Message } from "../components/Message";

describe("infra de tests", () => {
  it("renderiza un mensaje con rol alert", () => {
    render(<Message message="Hola" />);
    expect(screen.getByRole("alert")).toHaveTextContent("Hola");
  });
});
