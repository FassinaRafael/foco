/*
 * Checklist items linked to a task carry `data-task-id` in the note's HTML (see
 * components/notes/noteTaskItem.ts). These helpers work on the HTML text with no DOM, so the
 * service worker (which completes tasks from a notification) can use them too.
 */

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * The note HTML with the checklist item linked to `taskId` ticked or unticked. Returns the same
 * text when no item is linked to the task or it already has that state.
 */
export function setLinkedItemChecked(html: string, taskId: string, checked: boolean): string {
  const idAttr = new RegExp(`\\sdata-task-id="${escapeRegExp(taskId)}"`);
  return html.replace(/<li\b[^>]*>/g, (tag) => {
    if (!idAttr.test(tag) || !/\sdata-type="taskItem"/.test(tag)) return tag;
    const value = checked ? "true" : "false";
    return /\sdata-checked="[^"]*"/.test(tag)
      ? tag.replace(/(\sdata-checked=")[^"]*"/, `$1${value}"`)
      : tag.replace(/^<li\b/, `<li data-checked="${value}"`);
  });
}
