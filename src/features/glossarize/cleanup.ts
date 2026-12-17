interface ElementWithTippy extends HTMLElement {
  _tippy?: { destroy(): void };
}

// Wrapper the legacy platform Glossarizer (libretextsGlossarizer.js) puts
// around terms, e.g. <div class="glossarizer_replaced">calorimetry</div>.
// That script can run before this bundle removes it, so its wrappers may
// already be in the page (or arrive later) and must be unwrapped back to text.
const LEGACY_TERM_SELECTOR = ".glossarizer_replaced";

function unwrapToText(el: ElementWithTippy): Node | null {
  const parent = el.parentNode;
  if (!parent) return null;
  el._tippy?.destroy();
  parent.replaceChild(document.createTextNode(el.textContent ?? ""), el);
  return parent;
}

// Replace legacy term wrappers under `root` (and `root` itself) with plain
// text, merging the split text nodes back together so multi-word terms can
// match again. Returns the node to scan afterward: `root`, or its parent if
// `root` was itself a legacy wrapper.
export function unwrapLegacyTerms(root: Node): Node {
  const touched = new Set<Node>();
  let scanRoot = root;

  if (root instanceof Element && root.matches(LEGACY_TERM_SELECTOR)) {
    const parent = unwrapToText(root as ElementWithTippy);
    if (parent) {
      touched.add(parent);
      scanRoot = parent;
    }
  }
  if (scanRoot instanceof Element || scanRoot instanceof Document) {
    scanRoot.querySelectorAll<ElementWithTippy>(LEGACY_TERM_SELECTOR).forEach((el) => {
      const parent = unwrapToText(el);
      if (parent) touched.add(parent);
    });
  }

  touched.forEach((node) => node.normalize());
  return scanRoot;
}

// Cleanup previously injected tooltips and spans before re-running.
export function cleanupGlossaryTerms(): void {
  document.querySelectorAll<ElementWithTippy>(".glossary-term").forEach((el) => {
    el._tippy?.destroy();
    el.parentNode?.replaceChild(document.createTextNode(el.textContent ?? ""), el);
  });
  unwrapLegacyTerms(document);
}
