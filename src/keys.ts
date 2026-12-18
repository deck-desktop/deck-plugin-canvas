// Where a project's boards are kept: the config names of its board list, each board's scene and the pictures beside
// it. Shared by the Canvas tab (plugin.tsx) and its phone view (mobile/Mobile.tsx).

/** Folder-derived key, so the drawer follows the project rather than a workspace uuid. */
export const projectKey = (cwd: string) =>
  `canvas-${(cwd || "home").replace(/[^a-z0-9]+/gi, "-").toLowerCase().replace(/^-|-$/g, "")}`;

/**
 * A project's boards, in tab order, in `<project>-boards`.
 *
 * The first board's id is "" and it is stored under the project key itself, which is where the
 * one board a project had before there could be several already lives: it needs no migration.
 * Every other board is `<project>_<id>` (a project key never holds "_"). No list on disk means
 * the project has only that first board.
 */
export interface BoardRef { id: string; name: string }
export const boardsKey = (project: string) => `${project}-boards`;
export const sceneKey = (project: string, id: string) => (id ? `${project}_${id}` : project);
export const DEFAULT_BOARDS: BoardRef[] = [{ id: "", name: "Board" }];
export const newId = () => Math.random().toString(36).slice(2, 10);
/** A board always shared with a team is a tab id `team:<id>` (teamboards.ts), beside the project's own. */
export const teamOf = (tab: string) => (tab.startsWith("team:") ? tab.slice(5) : null);

/**
 * Pictures live in their own file, `<key>-files`, beside the scene.
 *
 * They used to be inside the scene, as data URLs, so a board with a few screenshots was 13.8MB:
 * re-serialised on every pointer move while drawing (to see whether anything changed) and rewritten
 * 800ms after every stroke. The scene alone is a few kilobytes; pictures change only when one is
 * added, and only then is their file written. A board saved the old way still loads: its pictures
 * are moved to the new file first, before the scene is next saved without them.
 */
export const filesKey = (key: string) => `${key}-files`;

/** What a live share (since removed) kept of a board, `<key>-share-backup`: cleared with the board. */
export const backupKey = (key: string) => `${key}-share-backup`;
