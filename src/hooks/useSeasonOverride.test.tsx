import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, beforeEach, vi } from "vitest";
import { SeasonOverrideCard } from "@/components/admin/SeasonOverrideCard";
import { parseSeasonOverride, setSeasonOverride, useSeasonOverride } from "./useSeasonOverride";

const mockState = vi.hoisted(() => ({
  setting: "spring" as unknown,
  realtimeHandler: null as null | ((payload: { new: { value: unknown } }) => void),
  upsertedRows: [] as Array<Record<string, unknown>>,
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

vi.mock("@/integrations/supabase/client", () => {
  const makeBuilder = () => {
    const builder = {
      select: vi.fn(() => builder),
      eq: vi.fn(() => builder),
      maybeSingle: vi.fn(async () => ({ data: { value: mockState.setting }, error: null })),
      upsert: vi.fn((row: Record<string, unknown>) => {
        mockState.upsertedRows.push(row);
        mockState.setting = row.value;
        return builder;
      }),
      single: vi.fn(async () => ({ data: { value: mockState.setting }, error: null })),
    };
    return builder;
  };

  const channel = {
    on: vi.fn((_event, _filter, cb) => {
      mockState.realtimeHandler = cb;
      return channel;
    }),
    subscribe: vi.fn((cb?: (status: string) => void) => {
      cb?.("SUBSCRIBED");
      return channel;
    }),
  };

  return {
    supabase: {
      from: vi.fn(() => makeBuilder()),
      channel: vi.fn(() => channel),
      removeChannel: vi.fn(),
    },
  };
});

function SeasonProbe() {
  const { override, effectiveSeason, theme } = useSeasonOverride();
  return (
    <output data-testid="season-probe" data-override={override} data-theme={theme.id}>
      {effectiveSeason}
    </output>
  );
}

describe("season override realtime", () => {
  beforeEach(() => {
    mockState.setting = "spring";
    mockState.realtimeHandler = null;
    mockState.upsertedRows = [];
  });

  it("normalizes database and realtime jsonb payload shapes", () => {
    expect(parseSeasonOverride("winter")).toBe("winter");
    expect(parseSeasonOverride('"summer"')).toBe("summer");
    expect(parseSeasonOverride("'autumn'")).toBe("autumn");
    expect(parseSeasonOverride("auto")).toBe("auto");
    expect(parseSeasonOverride("invalid")).toBe("auto");
  });

  it("updates an already-open /home subscriber when realtime publishes a new override", async () => {
    render(<SeasonProbe />);

    await waitFor(() => expect(screen.getByTestId("season-probe")).toHaveTextContent("spring"));

    act(() => {
      mockState.realtimeHandler?.({ new: { value: "winter" } });
    });

    await waitFor(() => expect(screen.getByTestId("season-probe")).toHaveTextContent("winter"));
    expect(screen.getByTestId("season-probe")).toHaveAttribute("data-override", "winter");
    expect(screen.getByTestId("season-probe")).toHaveAttribute("data-theme", "winter");
  });

  it("persists admin button clicks and updates the open admin card immediately", async () => {
    render(<SeasonOverrideCard />);

    await waitFor(() => expect(screen.getByText(/Joriy holat:/i)).toHaveTextContent("Bahor"));
    fireEvent.click(screen.getByRole("button", { name: /Qish/i }));

    await waitFor(() => expect(mockState.upsertedRows.at(-1)?.value).toBe("winter"));
    await waitFor(() => expect(screen.getByText(/Joriy holat:/i)).toHaveTextContent("Qish"));
  });

  it("dispatches a local update after saving so the changing admin tab does not wait for realtime", async () => {
    render(<SeasonProbe />);

    await waitFor(() => expect(screen.getByTestId("season-probe")).toHaveTextContent("spring"));
    await act(async () => {
      await setSeasonOverride("summer");
    });

    await waitFor(() => expect(screen.getByTestId("season-probe")).toHaveTextContent("summer"));
  });
});