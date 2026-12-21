const FRAME_FALLBACK = 250

/**
 * Resolves after a frame was rendered and painted, so the Pixi ticker
 * (and other rAF work) gets a chance to run.
 *
 * A bare requestAnimationFrame resumes in the same rendering update, before paint,
 * so the timer inside the callback defers the resume to a later task.
 * The outer timer keeps loading moving in a hidden tab, where rAF is suspended.
 */
export const nextFrame = (): Promise<void> => new Promise((resolve) => {
  let done = false
  const finish = () => {
    if (done) return
    done = true
    resolve()
  }

  requestAnimationFrame(() => setTimeout(finish, 0))
  setTimeout(finish, FRAME_FALLBACK)
})
