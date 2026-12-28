import { render, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { WebMcpRegistrar } from "../WebMcpRegistrar";

const registerPortfolioTools = vi.hoisted(() => vi.fn());
const push = vi.hoisted(() => vi.fn());
const catalogLoaded = vi.hoisted(() => vi.fn());

vi.mock("@/lib/webmcp", () => {
  catalogLoaded();
  return { registerPortfolioTools };
});

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
}));

describe("WebMcpRegistrar", () => {
  afterEach(() => {
    registerPortfolioTools.mockReset();
    push.mockReset();
    Reflect.deleteProperty(document, "modelContext");
  });

  it("does not load the tool catalog in browsers without WebMCP", async () => {
    render(<WebMcpRegistrar />);
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(catalogLoaded).not.toHaveBeenCalled();
    expect(registerPortfolioTools).not.toHaveBeenCalled();
  });

  it("registers tools with the router and aborts on unmount", async () => {
    document.modelContext = { registerTool: vi.fn() };
    registerPortfolioTools.mockResolvedValue(undefined);

    const view = render(<WebMcpRegistrar />);

    await waitFor(() => expect(registerPortfolioTools).toHaveBeenCalledTimes(1));
    const options = registerPortfolioTools.mock.calls[0]?.[0] as {
      navigate: (href: string) => void;
      signal: AbortSignal;
    };

    expect(options.signal.aborted).toBe(false);
    options.navigate("/projects?category=Product");
    expect(push).toHaveBeenCalledWith("/projects?category=Product");

    view.unmount();
    expect(options.signal.aborted).toBe(true);
  });
});
