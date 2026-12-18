import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mockRefresh = vi.fn();
const mockRemoveChannel = vi.fn();
let subscribeHandler: ((status: string) => void) | null = null;
let projectsChangeHandler: (() => void) | null = null;

const mockChannelObj = {
  on: vi.fn((_event, filter: { table: string }, callback: () => void) => {
    if (filter.table === "projects") {
      projectsChangeHandler = callback;
    }
    return mockChannelObj;
  }),
  subscribe: vi.fn((cb: (status: string) => void) => {
    subscribeHandler = cb;
    return mockChannelObj;
  }),
};

const mockCreateBrowserClient = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    refresh: mockRefresh,
  }),
}));

vi.mock("@/lib/supabase/client", () => ({
  createSupabaseBrowserClient: () => mockCreateBrowserClient(),
}));

describe("useBioScopeRealtime", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    subscribeHandler = null;
    projectsChangeHandler = null;
  });

  afterEach(() => {
    cleanup();
  });

  it("reports unconfigured when Supabase browser client is unavailable", async () => {
    mockCreateBrowserClient.mockReturnValue(null);
    const { useBioScopeRealtime } = await import(
      "@/hooks/use-bioscope-realtime"
    );

    const { result } = renderHook(() => useBioScopeRealtime(true));
    expect(result.current.status).toBe("unconfigured");
  });

  it("subscribes to projects and research_reports, refreshes on changes, and cleans up on unmount", async () => {
    mockCreateBrowserClient.mockReturnValue({
      channel: () => mockChannelObj,
      removeChannel: mockRemoveChannel,
    });

    const { useBioScopeRealtime } = await import(
      "@/hooks/use-bioscope-realtime"
    );

    const { result, unmount } = renderHook(() => useBioScopeRealtime(true));
    expect(result.current.status).toBe("connecting");
    expect(mockChannelObj.on).toHaveBeenCalledTimes(5);

    act(() => {
      subscribeHandler?.("SUBSCRIBED");
    });
    expect(result.current.status).toBe("subscribed");

    act(() => {
      projectsChangeHandler?.();
    });
    expect(mockRefresh).toHaveBeenCalledTimes(1);
    expect(result.current.lastEventAt).not.toBeNull();

    act(() => {
      subscribeHandler?.("CHANNEL_ERROR");
    });
    expect(result.current.status).toBe("error");

    unmount();
    expect(mockRemoveChannel).toHaveBeenCalledWith(mockChannelObj);
  });
});
