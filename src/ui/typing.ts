/** Whether a key event comes from somewhere the player types (so letter hotkeys stay out of it). */
export function isTyping(target: EventTarget | null): boolean {
  if (!target || typeof (target as { tagName?: unknown }).tagName !== 'string') return false;
  const el = target as unknown as { tagName: string; isContentEditable?: boolean; type?: string };
  const tag = el.tagName.toUpperCase();
  // Sliders, checkboxes and buttons take no text: the game's keys still work with one focused.
  if (tag === 'INPUT')
    return !['range', 'checkbox', 'radio', 'button', 'submit', 'color'].includes(el.type ?? 'text');
  return tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable === true;
}
