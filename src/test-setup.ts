// Node 25+ exposes a built-in `localStorage` getter that returns a broken Storage
// object when no --localstorage-file is provided (clear/setItem/getItem etc are missing).
// jsdom sets window === globalThis and the property is configurable, so we can
// replace it with a proper in-memory implementation for tests.
class InMemoryStorage implements Storage {
  private _store: Record<string, string> = {}

  get length() { return Object.keys(this._store).length }

  clear() { this._store = {} }

  getItem(key: string): string | null {
    return Object.prototype.hasOwnProperty.call(this._store, key) ? this._store[key] : null
  }

  setItem(key: string, value: string) { this._store[key] = String(value) }

  removeItem(key: string) { delete this._store[key] }

  key(index: number): string | null {
    return Object.keys(this._store)[index] ?? null
  }
}

Object.defineProperty(globalThis, 'localStorage', {
  value: new InMemoryStorage(),
  writable: true,
  configurable: true,
})

Object.defineProperty(globalThis, 'sessionStorage', {
  value: new InMemoryStorage(),
  writable: true,
  configurable: true,
})

// Ensure Blob and File have the .text() method (Node 25 / jsdom compatibility)
if (typeof Blob !== 'undefined' && !Blob.prototype.text) {
  Blob.prototype.text = function(): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result as string)
      reader.onerror = () => reject(reader.error)
      reader.readAsText(this)
    })
  }
}
