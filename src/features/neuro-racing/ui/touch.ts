import type { Action, Input } from '../engine/input'

export class TouchControls {
  private stickId: number | null = null
  private lookId: number | null = null
  private origin = { x: 0, y: 0 }
  private last = { x: 0, y: 0 }
  private readonly stick: HTMLElement
  private readonly knob: HTMLElement
  private readonly cleanups: Array<() => void> = []

  constructor(
    container: HTMLElement,
    uiRoot: HTMLElement,
    canvas: HTMLCanvasElement,
    private readonly input: Input,
    private readonly active: () => boolean
  ) {
    const layer = uiRoot.querySelector<HTMLElement>('.touch')!
    this.stick = layer.querySelector('.touch-stick')!
    this.knob = this.stick.querySelector('i')!
    const radius = () => Math.min(56, Math.max(40, Math.min(window.innerWidth, window.innerHeight) * 0.13))
    const enable = () => container.classList.add('has-touch')
    if (window.matchMedia('(pointer: coarse)').matches) enable()

    const on = <K extends keyof WindowEventMap>(
      target: Window | HTMLElement,
      type: K,
      fn: (e: WindowEventMap[K]) => void,
      opts?: AddEventListenerOptions
    ) => {
      target.addEventListener(type, fn as EventListener, opts)
      this.cleanups.push(() => target.removeEventListener(type, fn as EventListener, opts))
    }

    on(window, 'touchstart', enable, { once: true, passive: true })
    on(
      window,
      'pointerdown',
      (e) => {
        if (e.pointerType === 'touch') {
          enable()
          this.input.method = 'touch'
        }
      },
      { capture: true }
    )

    on(canvas, 'pointerdown', (e) => {
      if (e.pointerType !== 'touch' || !this.active()) return
      if (e.clientX < window.innerWidth * 0.45 && this.stickId === null) {
        this.stickId = e.pointerId
        this.origin = { x: e.clientX, y: e.clientY }
        this.stick.style.left = `${e.clientX}px`
        this.stick.style.top = `${e.clientY}px`
        this.stick.classList.add('is-active')
      } else if (this.lookId === null) {
        this.lookId = e.pointerId
        this.last = { x: e.clientX, y: e.clientY }
      }
    })

    on(window, 'pointermove', (e) => {
      if (e.pointerId === this.stickId) {
        const r = radius()
        let dx = e.clientX - this.origin.x
        let dy = e.clientY - this.origin.y
        const len = Math.hypot(dx, dy)
        if (len > r) {
          dx = (dx / len) * r
          dy = (dy / len) * r
        }
        this.knob.style.transform = `translate(${dx}px, ${dy}px)`
        this.input.setTouchMove(dx / r, -dy / r)
      } else if (e.pointerId === this.lookId) {
        this.input.addTouchLook(e.clientX - this.last.x, e.clientY - this.last.y)
        this.last = { x: e.clientX, y: e.clientY }
      }
    })

    const resetStick = () => {
      this.stickId = null
      this.knob.style.transform = ''
      this.stick.classList.remove('is-active')
      this.input.setTouchMove(0, 0)
    }

    const end = (e: PointerEvent) => {
      if (e.pointerId === this.stickId) resetStick()
      if (e.pointerId === this.lookId) this.lookId = null
    }
    on(window, 'pointerup', end)
    on(window, 'pointercancel', end)
    on(window, 'blur', () => {
      if (this.stickId !== null) resetStick()
      this.lookId = null
      for (const btn of layer.querySelectorAll<HTMLElement>('[data-touch]')) {
        if (btn.classList.contains('is-down')) {
          btn.classList.remove('is-down')
          this.input.setTouchButton(btn.dataset.touch as Action, false)
        }
      }
    })

    for (const btn of layer.querySelectorAll<HTMLElement>('[data-touch]')) {
      const action = btn.dataset.touch as Action
      const down = (e: PointerEvent) => {
        e.preventDefault()
        btn.setPointerCapture(e.pointerId)
        btn.classList.add('is-down')
        this.input.setTouchButton(action, true)
      }
      const up = () => {
        btn.classList.remove('is-down')
        this.input.setTouchButton(action, false)
      }
      btn.addEventListener('pointerdown', down)
      btn.addEventListener('pointerup', up)
      btn.addEventListener('pointercancel', up)
      this.cleanups.push(() => {
        btn.removeEventListener('pointerdown', down)
        btn.removeEventListener('pointerup', up)
        btn.removeEventListener('pointercancel', up)
      })
    }
  }

  dispose(): void {
    for (const off of this.cleanups) off()
    this.cleanups.length = 0
  }
}
