// Canvas on Deck's phone app (the `Mobile` export): this project's boards, each drawn by the PC tab's own board
// (plugin.tsx's Board), so the phone has what the PC has: the grid and snapping, the light or dark look, a board's buttons
// and the save as you draw. Sharing a board with a team is the PC's, and a button that types into a terminal says so.
import { useEffect, useState } from "react";
import { Presentation } from "lucide-react";
import { configRead } from "../../shim/bridge.js";
import { Group, Row, Stack, toast, useNav } from "../../shim/mobile.js";
import { boardsKey, DEFAULT_BOARDS, projectKey, sceneKey, type BoardRef } from "../keys";
import { Board } from "../plugin";

const toTerminal = (label: string) => toast(`"${label}" runs in a terminal on the PC: press it there.`);

function Home({ cwd }: { cwd: string }) {
  const nav = useNav();
  const project = projectKey(cwd);
  const [boards, setBoards] = useState<BoardRef[] | null>(null);
  useEffect(() => {
    configRead(boardsKey(project)).then((t) => { const l: BoardRef[] = t.trim() ? JSON.parse(t) : DEFAULT_BOARDS; setBoards(l.length ? l : DEFAULT_BOARDS); },
      (e) => { console.warn("[canvas] boards load failed", e); setBoards(DEFAULT_BOARDS); });
  }, [project]);
  if (!boards) return <p className="mx-5 mt-6 text-[14px] text-text-muted">Reading the boards…</p>;
  const open = (b: BoardRef) => nav.push(
    <div className="flex min-h-0 flex-1"><Board storeKey={sceneKey(project, b.id)} phone runInTerminal={toTerminal} teams={[]} team="" here={[]} onShare={() => {}} /></div>,
    b.name || "Board");
  return (
    <div className="min-h-0 flex-1 overflow-y-auto pb-8">
      <Group title="Boards">
        {boards.map((b) => <Row key={b.id || "first"} icon={<Presentation size={19} />} label={b.name || "Board"} onClick={() => open(b)} />)}
      </Group>
    </div>
  );
}

export function Mobile({ cwd = "" }: { cwd?: string }) {
  return <div className="flex h-full min-h-0 flex-col bg-app text-text-primary"><Stack root={<Home cwd={cwd} />} /></div>;
}
