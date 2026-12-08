/**
 * Copy text to the clipboard. `navigator.clipboard` is gated to secure
 * contexts, and the demo deployment runs on plain HTTP, so fall back to a
 * hidden textarea + execCommand there.
 */
export async function copyText(value: string): Promise<void> {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(value);
      return;
    } catch {
      // Permission denied or document not focused: fall through.
    }
  }

  const area = document.createElement("textarea");
  area.value = value;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.opacity = "0";
  document.body.append(area);
  area.select();

  const copied = document.execCommand("copy");
  area.remove();
  if (!copied) throw new Error("copy failed");
}
