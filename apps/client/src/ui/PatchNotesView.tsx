import { useEffect } from "preact/hooks";

import type { PatchNotesEntry } from "../services/patch-notes";

export function PatchNotesView({
  entry,
  locale,
  onConfirm,
}: {
  readonly entry: PatchNotesEntry;
  readonly locale: "de" | "en";
  readonly onConfirm: () => void;
}) {
  const text = locale === "en" ? entry.en : entry.de;

  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === "Enter" || event.key === "Escape") {
        event.preventDefault();
        onConfirm();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
    };
  }, [onConfirm]);

  return (
    <main class="patchnotes" data-testid="patchnotes">
      <div
        class="glass-panel patchnotes__panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="patchnotes-title"
      >
        <p class="text-muted patchnotes__version">
          {locale === "en" ? "Patch notes" : "Patchnotes"} · {entry.version}
        </p>
        <h2 id="patchnotes-title" class="glow-text text-gold">
          {text.title}
        </h2>
        <ul class="patchnotes__list">
          {text.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <div class="patchnotes__actions">
          <button
            type="button"
            class="glass-btn primary"
            data-testid="patchnotes-ok"
            onClick={onConfirm}
          >
            {locale === "en" ? "OK" : "Verstanden"}
          </button>
        </div>
      </div>
    </main>
  );
}
