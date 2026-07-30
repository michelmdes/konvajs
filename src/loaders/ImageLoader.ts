export class ImageLoader {
  private cache = new Map<string, HTMLImageElement>();

  async preloadAll(urls: string[]): Promise<void> {
    const unique = [...new Set(urls)];
    const results = await Promise.allSettled(
      unique.map((url) => this.loadImage(url))
    );

    results.forEach((result, i) => {
      if (result.status === 'rejected') {
        console.warn(`Image failed to load: ${unique[i]}`, result.reason);
      }
    });
  }

  get(url: string): HTMLImageElement | undefined {
    return this.cache.get(url);
  }

  private loadImage(url: string): Promise<HTMLImageElement> {
    if (this.cache.has(url)) return Promise.resolve(this.cache.get(url)!);

    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        this.cache.set(url, img);
        resolve(img);
      };
      img.onerror = () => reject(new Error(`Failed to load: ${url}`));
      img.src = url;
    });
  }

  destroy(): void {
    this.cache.clear();
  }
}
