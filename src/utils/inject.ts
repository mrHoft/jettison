import { logErrorStack } from "~/utils/debug"

/* Usage:
// First setup
injector.createInstance(Service, props)

// Later, replace with different parameters
injector.setProvider(Service, injector.createProvider(Service, newProps))
// OR
injector.setProvider(Service, () => new Service(newProps))

const service = inject(Service)
 */

class Injector {
  private static instance: Injector
  private providers = new Map<Constructor<unknown>, Provider<unknown>>()
  private instances = new Map<Constructor<unknown>, unknown>()

  public static getInstance(): Injector {
    if (!Injector.instance) {
      Injector.instance = new Injector()
    }
    return Injector.instance
  }

  public setProvider<T>(token: Constructor<T>, provider: Provider<T>): void {
    this.providers.set(token, provider as Provider<unknown>)
  }

  public setInstance<T extends Constructor>(token: T, instance: InstanceType<T>) {
    if (this.instances.has(token)) {
      logErrorStack(new Error(`Instance for ${token.name} is already registered.`))
      return
    }
    this.instances.set(token, instance)
    this.setProvider(token, () => instance)
  }

  public removeInstance<T extends Constructor>(token: T) {
    this.instances.delete(token)
    this.providers.delete(token)
  }

  public get<T>(token: Constructor<T>): T {
    if (this.instances.has(token)) {
      return this.instances.get(token) as T
    }
    if (this.providers.has(token)) {
      logErrorStack(new Error(`Auto create instance for ${token.name}.`))
      const provider = this.providers.get(token) as Provider<T>
      const instance = provider()
      this.instances.set(token, instance)
      return instance
    }
    throw new Error(`No provider found for ${token.name}`)
  }

  public createInstance<T extends Constructor>(token: T, ...args: ConstructorParameters<T>): InstanceType<T> {
    const instance = new token(...args) as InstanceType<T>
    this.instances.set(token, instance)
    this.setProvider(token, () => instance)
    return instance
  }

  public createProvider<T extends Constructor>(token: T, ...args: ConstructorParameters<T>): Provider<InstanceType<T>> {
    const instance = new token(...args) as InstanceType<T>
    return () => instance
  }

  public has<T>(token: Constructor<T>): boolean {
    return this.providers.has(token) || this.instances.has(token)
  }

  public clear(): void {
    this.providers.clear()
    this.instances.clear()
  }
}

export const injector = Injector.getInstance()
export const inject = <T>(token: Constructor<T>): T => {
  let instance = null
  try {
    instance = injector.get(token)
  } catch {
    logErrorStack(new Error(`Fail to inject ${token.name}.`))
  }
  return instance as T
}

type Constructor<T = object> = new (..._args: any[]) => T
type Provider<T> = () => T

export function Injectable<T extends Constructor>(constructor: T): T {
  if (!injector.has(constructor)) {
    injector.setProvider(constructor, () => new constructor())
  }

  return constructor
}
