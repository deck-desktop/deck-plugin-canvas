// Canvas on Deck's phone app (the `Mobile` export): this project's boards, to open, add, rename, duplicate and delete as
// the PC tab's tabs do, each drawn by the PC tab's own board (plugin.tsx's Board), so the phone has what the PC has: the
// grid and snapping, the light or dark look, a board's buttons and the save as you draw. Sharing a board with a team is
// the PC's, and a button that types into a terminal says so.
import { useEffect, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { Copy, MoreHorizontal, Pencil, Plus, Presentation, Trash2 } from "lucide-react";
import { configRead, configWrite } from "../../shim/bridge.js";
import { Button, Group, Row, Sheet, Stack, toast, useNav } from "../../shim/mobile.js";
import { backupKey, boardsKey, DEFAULT_BOARDS, filesKey, newId, projectKey, sceneKey, type BoardRef } from "../keys";
import { Board } from "../plugin";

const toTerminal = (label: string) => toast(`"${label}" runs in a terminal on the PC: press it there.`);
const field = "h-11 w-full rounded-[10px] border border-subtle bg-app px-3 text-[16px] text-text-primary outline-none focus:border-[var(--accent)]";
const warn = (what: string) => (e: unknown) => console.warn(`[canvas] ${what} failed`, e);

/** What can be done to one board, in a sheet: rename it, duplicate it, delete it (behind a second press). */
function BoardSheet({ b, onRename, onDuplicate, onDelete, onClose }: {
  b: BoardRef; onRename: (name: string) => void; onDuplicate: () => void; onDelete: () => void; onClose: () => void;
}) {
  const [name, setName] = useState(b.name || "Board");
  const [sure, setSure] = useState(false);
  return (
    <Sheet title={b.name || "Board"} onClose={onClose}>
      <form className="flex gap-2 px-4 pb-3" onSubmit={(e) => { e.preventDefault(); if (name.trim()) { onRename(name.trim()); onClose(); } }}>
        <input value={name} onChange={(e) => setName(e.target.value)} aria-label="Name" className={field} />
        <Button type="submit" icon={<Pencil size={16} />} disabled={!name.trim() || name.trim() === b.name}>Rename</Button>
      </form>
      <div className="flex flex-col gap-2 px-4 pb-[max(16px,env(safe-area-inset-bottom))]">
        <Button icon={<Copy size={17} />} onClick={() => { onDuplicate(); onClose(); }} className="w-full">Duplicate</Button>
        {sure
          ? <Button kind="danger" icon={<Trash2 size={17} />} onClick={() => { onDelete(); onClose(); }} className="w-full">Delete the drawing and its pictures</Button>
          : <Button kind="danger" icon={<Trash2 size={17} />} onClick={() => setSure(true)} className="w-full">Delete</Button>}
      </div>
    </Sheet>
  );
}

function Home({ cwd }: { cwd: string }) {
  const nav = useNav();
  const project = projectKey(cwd);
  const [boards, setBoards] = useState<BoardRef[] | null>(null);
  const [menu, setMenu] = useState<BoardRef | null>(null);
  useEffect(() => {
    configRead(boardsKey(project)).then((t) => { const l: BoardRef[] = t.trim() ? JSON.parse(t) : DEFAULT_BOARDS; setBoards(l.length ? l : DEFAULT_BOARDS); },
      (e) => { warn("boards load")(e); setBoards(DEFAULT_BOARDS); });
  }, [project]);
  if (!boards) return <p className="mx-5 mt-6 text-[14px] text-text-muted">Reading the boards…</p>;
  const save = (next: BoardRef[]) => { setBoards(next); configWrite(boardsKey(project), JSON.stringify(next)).catch(warn("boards save")); };
  const freeName = (base: string) => { let n = base; for (let i = 2; boards.some((b) => b.name === n); i++) n = `${base} ${i}`; return n; };
  const open = (b: BoardRef) => nav.push(
    <div className="flex min-h-0 flex-1"><Board storeKey={sceneKey(project, b.id)} phone runInTerminal={toTerminal} teams={[]} team="" here={[]} onShare={() => {}} /></div>,
    b.name || "Board");
  const add = () => { const b = { id: newId(), name: freeName("Board") }; save([...boards, b]); open(b); };
  // From what is saved, as the PC's Duplicate.
  const duplicate = async (b: BoardRef) => {
    const from = sceneKey(project, b.id), copy = { id: newId(), name: freeName(`${b.name || "Board"} copy`) }, to = sceneKey(project, copy.id);
    const [scene, files] = await Promise.all([configRead(from).catch(() => ""), configRead(filesKey(from)).catch(() => "")]);
    await configWrite(to, scene).catch(warn("board copy save"));
    if (files.trim()) await configWrite(filesKey(to), files).catch(warn("board copy save"));
    const next = [...boards]; next.splice(next.findIndex((x) => x.id === b.id) + 1, 0, copy);
    save(next);
    toast(`Made ${copy.name}`);
  };
  // As the PC's Delete: the scene, its pictures and any old share backup go, and the last board is left empty rather than gone.
  const remove = (b: BoardRef) => {
    const key = sceneKey(project, b.id);
    for (const k of [key, filesKey(key), backupKey(key)]) configWrite(k, "").catch(warn("board delete"));
    const rest = boards.filter((x) => x.id !== b.id);
    save(rest.length ? rest : DEFAULT_BOARDS);
    toast(`Deleted ${b.name || "the board"}`);
  };
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto pb-6">
        <Group title="Boards">
          {boards.map((b) => (
            <Row key={b.id || "first"} icon={<Presentation size={19} />} label={b.name || "Board"} onClick={() => open(b)}
              right={<button aria-label={`More for ${b.name || "Board"}`} onClick={(e) => { e.stopPropagation(); setMenu(b); }}
                className="grid place-items-center rounded-full text-text-muted active:bg-white/10" style={{ width: 40, height: 40 }}><MoreHorizontal size={20} /></button>} />
          ))}
        </Group>
      </div>
      <div className="shrink-0 px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-2">
        <Button kind="primary" icon={<Plus size={18} />} onClick={add} className="w-full">New board</Button>
      </div>
      <AnimatePresence>
        {menu && <BoardSheet b={menu} onClose={() => setMenu(null)} onRename={(name) => save(boards.map((x) => (x.id === menu.id ? { ...x, name } : x)))}
          onDuplicate={() => void duplicate(menu)} onDelete={() => remove(menu)} />}
      </AnimatePresence>
    </div>
  );
}

export function Mobile({ cwd = "" }: { cwd?: string }) {
  return <div className="flex h-full min-h-0 flex-col bg-app text-text-primary"><Stack root={<Home cwd={cwd} />} /></div>;
}
