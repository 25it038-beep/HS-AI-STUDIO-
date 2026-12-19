export type LoopCallbacks = {
  beforeFrame?: (frameSeconds: number) => void
  step: (stepSeconds: number) => void
  render: (alpha: number, frameSeconds: number) => void
}

export class GameLoop {
  readonly stepSeconds: number
  private accumulator = 0
  private last = 0
  private handle = 0
  private running = false
  paused = false
  private readonly maxFrameSeconds = 0.25

  constructor(private readonly callbacks: LoopCallbacks, stepHz = 60) {
    this.stepSeconds = 1 / stepHz
  }

  start(): void {
    if (this.running) return
    this.running = true
    this.last = performance.now()
    const frame = (now: number) => {
      if (!this.running) return
      this.handle = requestAnimationFrame(frame)
      const frameSeconds = Math.min((now - this.last) / 1000, this.maxFrameSeconds)
      this.last = now
      try {
        this.callbacks.beforeFrame?.(frameSeconds)
        if (!this.paused) {
          this.accumulator += frameSeconds
          while (this.accumulator >= this.stepSeconds) {
            this.callbacks.step(this.stepSeconds)
            this.accumulator -= this.stepSeconds
          }
        }
        this.callbacks.render(this.paused ? 1 : this.accumulator / this.stepSeconds, frameSeconds)
      } catch (error) {
        this.resetAccumulator()
        throw error
      }
    }
    this.handle = requestAnimationFrame(frame)
  }

  stop(): void {
    this.running = false
    cancelAnimationFrame(this.handle)
  }

  resetAccumulator(): void {
    this.accumulator = 0
    this.last = performance.now()
  }
}
