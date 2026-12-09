import {
  onScopeDispose,
  watch,
  type Ref,
} from "vue";

import {
  environment,
  environmentEstablished,
} from "@/core/services/environment/environmentState";

import {
  readDataJson,
  writeDataJson,
} from "@/core/services/storage/dataStore";

import { log } from "@/core/utils/logger";

import type { Crossword } from "@/features/crosswords/contracts/crossword";

import {
  progressFile,
  progressJson,
  readProgress,
} from "@/features/crosswords/contracts/progress";

import {
  cellsOfRevealed,
  lettersFromRows,
  revealedFromCells,
  rowsOfLetters,
  saveLocalProgress,
  type LocalProgress,
} from "@/features/crosswords/services/letterStore";

/* =========================
   Progress synchronised through the store

   Every change is kept on the device at once, then written in
   the store at most every few seconds, and when the app goes
   to the background or the puzzle is closed
   (docs/games-contract.md §5). Offline, changes wait on the
   device (« pending ») and are sent once connected.

   The store copy is read when the puzzle opens, when the app
   returns to the foreground and once connected: the more
   recent of the two copies wins (updatedAt), as « the last
   write wins ».
========================= */

const WRITE_DELAY_MS = 3000;

function newer(
  a: string,
  b: string | null
): boolean {
  return b === null || Date.parse(a) > Date.parse(b);
}

export function useProgressSync(
  crossword: Crossword,
  player: string,
  initial: LocalProgress,
  letters: Ref<string[][]>,
  revealed: Ref<boolean[][]>,
  completedAt: Ref<string | null>
) {
  const local: LocalProgress = {
    ...initial,
  };

  let timer: number | undefined;
  let writing = false;
  let writeAgain = false;

  /* Set while a store copy replaces the letters: not a change of the player. */
  let applyingStore = false;

  function keepLocal() {
    local.letters = letters.value;
    local.revealed = revealed.value;
    local.completedAt = completedAt.value;

    saveLocalProgress(crossword, player, local);
  }

  async function write() {
    window.clearTimeout(timer);
    timer = undefined;

    const device =
      environment.value?.device;

    if (!local.pending || !device || !environmentEstablished()) {
      return;
    }

    if (writing) {
      writeAgain = true;
      return;
    }

    writing = true;

    const sent =
      local.updatedAt ?? new Date().toISOString();

    try {
      await writeDataJson(
        progressFile(player, crossword.id),
        progressJson({
          id: crossword.id,
          updatedAt: sent,
          device,
          letters: rowsOfLetters(local.letters),
          revealed: cellsOfRevealed(local.revealed),
          completedAt: local.completedAt,
        })
      );

      if (local.updatedAt === sent) {
        local.pending = false;
        keepLocal();
      }

    } catch (err) {
      log.warn("[Crosswords] progress not written", err);

    } finally {
      writing = false;

      if (writeAgain) {
        writeAgain = false;
        void write();
      }
    }
  }

  async function read() {
    if (!environmentEstablished()) {
      return;
    }

    let raw: unknown;

    try {
      raw = await readDataJson(progressFile(player, crossword.id));

    } catch (err) {
      log.warn("[Crosswords] progress not read", err);
      return;
    }

    const stored =
      raw === null
        ? null
        : readProgress(raw, crossword);

    if (stored && newer(stored.updatedAt, local.updatedAt)) {
      applyingStore = true;

      local.updatedAt = stored.updatedAt;
      local.pending = false;

      letters.value = lettersFromRows(crossword, stored.letters);
      revealed.value = revealedFromCells(crossword, stored.revealed);
      completedAt.value = stored.completedAt;

    } else if (local.pending) {
      await write();
    }
  }

  watch(
    [letters, revealed, completedAt],

    () => {
      if (applyingStore) {
        applyingStore = false;
        keepLocal();
        return;
      }

      local.updatedAt = new Date().toISOString();
      local.pending = true;
      keepLocal();

      window.clearTimeout(timer);
      timer = window.setTimeout(() => void write(), WRITE_DELAY_MS);
    },

    {
      deep: true,
    }
  );

  /* Connection established after an offline start. */
  watch(
    environment,

    info => {
      if (info) {
        void read();
      }
    }
  );

  function onVisibilityChange() {
    if (document.visibilityState === "visible") {
      void read();
    } else {
      void write();
    }
  }

  document.addEventListener("visibilitychange", onVisibilityChange);

  onScopeDispose(() => {
    document.removeEventListener("visibilitychange", onVisibilityChange);
    void write();
  });

  void read();
}
