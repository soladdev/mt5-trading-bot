export class Mutex {
  private static instance: Mutex | null = null;
  private lockQueue: (() => void)[] = [];
  private locked: boolean = false;

  private constructor() {}

  public static getInstance(): Mutex {
    if (!Mutex.instance) {
      Mutex.instance = new Mutex();
    }
    return Mutex.instance;
  }

  public async lock(): Promise<void> {
    // If already locked, we must wait
    if (this.locked) {
      // We return a promise that resolves when the lock can be acquired
      await new Promise<void>(resolve => {
        this.lockQueue.push(resolve);
      });
    }

    // Mark as locked
    this.locked = true;
  }

  public unlock(): void {
    // Process the next request in the queue
    if (this.lockQueue.length > 0) {
      const nextResolve = this.lockQueue.shift();
      nextResolve!(); // Let the next one proceed
    } else {
      // No more locks, mark as unlocked
      this.locked = false;
    }
  }
}
