export type PhilosopherState = 'THINKING' | 'HUNGRY' | 'EATING'

export interface DPStep {
  tick: number
  states: PhilosopherState[]
  forkHeldBy: (number | null)[] // index = fork id, value = philosopher holding it
}

export interface DPSimulationResult {
  steps: DPStep[]
  numPhilosophers: number
}

// Binary semaphore guarding one fork
class Semaphore {
  holder: number | null = null
  private queue: number[] = []

  // Returns true if p holds the fork; otherwise p joins the queue
  wait(p: number): boolean {
    if (this.holder === null) this.holder = p
    if (this.holder === p) return true
    if (!this.queue.includes(p)) this.queue.push(p)
    return false
  }

  // Release and hand the fork directly to the next waiter
  signal(): void {
    this.holder = this.queue.shift() ?? null
  }
}

export function simulateDiningPhilosophers(
  numPhilosophers: number,
  thinkDuration: number,
  eatDuration: number,
  totalTicks: number,
): DPSimulationResult {
  const states: PhilosopherState[] = new Array(numPhilosophers).fill('THINKING')
  const timer: number[] = new Array(numPhilosophers).fill(thinkDuration)
  const forks = Array.from({ length: numPhilosophers }, () => new Semaphore())
  const steps: DPStep[] = []

  for (let tick = 0; tick < totalTicks; tick++) {
    for (let p = 0; p < numPhilosophers; p++) {
      const left = p
      const right = (p + 1) % numPhilosophers
      // Lower-numbered fork first: prevents circular wait
      const first = forks[Math.min(left, right)]
      const second = forks[Math.max(left, right)]

      if (states[p] === 'THINKING') {
        if (--timer[p] <= 0) states[p] = 'HUNGRY'
      } else if (states[p] === 'HUNGRY') {
        // && ensures we only wait on the second after getting the first
        if (first.wait(p) && second.wait(p)) {
          states[p] = 'EATING'
          timer[p] = eatDuration
        }
      } else if (--timer[p] <= 0) {
        first.signal()
        second.signal()
        states[p] = 'THINKING'
        timer[p] = thinkDuration
      }
    }

    steps.push({ tick, states: [...states], forkHeldBy: forks.map(f => f.holder) })
  }

  return { steps, numPhilosophers }
}