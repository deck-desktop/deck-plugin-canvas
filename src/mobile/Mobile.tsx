// Canvas on Deck's phone app (the `Mobile` export): this project's boards, and a board drawn by Excalidraw as on the
// PC, to look at, pan and zoom with a finger, and to draw on. An edit is saved as the PC tab saves one
// (the scene a moment after the last change, the pictures beside it), so the PC shows it the next time the board
// opens there. It opens to look at; Excalidraw's own pencil turns drawing on. Its buttons (deck:// links) and team sharing are the PC's.
import { useEffect, useRef, useState } from "react";
import { Excalidraw, serializeAsJSON } from "@excalidraw/excalidraw";
import { Presentation } from "lucide-react";
import { configRead, configWrite } from "../../shim/bridge.js";
import { Group, Row, Stack, toast, useNav } from "../../shim/mobile.js";
import { boardsKey, DEFAULT_BOARDS, filesKey, projectKey, sceneKey, type BoardRef } from "../keys";

function Board({ storeKey }: { storeKey: string }) {
  const [init, setInit] = useState<any>(null);
  const lastSaved = useRef("");
  const fileIds = useRef(new Set<string>());
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const api = useRef<any>(null);
  // Excalidraw measures where its box is when it mounts, which is while this screen slides in, and reads it again only
  // on a resize: so a touch landed off by however far the slide had left to go. Measured again before each touch, as
  // the PC tab does for a pane that moved.
  const sync = (e: { currentTarget: HTMLElement }) => {
    const box = e.currentTarget.querySelector(".excalidraw")?.getBoundingClientRect(), st = api.current?.getAppState();
    if (box && st && (box.left !== st.offsetLeft || box.top !== st.offsetTop)) api.current.refresh();
  };
  useEffect(() => {
    Promise.all([configRead(storeKey), configRead(filesKey(storeKey)).catch(() => "")]).then(([t, f]) => {
      const scene = t.trim() ? JSON.parse(t) : { elements: [], appState: {} };
      const { collaborators: _drop, ...appState } = scene.appState ?? {};
      if (!appState.viewBackgroundColor || appState.viewBackgroundColor === "#ffffff") appState.viewBackgroundColor = "transparent";
      const files = f.trim() ? JSON.parse(f) : { ...(scene.files ?? {}) };
      fileIds.current = new Set(Object.keys(files));
      lastSaved.current = serializeAsJSON(scene.elements ?? [], appState, {}, "local");
      // Opened to look at: Excalidraw's own pencil, at the top right, turns drawing on.
      setInit({ elements: scene.elements ?? [], appState: { ...appState, theme: "dark", viewModeEnabled: true }, files, scrollToContent: true });
    }).catch((e) => { console.warn("[canvas] board load failed", e); toast("Could not read the board", "error"); setInit({ elements: [], appState: { theme: "dark", viewBackgroundColor: "transparent" }, files: {} }); });
  }, [storeKey]);
  // Only an edit is saved; panning, zooming and selecting change no file.
  const onChange = (elements: readonly any[], appState: any, files: any) => {
    if (appState?.viewModeEnabled) return;
    const ids = Object.keys(files ?? {});
    if (ids.some((id) => !fileIds.current.has(id))) {
      fileIds.current = new Set(ids);
      configWrite(filesKey(storeKey), JSON.stringify(files)).catch((e) => console.warn("[canvas] pictures save failed", e));
    }
    const json = serializeAsJSON(elements as any, appState, {}, "local");
    if (json === lastSaved.current) return;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      lastSaved.current = json;
      configWrite(storeKey, json).catch((e) => { console.warn("[canvas] board save failed", e); toast("Could not save the board", "error"); });
    }, 800);
  };
  if (!init) return <p className="mx-5 mt-6 text-[14px] text-text-muted">Reading the board…</p>;
  return (
    <div className="deck-canvas relative min-h-0 flex-1" onPointerDownCapture={sync} onTouchStartCapture={sync}>
      <div className="absolute inset-0">
        <Excalidraw initialData={init} theme="dark" onChange={onChange} onExcalidrawAPI={(a: any) => { api.current = a; }}
          UIOptions={{ canvasActions: { loadScene: false, saveToActiveFile: false, export: false, saveAsImage: false } }} />
      </div>
    </div>
  );
}

function Home({ cwd }: { cwd: string }) {
  const nav = useNav();
  const project = projectKey(cwd);
  const [boards, setBoards] = useState<BoardRef[] | null>(null);
  useEffect(() => {
    configRead(boardsKey(project)).then((t) => { const l: BoardRef[] = t.trim() ? JSON.parse(t) : DEFAULT_BOARDS; setBoards(l.length ? l : DEFAULT_BOARDS); },
      (e) => { console.warn("[canvas] boards load failed", e); setBoards(DEFAULT_BOARDS); });
  }, [project]);
  if (!boards) return <p className="mx-5 mt-6 text-[14px] text-text-muted">Reading the boards…</p>;
  return (
    <div className="min-h-0 flex-1 overflow-y-auto pb-8">
      <Group title="Boards" foot="Drawn as on the PC. The pencil at the top right turns drawing on.">
        {boards.map((b) => <Row key={b.id || "first"} icon={<Presentation size={19} />} label={b.name || "Board"} onClick={() => nav.push(<Board storeKey={sceneKey(project, b.id)} />, b.name || "Board")} />)}
      </Group>
    </div>
  );
}

export function Mobile({ cwd = "" }: { cwd?: string }) {
  return <div className="flex h-full min-h-0 flex-col bg-app text-text-primary"><Stack root={<Home cwd={cwd} />} /></div>;
}
