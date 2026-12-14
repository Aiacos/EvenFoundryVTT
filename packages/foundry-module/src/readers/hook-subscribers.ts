/**
 * Foundry hook subscribers — character / target deltas for the direct projector.
 *
 * Registers Foundry hooks that observe game state changes and push delta payloads
 * through the injected `emitFn` (the projector's `pushDelta`, ADR-0016; a spy in tests).
 *
 * Hooks registered:
 * 1. `updateActor`  → `character.delta` (HP, AC, conditions, exhaustion)
 * 2. `targetToken`  → `combat.targets` (FOUN-04 read-side)
 *
 * Map/scene changes, combat tracker changes and chat log events are pushed by the
 * projector itself because they need per-device filtering (visible tokens, hidden
 * combatants and enemy HP, whisper recipients).
 *
 * Read-only contract: no `actor.update()`, no `game.settings.set()`, no
 * `combat.advance()`. Performance (D-2.15 zero polling): push-only via hooks.
 * The `updateActor` guard (changes.system?.attributes or changes.statuses) prevents
 * spurious emits on unrelated actor changes (e.g. macro flag updates).
 *
 * @see 02-CONTEXT.md D-2.14 (hook list), D-2.15 (zero polling)
 * @see packages/foundry-module/src/direct/projector.ts (emitFn implementation)
 */

import { CHARACTER_DELTA_TYPE, COMBAT_TARGETS_DELTA_TYPE } from '@evf/shared-protocol';
import { getCharacterSnapshot } from './character-reader.js';

/** `system` sub-objects of an actor whose change is visible on the glasses. */
const SHOWN_SYSTEM_KEYS = ['attributes', 'spells', 'resources'] as const;

/**
 * Hooks of the documents embedded in an actor that the character snapshot reads.
 *
 * @see https://foundryvtt.com/api/modules/hookEvents.html — `createDocument` / `updateDocument` /
 *   `deleteDocument`: "Substitute the Document name in the hook event" (read 2026-12-07, v13 + v14)
 */
const EMBEDDED_HOOKS = [
  'createItem',
  'updateItem',
  'deleteItem',
  'createActiveEffect',
  'updateActiveEffect',
  'deleteActiveEffect',
] as const;

/** Window in which the embedded-document changes of one actor become one snapshot (ms). */
export const EMBEDDED_COALESCE_MS = 100;

/** A document as far as its owner chain goes. */
interface EmbeddedDocument {
  id?: unknown;
  documentName?: unknown;
  constructor?: { documentName?: unknown };
  parent?: EmbeddedDocument | null;
}

/**
 * Type name of a document: the API documents `documentName` on the class (static); the
 * instance getter is read first because it is what Foundry code uses.
 *
 * @see https://foundryvtt.com/api/classes/foundry.abstract.Document.html — `documentName`, `parent`
 */
function documentName(document: EmbeddedDocument): unknown {
  return document.documentName ?? document.constructor?.documentName;
}

/** Id of the actor an item or effect belongs to (an effect may sit on an item of the actor). */
function owningActorId(document: unknown): string | null {
  let owner = (document as EmbeddedDocument | null)?.parent ?? null;
  if (owner !== null && documentName(owner) === 'Item') owner = owner.parent ?? null;
  if (owner === null || documentName(owner) !== 'Actor') return null;
  return typeof owner.id === 'string' ? owner.id : null;
}

/**
 * Function that emits a typed delta to the paired G2 devices.
 *
 * Injected from `module.ts` — the concrete implementation is the projector's
 * `pushDelta` (sealed envelopes on the Foundry socket relay). Tests inject a spy.
 *
 * Must be fire-and-forget (returns void, not Promise<void>): hook callbacks
 * are synchronous; the emit happens in the background. Errors are logged
 * but never re-thrown.
 */
export type EmitFn = (type: string, payload: unknown) => void;

/**
 * Whether some welcomed device projects `actorId` right now (the projector's
 * `isProjected`). Every client runs these hooks, most with no device at all: a full
 * character snapshot is built only for an actor someone is looking at.
 */
export type IsProjectedFn = (actorId: string) => boolean;

// ─── Hook handlers ─────────────────────────────────────────────────────────────

/**
 * Handles the `updateActor` hook.
 *
 * Guard: only emit if the changed fields include HP, AC, statuses, or exhaustion.
 * This prevents spurious emits for unrelated actor changes (e.g. flag updates,
 * folder changes). The `changes` parameter is a partial diff object.
 *
 * @param actor   - The actor document (post-update)
 * @param changes - Partial diff of what changed (noUncheckedIndexedAccess-safe checks)
 * @param emitFn  - Delta emission function
 * @param isProjected - Skips actors no device projects (no snapshot built)
 */
function handleUpdateActor(
  actor: FoundryActor,
  changes: unknown,
  emitFn: EmitFn,
  isProjected: IsProjectedFn,
): void {
  // Type-guard: changes must be an object for attribute inspection
  if (typeof changes !== 'object' || changes === null || !isProjected(actor.id)) {
    return;
  }

  const changesObj = changes as Record<string, unknown>;

  // Emit only when something the glasses show changed (D-2.15 performance guard): HP, AC
  // and exhaustion (`system.attributes`), spell slots (`system.spells`) and class resources
  // (`system.resources`). A bare `system` change without them (a flag, currency) is skipped.
  const statusesChanged = 'statuses' in changesObj;
  const systemObj =
    typeof changesObj.system === 'object' && changesObj.system !== null
      ? (changesObj.system as Record<string, unknown>)
      : null;
  const shownChanged =
    systemObj !== null &&
    SHOWN_SYSTEM_KEYS.some((key) => typeof systemObj[key] === 'object' && systemObj[key] !== null);

  if (!shownChanged && !statusesChanged) {
    return;
  }

  const snapshot = getCharacterSnapshot(actor.id);
  if (snapshot !== null) {
    emitFn(CHARACTER_DELTA_TYPE, snapshot);
  }
}

/**
 * Handles the `targetToken` hook (FOUN-04 — read-side observation).
 *
 * Emits `combat.targets` with the user's current target set.
 * Read-only in Phase 2: we observe targets but never call `setTargets()`.
 * Write path (setTargets mutation) deferred to Phase 7.
 *
 * @param user     - The Foundry user who changed their targets
 * @param token    - The token that was targeted/untargeted
 * @param targeted - Whether the token was targeted (true) or untargeted (false)
 * @param emitFn   - Delta emission function
 */
function handleTargetToken(user: unknown, token: unknown, targeted: unknown, emitFn: EmitFn): void {
  if (typeof user !== 'object' || user === null) {
    return;
  }

  const userDoc = user as FoundryUser;
  const userId = userDoc.id;

  // Read current targets from the user's targets Set (game.user.targets)
  const targets = Array.from(userDoc.targets).map((t: FoundryToken) => ({
    tokenId: t.id,
    actorId: t.document.actorId,
    name: t.name,
  }));

  // Suppress unused variable warnings — hook args are needed for TS signature
  void token;
  void targeted;

  emitFn(COMBAT_TARGETS_DELTA_TYPE, { userId, targets });
}

// ─── Registration ──────────────────────────────────────────────────────────────

/**
 * Registers the character / target Foundry hook subscribers.
 *
 * Returns a cleanup function that calls `Hooks.off(id)` for all registered hooks.
 * Call the cleanup function to deregister (e.g. on module teardown or in tests).
 *
 * @param emitFn - Delta emission function (injected; fire-and-forget)
 * @param isProjected - Whether a welcomed device shows an actor (`updateActor` guard)
 * @returns Cleanup function that removes all registered hooks
 *
 * @example
 * ```ts
 * // module.ts ready hook:
 * const cleanup = registerHookSubscribers(projector.pushDelta, (id) => projector.isProjected(id));
 * // On teardown (rarely needed in Foundry modules):
 * cleanup();
 * ```
 */
export function registerHookSubscribers(emitFn: EmitFn, isProjected: IsProjectedFn): () => void {
  const hookIds: number[] = [];

  // Items (uses, quantity, equipped, prepared) and effects (conditions, concentration) are
  // documents embedded in the actor: `updateActor` never fires for them. One snapshot per
  // actor per burst — a long rest touches every item at once.
  const pending = new Map<string, ReturnType<typeof setTimeout>>();
  const onEmbedded = (document: unknown): void => {
    const actorId = owningActorId(document);
    if (actorId === null || !isProjected(actorId) || pending.has(actorId)) return;
    pending.set(
      actorId,
      setTimeout(() => {
        pending.delete(actorId);
        const snapshot = getCharacterSnapshot(actorId);
        if (snapshot !== null) emitFn(CHARACTER_DELTA_TYPE, snapshot);
      }, EMBEDDED_COALESCE_MS),
    );
  };
  for (const hook of EMBEDDED_HOOKS) hookIds.push(Hooks.on(hook, onEmbedded));

  hookIds.push(
    Hooks.on('updateActor', (actor: unknown, changes: unknown) => {
      handleUpdateActor(actor as FoundryActor, changes, emitFn, isProjected);
    }),
  );

  hookIds.push(
    Hooks.on('targetToken', (user: unknown, token: unknown, targeted: unknown) => {
      handleTargetToken(user, token, targeted, emitFn);
    }),
  );

  // Cleanup: deregister all hooks
  return () => {
    for (const timer of pending.values()) clearTimeout(timer);
    pending.clear();
    for (const id of hookIds) {
      Hooks.off(id);
    }
  };
}
