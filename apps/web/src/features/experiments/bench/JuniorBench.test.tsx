import { isValidElement, type ReactElement, type ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { JuniorBench } from "./JuniorBench";
import { betweenViews, viewAngles } from "./camera";
import { action, dial, type BenchProps } from "./controls";

const hooks = vi.hoisted(() => ({
  cursor: 0,
  slots: [] as unknown[],
  effects: [] as (() => void | (() => void))[],
  create: vi.fn()
}));
vi.mock("./render", () => ({ createViewer: hooks.create }));
vi.mock("react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react")>()),
  useEffect: (fn: () => void | (() => void)) => hooks.effects.push(fn),
  useRef: (value: unknown) => (hooks.slots[hooks.cursor++] ??= { current: value }),
  useState: (value: unknown) => {
    const i = hooks.cursor++;
    if (!(i in hooks.slots)) hooks.slots[i] = typeof value === "function" ? value() : value;
    return [
      hooks.slots[i],
      (next: unknown) => {
        hooks.slots[i] = next;
      }
    ];
  }
}));
afterEach(() => {
  hooks.slots = [];
  hooks.effects = [];
  hooks.create.mockReset();
});

type El = ReactElement<Record<string, unknown>>;
function nodes(node: ReactNode): El[] {
  if (Array.isArray(node)) return node.flatMap(nodes);
  return isValidElement<Record<string, unknown>>(node) ? [node, ...nodes(node.props.children as ReactNode)] : [];
}
function renderLab(extra?: Partial<BenchProps>) {
  hooks.cursor = 0;
  hooks.effects = [];
  const component = JuniorBench({
    id: "bench",
    title: "光具座",
    hint: "移动光屏",
    draw() {},
    readings: [
      ["物距", "30 cm"],
      ["像距", "30 cm"],
      ["光屏", "清晰"]
    ],
    controls: [dial("物距", 30, 6, 75, 0.5, "cm", () => {}, "left")],
    ...extra
  });
  const render = component.type as (props: BenchProps) => ReactNode;
  const tree = nodes(render(component.props as BenchProps));
  const canvas = tree.find((node) => node.type === "canvas");
  return {
    canvas,
    tree,
    mount() {
      if (canvas) (canvas.props.ref as { current: unknown }).current = { closest: () => null };
      const cleanup = hooks.effects.map((run) => run());
      return () => cleanup.forEach((stop) => stop?.());
    }
  };
}

describe("junior viewer lifecycle without a GPU", () => {
  it("offers the existing apparatus if WebGL initialization fails and can retry", async () => {
    hooks.create.mockImplementation(() => {
      throw new Error("No WebGL");
    });
    const unmount = renderLab().mount();
    await vi.waitFor(() => expect(hooks.create).toHaveBeenCalledTimes(1));
    unmount();
    const fallback = renderLab();
    expect(fallback.canvas).toBeUndefined();
    expect(fallback.tree.find((e) => e.props.role === "status")?.props.children).toContain("当前条件已保留");
    const retry = fallback.tree.find((e) => e.type === "button" && e.props["aria-expanded"] === false)!;
    (retry.props.onClick as () => void)();
    expect(renderLab().canvas).toBeDefined();
  });

  it("does not open a second WebGL context when a detailed optics viewer is active", () => {
    const returnToDiagram = vi.fn();
    const lab = renderLab({ detailed3D: true, returnToDiagram });
    expect(lab.canvas).toBeUndefined();
    const leave = lab.mount();
    const reopen = lab.tree.find((e) => e.type === "button" && e.props["aria-expanded"] === false)!;
    (reopen.props.onClick as () => void)();
    expect(returnToDiagram).toHaveBeenCalledOnce();
    expect(hooks.create).not.toHaveBeenCalled();
    leave();
  });

  it("keeps the same canvas ref and comparison while switching to the original controls", () => {
    const first = renderLab();
    const toggle = (tree: El[]) => {
      const button = tree.find((e) => e.type === "button" && "aria-expanded" in e.props)!;
      (button.props.onClick as () => void)();
    };
    const compare = first.tree.find((e) => e.type === "button" && e.props["aria-pressed"] === false)!;
    (compare.props.onClick as () => void)();
    toggle(first.tree);
    const hidden = renderLab();
    expect(hidden.canvas?.props.ref).toBe(first.canvas!.props.ref);
    expect(hidden.tree.find((e) => e.props.className === "jb-body")?.props.hidden).toBe(true);
    toggle(hidden.tree);
    const restored = renderLab();
    expect(restored.canvas?.props.ref).toBe(first.canvas!.props.ref);
    expect(restored.tree.find((e) => e.props.className === "jb-body")?.props.hidden).toBe(false);
    expect(restored.tree.filter((e) => e.props.className === "jb-before")).toHaveLength(3);
  });

  it("releases a viewer after context loss and suppresses stale mounts", async () => {
    const dispose = vi.fn();
    hooks.create.mockReturnValue({ dispose, refresh() {} });
    const stale = renderLab().mount();
    stale();
    await vi.dynamicImportSettled();
    expect(hooks.create).not.toHaveBeenCalled();
    const stop = renderLab().mount();
    await vi.waitFor(() => expect(hooks.create).toHaveBeenCalledTimes(1));
    hooks.create.mock.calls[0][2]();
    stop();
    expect(dispose).toHaveBeenCalledOnce();
    expect(renderLab().canvas).toBeUndefined();
  });

  it("sends a handle drag, a keyboard step and an accessible dial to the same experiment", async () => {
    const change = vi.fn(),
      locked = vi.fn();
    const controls = [dial("物距", 30, 6, 75, 0.5, "cm", change, "left"), action("暂不可用", locked, true)];
    hooks.create.mockReturnValue({ dispose() {}, refresh() {} });
    const stop = renderLab({ controls }).mount();
    await vi.waitFor(() => expect(hooks.create).toHaveBeenCalledTimes(1));
    const { tree, canvas } = renderLab({ controls });
    const handle = tree.find((item) => item.props.role === "slider")!;
    const props = handle.props as Record<string, (event: unknown) => void>;
    (canvas!.props.ref as { current: unknown }).current = { clientWidth: 400, clientHeight: 220 };
    const start = {
      isPrimary: true,
      button: 0,
      pointerId: 1,
      currentTarget: { setPointerCapture() {} },
      clientX: 220,
      clientY: 100
    };
    props.onPointerDown(start);
    props.onPointerMove({ ...start, clientX: 112 });
    props.onPointerCancel(start);
    props.onPointerMove({ ...start, clientX: 100 });
    props.onKeyDown({ key: "ArrowRight", preventDefault() {} });
    const range = tree.find((item) => item.type === "input")!;
    (range.props.onChange as (e: unknown) => void)({ currentTarget: { value: "17.5" } });
    expect(change.mock.calls).toEqual([[64.5], [30.5], [17.5]]);
    const button = tree.find((item) => item.type === "button" && item.props.children === "暂不可用")!;
    (button.props.onClick as () => void)();
    expect(locked).not.toHaveBeenCalled();
    stop();
  });
});

describe("camera controls", () => {
  it("chooses the nearest rotation, and preserves zoom between observation planes", () => {
    const home = { yaw: 9, pitch: 12 },
      pose = { yaw: 0, pitch: 0, zoom: 1.3 };
    const front = viewAngles(home, { ...pose, preset: "front" });
    const above = viewAngles(home, { ...pose, preset: "above" });
    expect(above.pitch).toBeGreaterThan(front.pitch);
    expect(above.zoom).toBe(1.3);
    const mid = betweenViews({ ...front, yaw: -711 }, above, 0.5);
    expect(Math.abs(mid.yaw + 711)).toBeLessThan(9);
    expect(betweenViews(front, above, 1)).toEqual(above);
    expect(viewAngles(home, { ...pose, pitch: -100 }).pitch).toBeGreaterThan(0);
  });
});
