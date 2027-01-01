export type PCAction =
  | { type: 'produce'; item: number }
  | { type: 'consume'; item: number }
  | { type: 'blocked-full' }
  | { type: 'blocked-empty' }

export interface PCStep {
  tick: number
  action: PCAction
  buffer: (number | null)[]
  producedCount: number
  consumedCount: number
  semaphores: { mutex: number; empty: number; full: number } // values after this step
  operations: string[] // semaphore operations performed in this step, in order
}

export interface PCSimulationResult {
  steps: PCStep[]
  bufferSize: number
}

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b))

const isPositiveInteger = (n: number) => Number.isInteger(n) && n > 0

export function simulateProducerConsumer(
  bufferSize: number,
  producerSpeed: number,
  consumerSpeed: number,
  totalTicks: number,
): PCSimulationResult {
  // invalid input gives no steps; throwing here would crash the React view
  if (![bufferSize, producerSpeed, consumerSpeed, totalTicks].every(isPositiveInteger)) {
    return { steps: [], bufferSize }
  }

  // one cycle = producerTurns producer turns, then consumerTurns consumer turns
  const divisor = gcd(producerSpeed, consumerSpeed)
  const producerTurns = producerSpeed / divisor
  const consumerTurns = consumerSpeed / divisor

  const buffer: (number | null)[] = new Array(bufferSize).fill(null)
  const steps: PCStep[] = []

  let head = 0 // next slot to consume
  let tail = 0 // next slot to fill
  let producedCount = 0
  let consumedCount = 0

  // simulated semaphores
  let mutex = 1 // exclusive access to the buffer
  let empty = bufferSize // number of free slots
  let full = 0 // number of filled slots

  for (let tick = 0; tick < totalTicks; tick++) {
    const producerTurn = tick % (producerTurns + consumerTurns) < producerTurns
    const operations: string[] = []
    let action: PCAction

    if (producerTurn) {
      if (empty === 0) {
        operations.push('wait(empty): empty is 0, so the producer must wait')
        action = { type: 'blocked-full' }
      } else {
        empty--
        operations.push(`wait(empty): empty = ${empty}`)
        mutex--
        operations.push(`wait(mutex): mutex = ${mutex} (buffer locked)`)
        const item = producedCount++
        buffer[tail] = item
        tail = (tail + 1) % bufferSize
        operations.push(`add item ${item}`)
        mutex++
        operations.push(`signal(mutex): mutex = ${mutex} (buffer unlocked)`)
        full++
        operations.push(`signal(full): full = ${full}`)
        action = { type: 'produce', item }
      }
    } else if (full === 0) {
      operations.push('wait(full): full is 0, so the consumer must wait')
      action = { type: 'blocked-empty' }
    } else {
      full--
      operations.push(`wait(full): full = ${full}`)
      mutex--
      operations.push(`wait(mutex): mutex = ${mutex} (buffer locked)`)
      const item = buffer[head]!
      buffer[head] = null
      head = (head + 1) % bufferSize
      consumedCount++
      operations.push(`remove item ${item}`)
      mutex++
      operations.push(`signal(mutex): mutex = ${mutex} (buffer unlocked)`)
      empty++
      operations.push(`signal(empty): empty = ${empty}`)
      action = { type: 'consume', item }
    }

    steps.push({
      tick,
      action,
      buffer: [...buffer],
      producedCount,
      consumedCount,
      semaphores: { mutex, empty, full },
      operations,
    })
  }

  return { steps, bufferSize }
}
