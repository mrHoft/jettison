const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

export class StorageLocal {
  protected static _instance: StorageLocal;
  protected static STORE_NAME = 'Maelrift';
  protected _state: Record<string, unknown> = {};

  constructor() {
    if (StorageLocal._instance) return StorageLocal._instance;
    StorageLocal._instance = this;

    if (typeof localStorage !== 'undefined') {
      try {
        const savedState = localStorage.getItem(StorageLocal.STORE_NAME);
        if (savedState) {
          try {
            const parsed: unknown = JSON.parse(savedState);
            if (isRecord(parsed)) {
              this._state = parsed;
            } else {
              console.warn('[StorageLocal] Invalid state, resetting to default');
              localStorage.removeItem(StorageLocal.STORE_NAME);
            }
          } catch (error) {
            console.warn('[StorageLocal] Failed to parse state, resetting to default', error);
            localStorage.removeItem(StorageLocal.STORE_NAME);
          }
        }
      } catch (error) {
        console.warn('[StorageLocal] Failed to read state, resetting to default', error);
        this._state = {};
      }
    }
  }

  public get<T>(key: string) {
    return this.getValue(key) as T | undefined;
  }

  public set<T = Record<string, unknown>>(key: string, value: T | ((_prev: T | undefined) => T)) {
    if (typeof value === 'function') {
      const prev = this.getValue(key) as T | undefined;
      this.setValue(key, (value as (_prev: T | undefined) => T)(prev));
    } else {
      this.setValue(key, value);
    }
    this.emit();
  }

  public push<T = Record<string, unknown>>(key: string, value: T) {
    const prev = this.getValue(key) as T | undefined;
    if (!prev) {
      this.setValue(key, [value]);
    } else {
      if (!Array.isArray(prev)) throw new Error(`${key} is not an array`);
      this.setValue(key, [...prev, value]);
    }
    this.emit();
  }

  protected getState() {
    return this._state;
  }

  protected setState<T extends Record<string, unknown>>(setter: (_prev: T) => T) {
    this._state = setter(this._state as T);
    this.emit();
  }

  protected clearState() {
    this._state = {};
    this.emit();
  }

  protected emit() {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(StorageLocal.STORE_NAME, JSON.stringify(this._state));
      } catch (error) {
        console.warn('[StorageLocal] Failed to persist state', error);
      }
    }
  }

  private setValue = (path: string, value: unknown) => {
    let obj = this._state;
    const arr = path.split('.');
    const last = arr.pop();
    arr.forEach(key => {
      const next = obj[key];
      if (!isRecord(next)) obj[key] = {};
      obj = obj[key] as Record<string, unknown>;
    });
    if (last) obj[last] = value;
  };

  private getValue = (path: string): unknown => {
    return path
      .split('.')
      .reduce<Record<string, unknown> | undefined>((obj, key) => (obj && obj[key] !== undefined ? (obj[key] as Record<string, unknown>) : undefined), this._state);
  };
}
