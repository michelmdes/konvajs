export class FontLoader {
  private styleEl: HTMLStyleElement | null = null;

  async loadAll(fontCss: string, fontFamilies: string[]): Promise<void> {
    this.injectCss(fontCss);

    const loadPromises = fontFamilies.map((family) =>
      document.fonts.load(`16px "${family}"`).catch((err) => {
        console.warn(`Font "${family}" failed to load:`, err);
      })
    );

    await Promise.all(loadPromises);
    await document.fonts.ready;
  }

  private injectCss(css: string): void {
    if (!css) return;
    const existing = document.querySelector('[data-pupila-fonts]');
    if (existing) {
      existing.textContent = css;
      return;
    }
    this.styleEl = document.createElement('style');
    this.styleEl.setAttribute('data-pupila-fonts', '');
    this.styleEl.textContent = css;
    document.head.appendChild(this.styleEl);
  }

  destroy(): void {
    this.styleEl?.remove();
    this.styleEl = null;
  }
}
