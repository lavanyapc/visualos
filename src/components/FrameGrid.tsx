import { colorForProcess } from '../utils/processColors'

interface Props {
  frames: (number | null)[]
  highlightFrame?: number | null
  occupiedFrames?: ReadonlySet<number>
  onToggleFrame?: (frame: number) => void
}

export default function FrameGrid({ frames, highlightFrame = null, occupiedFrames, onToggleFrame }: Props) {
  // Reuse the same color palette as processes, keyed by page number, so
  // colors stay visually consistent with the rest of the app rather than
  // introducing a new palette just for this one view.
  const pageIds = frames.filter((f) => f !== null).map((f) => `PG${f}`)

  // Diagonal stripes keep "other process" readable without relying on colour.
  const stripes = 'repeating-linear-gradient(45deg, #64748b 0 6px, #475569 6px 12px)'

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {frames.map((page, frameIndex) => {
          const isOccupied = occupiedFrames?.has(frameIndex) ?? false
          const filled = page !== null || isOccupied
          const Tile = onToggleFrame ? 'button' : 'div'

          return (
            <Tile
              key={frameIndex}
              {...(onToggleFrame && {
                type: 'button' as const,
                onClick: () => onToggleFrame(frameIndex),
                'aria-pressed': isOccupied,
              })}
              className={`w-20 h-16 rounded-lg border flex flex-col items-center justify-center text-xs [print-color-adjust:exact] ${
                onToggleFrame ? 'cursor-pointer hover:border-amber-400' : ''
              } ${
                frameIndex === highlightFrame
                  ? 'border-amber-400 ring-2 ring-amber-400'
                  : 'border-neutral-200 dark:border-neutral-800'
              }`}
              style={{
                background: isOccupied
                  ? stripes
                  : page !== null
                    ? colorForProcess(`PG${page}`, pageIds)
                    : undefined,
              }}
            >
              <span
                className={`font-semibold ${
                  isOccupied ? 'text-white' : page !== null ? 'text-neutral-950' : 'text-neutral-400 dark:text-neutral-600'
                }`}
              >
                {isOccupied ? 'Other' : page !== null ? `Page ${page}` : 'empty'}
              </span>
              <span
                className={`text-[10px] mt-0.5 ${
                  isOccupied ? 'text-white' : filled ? 'text-neutral-800' : 'text-neutral-400 dark:text-neutral-600'
                }`}
              >
                Frame {frameIndex}
              </span>
            </Tile>
          )
        })}
      </div>

      {occupiedFrames && (
        <ul className="flex flex-wrap gap-4 text-xs text-neutral-500">
          <li className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm [print-color-adjust:exact]" style={{ background: stripes }} />
            Other processes
          </li>
          <li className="flex items-center gap-1.5">
            <span className="flex [print-color-adjust:exact]">
              <span className="w-3 h-3" style={{ background: '#F2B84B' }} />
              <span className="w-3 h-3" style={{ background: '#A78BFA' }} />
            </span>
            Current process
          </li>
          <li className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm border border-neutral-400" />
            Available
          </li>
        </ul>
      )}
    </div>
  )
}
