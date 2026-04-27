import { useEffect, useRef, useCallback } from 'react';
import { useBoardStore } from '@/stores/boardStore';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/lib/auth';
import { encodeBoardPayload, decodeBoardPayload, quickHash } from '@/lib/boardCompression';

/**
 * Module-level guards (survive component remounts within the same SPA session).
 * Without these, navigating away from /learning/board and back would trigger
 * another full cloud fetch + setState, replacing the boards array reference and
 * remounting every BoardCard — which looks like the page is "flickering /
 * reloading" to the user.
 */
const sessionLoadedForUser = new Set<string>();
const sessionLastSynced: Record<string, string> = {}; // boardId -> updatedAt
const sessionLastHash: Record<string, string> = {}; // boardId -> payload hash

interface BoardCloudPayload {
  board: {
    id: string;
    title: string;
    createdAt: string;
    updatedAt: string;
    pages?: { id: string; boardId: string; order: number }[];
  };
  widgets: any[];
  strokes: any[];
  shapes: any[];
  notes: Record<string, string>;
  tasks: any[];
}

/**
 * Smart board cloud sync hook.
 * 
 * Strategy:
 * - localStorage = primary (instant UX, offline works)
 * - Cloud = backup + cross-device sync
 * - Sync triggers:
 *   1. Debounced after any state change (5s idle)
 *   2. Immediate on page hide (tab switch, close)
 *   3. Immediate on beforeunload
 * - On mount: fetch cloud data, merge (newer wins)
 * - Per-board granularity: only changed boards sync
 */
export function useBoardSync() {
  const { user } = useAuth();
  const syncTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Per-session (module-level) — survives component remounts so navigating
  // back to the dashboard doesn't trigger another full cloud refetch + replace.
  const lastSyncedRef = useRef(sessionLastSynced); // boardId -> updatedAt
  const lastHashRef = useRef(sessionLastHash); // boardId -> payload hash
  const isSyncingRef = useRef(false);

  // Collect data for a specific board from the store
  const collectBoardData = useCallback((boardId: string): BoardCloudPayload | null => {
    const state = useBoardStore.getState();
    const board = state.boards.find(b => b.id === boardId);
    if (!board) return null;

    return {
      board: {
        id: board.id,
        title: board.title,
        createdAt: board.createdAt,
        updatedAt: board.updatedAt,
        pages: board.pages,
      },
      widgets: state.widgets.filter(w => w.boardId === boardId),
      strokes: state.drawingStrokes.filter(s => s.boardId === boardId),
      shapes: state.canvasShapes.filter(s => s.boardId === boardId),
      notes: Object.fromEntries(
        Object.entries(state.notes).filter(([key]) =>
          state.widgets.some(w => w.id === key && w.boardId === boardId)
        )
      ),
      tasks: state.tasks.filter(t => t.boardId === boardId),
    };
  }, []);

  // Push a single board to cloud
  const syncBoardToCloud = useCallback(async (boardId: string) => {
    if (!user) return;

    const payload = collectBoardData(boardId);
    if (!payload) return;

    // Skip identical payloads — saves a write + bandwidth on no-op syncs
    const hash = quickHash(payload);
    if (lastHashRef.current[boardId] === hash) {
      lastSyncedRef.current[boardId] = payload.board.updatedAt;
      return;
    }

    try {
      // Try gzip; falls back to raw JSON automatically on unsupported browsers
      const encoded = await encodeBoardPayload(payload);

      const { error } = await supabase
        .from('board_cloud_data')
        .upsert(
          {
            user_id: user.id,
            board_id: boardId,
            title: payload.board.title,
            data: encoded as any,
            version: Date.now(),
          },
          { onConflict: 'user_id,board_id' }
        );

      if (error) {
        console.error('[BoardSync] Cloud save error:', error.message);
      } else {
        lastSyncedRef.current[boardId] = payload.board.updatedAt;
        lastHashRef.current[boardId] = hash;
      }
    } catch (err) {
      console.error('[BoardSync] Network error:', err);
    }
  }, [user, collectBoardData]);

  // Sync all dirty boards
  const syncDirtyBoards = useCallback(async () => {
    if (!user || isSyncingRef.current) return;
    isSyncingRef.current = true;

    const state = useBoardStore.getState();
    const dirtyBoards = state.boards.filter(b => {
      const lastSynced = lastSyncedRef.current[b.id];
      return !lastSynced || lastSynced !== b.updatedAt;
    });

    for (const board of dirtyBoards) {
      await syncBoardToCloud(board.id);
    }

    isSyncingRef.current = false;
  }, [user, syncBoardToCloud]);

  // Delete a board from cloud
  const deleteBoardFromCloud = useCallback(async (boardId: string) => {
    if (!user) return;
    try {
      await supabase
        .from('board_cloud_data')
        .delete()
        .eq('user_id', user.id)
        .eq('board_id', boardId);
      delete lastSyncedRef.current[boardId];
    } catch (err) {
      console.error('[BoardSync] Delete error:', err);
    }
  }, [user]);

  // Load cloud data and merge with local (on mount — once per user per session)
  const loadFromCloud = useCallback(async () => {
    if (!user || sessionLoadedForUser.has(user.id)) return;
    sessionLoadedForUser.add(user.id);

    try {
      const { data: cloudBoards, error } = await supabase
        .from('board_cloud_data')
        .select('board_id, title, data, updated_at')
        .eq('user_id', user.id);

      if (error || !cloudBoards?.length) return;

      const state = useBoardStore.getState();
      let hasChanges = false;

      for (const cloud of cloudBoards) {
        const payload = await decodeBoardPayload<BoardCloudPayload>(cloud.data);
        if (!payload?.board) continue;

        const localBoard = state.boards.find(b => b.id === cloud.board_id);
        const cloudTime = new Date(cloud.updated_at).getTime();
        const localTime = localBoard ? new Date(localBoard.updatedAt).getTime() : 0;

        // Cloud is newer or local doesn't exist — restore from cloud
        if (!localBoard || cloudTime > localTime) {
          // Skip the state replacement entirely if the cloud payload is
          // byte-identical to what we already have locally. This prevents
          // re-mounting all BoardCards (and replaying their entrance
          // animations) every time the user navigates back to /learning/board.
          const cloudHash = quickHash(payload);
          const localHash = localBoard ? quickHash({
            board: {
              id: localBoard.id,
              title: localBoard.title,
              createdAt: localBoard.createdAt,
              updatedAt: localBoard.updatedAt,
              pages: localBoard.pages,
            },
            widgets: state.widgets.filter(w => w.boardId === cloud.board_id),
            strokes: state.drawingStrokes.filter(s => s.boardId === cloud.board_id),
            shapes: state.canvasShapes.filter(s => s.boardId === cloud.board_id),
            notes: Object.fromEntries(
              Object.entries(state.notes).filter(([key]) =>
                state.widgets.some(w => w.id === key && w.boardId === cloud.board_id)
              )
            ),
            tasks: state.tasks.filter(t => t.boardId === cloud.board_id),
          }) : null;

          if (localHash !== cloudHash) {
            hasChanges = true;
            useBoardStore.setState(s => {
              const filteredWidgets = s.widgets.filter(w => w.boardId !== cloud.board_id);
              const filteredStrokes = s.drawingStrokes.filter(d => d.boardId !== cloud.board_id);
              const filteredShapes = s.canvasShapes.filter(sh => sh.boardId !== cloud.board_id);
              const filteredTasks = s.tasks.filter(t => t.boardId !== cloud.board_id);
              const filteredBoards = s.boards.filter(b => b.id !== cloud.board_id);

              const oldWidgetIds = new Set(s.widgets.filter(w => w.boardId === cloud.board_id).map(w => w.id));
              const filteredNotes = Object.fromEntries(
                Object.entries(s.notes).filter(([key]) => !oldWidgetIds.has(key))
              );

              return {
                boards: [payload.board as any, ...filteredBoards],
                widgets: [...filteredWidgets, ...(payload.widgets || [])],
                drawingStrokes: [...filteredStrokes, ...(payload.strokes || [])],
                canvasShapes: [...filteredShapes, ...(payload.shapes || [])],
                tasks: [...filteredTasks, ...(payload.tasks || [])],
                notes: { ...filteredNotes, ...(payload.notes || {}) },
              };
            });
          }

          lastHashRef.current[cloud.board_id] = cloudHash;
        }

        // Always mark as synced — local already matches cloud (or was just replaced).
        lastSyncedRef.current[cloud.board_id] = payload.board.updatedAt;
      }

      // Also push local-only boards to cloud
      const cloudBoardIds = new Set(cloudBoards.map(c => c.board_id));
      const localOnlyBoards = state.boards.filter(b => !cloudBoardIds.has(b.id));
      for (const board of localOnlyBoards) {
        await syncBoardToCloud(board.id);
      }
    } catch (err) {
      console.error('[BoardSync] Load error:', err);
    }
  }, [user, syncBoardToCloud]);

  // Debounced sync — triggered by store changes
  const scheduleDebouncedSync = useCallback(() => {
    if (syncTimeoutRef.current) {
      clearTimeout(syncTimeoutRef.current);
    }
    syncTimeoutRef.current = setTimeout(() => {
      syncDirtyBoards();
    }, 15000); // 15s idle (was 5s) — bandwidth savings; immediate sync still happens on tab hide / unload
  }, [syncDirtyBoards]);

  // Subscribe to store changes
  useEffect(() => {
    if (!user) return;

    const unsub = useBoardStore.subscribe(
      (state, prevState) => {
        // Check if boards-related data changed
        if (
          state.boards !== prevState.boards ||
          state.widgets !== prevState.widgets ||
          state.drawingStrokes !== prevState.drawingStrokes ||
          state.canvasShapes !== prevState.canvasShapes ||
          state.notes !== prevState.notes ||
          state.tasks !== prevState.tasks
        ) {
          // Detect deleted boards
          const prevIds = new Set(prevState.boards.map(b => b.id));
          const curIds = new Set(state.boards.map(b => b.id));
          for (const id of prevIds) {
            if (!curIds.has(id)) {
              deleteBoardFromCloud(id);
            }
          }

          // Update board timestamps for changed boards
          scheduleDebouncedSync();
        }
      }
    );

    return () => {
      unsub();
      if (syncTimeoutRef.current) {
        clearTimeout(syncTimeoutRef.current);
      }
    };
  }, [user, scheduleDebouncedSync, deleteBoardFromCloud]);

  // Visibility change — immediate sync on tab hide
  useEffect(() => {
    if (!user) return;

    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        // Cancel debounce and sync immediately
        if (syncTimeoutRef.current) {
          clearTimeout(syncTimeoutRef.current);
          syncTimeoutRef.current = null;
        }
        syncDirtyBoards();
      }
    };

    const handleBeforeUnload = () => {
      // Use sendBeacon-style sync for reliability
      if (syncTimeoutRef.current) {
        clearTimeout(syncTimeoutRef.current);
      }
      // Synchronous-ish push (best effort)
      syncDirtyBoards();
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [user, syncDirtyBoards]);

  // Initial cloud load
  useEffect(() => {
    if (user) {
      loadFromCloud();
    }
  }, [user, loadFromCloud]);

  return { syncNow: syncDirtyBoards };
}
