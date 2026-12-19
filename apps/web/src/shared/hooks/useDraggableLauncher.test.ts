import type { MouseEvent, PointerEvent, KeyboardEvent } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useDraggableLauncher } from "./useDraggableLauncher";

// This hook's input is a native button. Drive the real handlers with measured viewport and button sizes.
const frame = vi.hoisted(() => ({ slots: [] as unknown[], cursor: 0, cleanup: undefined as (() => void) | undefined }));
vi.mock("react", async (original) => ({ ...await original<typeof import("react")>(),
  useState(initial: unknown) {
    const i = frame.cursor++;
    if (!(i in frame.slots)) frame.slots[i] = typeof initial === "function" ? initial() : initial;
    return [frame.slots[i], (value: unknown) => { frame.slots[i] = value; }];
  },
  useRef(initial: unknown) { const i = frame.cursor++; return frame.slots[i] ?? (frame.slots[i] = { current: initial }); },
  useEffect(effect: () => () => void) { const i = frame.cursor++; if (!(i in frame.slots)) { frame.slots[i] = true; frame.cleanup = effect(); } }
}));
afterEach(() => { frame.cleanup?.(); frame.cleanup = undefined; frame.slots = []; vi.unstubAllGlobals(); });

function setup() {
  const entries = new Map<string, string>();
  const localStorage = { getItem: (k: string) => entries.get(k) ?? null, setItem: (k: string, v: string) => entries.set(k, v), removeItem: (k: string) => entries.delete(k) };
  const view = Object.assign(new EventTarget(), { innerWidth: 1000, innerHeight: 800, localStorage });
  vi.stubGlobal("window", view);
  const button = { offsetWidth: 100, offsetHeight: 60, getBoundingClientRect: () => ({ left: 60, top: 100 }),
    ownerDocument: { defaultView: view, documentElement: { clientWidth: 0, clientHeight: 0 } }, setPointerCapture: vi.fn() };
  const ref = { current: button as unknown as HTMLButtonElement };
  const render = () => { frame.cursor = 0; return useDraggableLauncher("lili", ref); };
  const pointer = (x: number, y: number) => ({ clientX: x, clientY: y, pointerId: 7, isPrimary: true, button: 0, currentTarget: ref.current }) as PointerEvent<HTMLButtonElement>;
  const click = (detail: number) => ({ detail, preventDefault: vi.fn(), stopPropagation: vi.fn() }) as unknown as MouseEvent<HTMLButtonElement>;
  const key = (name: string) => ({ key: name, currentTarget: ref.current, preventDefault: vi.fn() }) as unknown as KeyboardEvent<HTMLButtonElement>;
  return { render, entries, view, pointer, click, key };
}

describe("floating assistant launcher", () => {
  it("distinguishes taps from drags, clamps the entire launcher, and restores the chosen corner on smaller screens", () => {
    const { render, entries, view, pointer, click, key } = setup();
    let handlers = render();
    handlers.onPointerDown!(pointer(80, 120)); handlers.onPointerUp!(pointer(82, 123));
    const tap = click(1); handlers.onClickCapture!(tap);
    expect(tap.preventDefault).not.toHaveBeenCalled(); expect(entries.size).toBe(0);

    handlers.onPointerDown!(pointer(80, 120)); handlers.onPointerMove!(pointer(2500, 2000)); handlers.onPointerUp!(pointer(2500, 2000));
    const afterDrag = click(1); handlers.onClickCapture!(afterDrag);
    expect(afterDrag.stopPropagation).toHaveBeenCalledOnce();
    expect(render().style?.transform).toBe("translate(892px, 732px)");
    expect(entries.size).toBe(1);

    view.innerWidth = 375; view.innerHeight = 600; view.dispatchEvent(new Event("resize"));
    expect(render().style?.transform).toBe("translate(267px, 532px)");
    frame.cleanup?.(); frame.slots = []; render(); handlers = render();
    expect(handlers.style?.transform).toBe("translate(267px, 532px)");
    handlers.onKeyDown!(key("Home"));
    expect(entries.size).toBe(0); expect(render().style?.position).toBeUndefined();
  });

  it("moves a saved position clear of the feedback button on a narrower viewport", () => {
    const {render, view, pointer, entries} = setup();
    const handlers = render();
    handlers.onPointerDown!(pointer(80,120));
    handlers.onPointerUp!(pointer(40,1000));
    Object.assign(pointer(40,1000).currentTarget.ownerDocument, {
      querySelector: () => ({getBoundingClientRect: () => ({left:72,right:164,top:542,bottom:588,width:92})})
    });
    view.innerWidth = 390; view.innerHeight = 600;
    view.dispatchEvent(new Event("resize"));
    expect(render().style?.transform).toMatch(/px, 474px\)$/);
    expect(entries.size).toBe(1);
  });

  it("rolls back cancelled movement, supports keyboard repositioning, and preserves keyboard activation", () => {
    const { render, entries, pointer, click, key } = setup();
    const handlers = render();
    handlers.onPointerDown!(pointer(80, 120)); handlers.onPointerMove!(pointer(-30, -30));
    expect(render().style?.transform).toBe("translate(8px, 24px)");
    handlers.onLostPointerCapture!(pointer(-30, -30));
    expect(render().style?.position).toBeUndefined(); expect(entries.size).toBe(0);
    const keyboardClick = click(0); handlers.onClickCapture!(keyboardClick);
    expect(keyboardClick.stopPropagation).not.toHaveBeenCalled();
    handlers.onKeyDown!(key("ArrowRight"));
    expect(render().style?.transform).toBe("translate(72px, 100px)");
    const enter = key("Enter"); handlers.onKeyDown!(enter);
    expect(enter.preventDefault).not.toHaveBeenCalled();
  });
});
