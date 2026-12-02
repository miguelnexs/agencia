import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Index } from "@/routes/index";

// The page is decorative: it must never collect emails, must keep the hero short,
// and must stay rich with content below the fold.
describe("Rumbo landing page", () => {
  it("collects no emails: no form and no email field anywhere", () => {
    const { container } = render(<Index />);

    expect(container.querySelector("form")).toBeNull();
    expect(container.querySelector('input[type="email"]')).toBeNull();
  });

  it("keeps the first section short instead of a full screen", () => {
    const { container } = render(<Index />);
    const hero = container.querySelector("section");

    expect(hero?.className).toContain("62svh");
    expect(hero?.className).not.toContain("100svh");
  });

  it("shows the extra content sections below the gallery", () => {
    render(<Index />);

    for (const id of ["paisajes", "destinos", "temporadas", "voces"]) {
      expect(document.getElementById(id)).not.toBeNull();
    }
    expect(screen.getByText("Preguntas de viajeros")).toBeInTheDocument();
  });
});
