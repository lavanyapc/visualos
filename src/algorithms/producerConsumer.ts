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

  for (let tick = 0; tick < totalTicks; tick++) {
    const producerTurn = tick % (producerTurns + consumerTurns) < producerTurns
    const occupied = producedCount - consumedCount
    let action: PCAction

    if (producerTurn) {
      if (occupied === bufferSize) {
        action = { type: 'blocked-full' }
      } else {
        const item = producedCount++
        buffer[tail] = item
        tail = (tail + 1) % bufferSize
        action = { type: 'produce', item }
      }
    } else if (occupied === 0) {
      action = { type: 'blocked-empty' }
    } else {
      const item = buffer[head]!
      buffer[head] = null
      head = (head + 1) % bufferSize
      consumedCount++
      action = { type: 'consume', item }
    }

    steps.push({ tick, action, buffer: [...buffer], producedCount, consumedCount })
  }

  return { steps, bufferSize }
}