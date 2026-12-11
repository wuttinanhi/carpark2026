import { extractApiErrorMessage } from "@carpark/shared";

/**
 * Aggregated outcome returned after attempting to delete a batch of entity IDs.
 */
export interface BulkDeleteResult {
  deletedIds: number[];
  failedIds: number[];
  lastErrorMessage: string | null;
}

/**
 * Toggles a single numeric ID inside a selection array without mutating the input.
 * @param selectedIds Currently selected IDs.
 * @param targetId ID to add or remove.
 */
export function toggleIdInSelection(
  selectedIds: number[],
  targetId: number,
): number[] {
  if (selectedIds.includes(targetId)) {
    return selectedIds.filter((id) => id !== targetId);
  }
  return [...selectedIds, targetId];
}

/**
 * Selects all visible IDs if any are unselected; otherwise removes all visible IDs from selection.
 * @param selectedIds Currently selected IDs.
 * @param visibleIds Selectable IDs currently rendered in the active view/page.
 */
export function toggleAllVisibleIds(
  selectedIds: number[],
  visibleIds: number[],
): number[] {
  if (visibleIds.length === 0) {
    return selectedIds;
  }
  const allVisibleSelected = visibleIds.every((id) => selectedIds.includes(id));
  if (allVisibleSelected) {
    const visibleSet = new Set(visibleIds);
    return selectedIds.filter((id) => !visibleSet.has(id));
  }
  return Array.from(new Set([...selectedIds, ...visibleIds]));
}

/**
 * Sequentially deletes a list of entity IDs, continuing past individual failures so partial results are reported.
 * @param ids Entity IDs to delete.
 * @param removeById Async API call deleting a single entity by ID.
 * @param fallbackError Fallback message if an error does not include a server message.
 */
export async function runBulkDelete(
  ids: number[],
  removeById: (id: number) => Promise<unknown>,
  fallbackError: string,
): Promise<BulkDeleteResult> {
  const deletedIds: number[] = [];
  const failedIds: number[] = [];
  let lastErrorMessage: string | null = null;

  for (const id of ids) {
    try {
      await removeById(id);
      deletedIds.push(id);
    } catch (error) {
      failedIds.push(id);
      lastErrorMessage = extractApiErrorMessage(error, fallbackError);
    }
  }

  return { deletedIds, failedIds, lastErrorMessage };
}
