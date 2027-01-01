import { useMemo, useState } from 'react'
import PagingSetupInput from '../components/PagingSetupInput'
import PageTableView from '../components/PageTableView'
import FrameGrid from '../components/FrameGrid'
import AddressTranslator from '../components/AddressTranslator'
import ExportPDFButton from '../components/ExportPDFButton'
import { setupPaging, translateAddress, AddressTranslationResult } from '../algorithms/paging'

export default function Paging() {
  const [processSize, setProcessSize] = useState(10000)
  const [pageSize, setPageSize] = useState(1000)
  const [memorySize, setMemorySize] = useState(6000)
  const [lastTranslation, setLastTranslation] = useState<AddressTranslationResult | null>(null)

  const [manualMode, setManualMode] = useState(false)
  const [occupied, setOccupied] = useState<ReadonlySet<number>>(new Set())
  const [allocated, setAllocated] = useState(false)

  const setup = useMemo(
    () =>
      manualMode
        ? setupPaging(processSize, pageSize, memorySize, occupied, allocated)
        : setupPaging(processSize, pageSize, memorySize),
    [processSize, pageSize, memorySize, manualMode, occupied, allocated],
  )

  const freeCount = setup.numFrames - occupied.size
  const unmappedCount = setup.pageTable.filter((e) => e.frameNumber === null).length

  // Any change to the inputs makes the current allocation and translation stale.
  const clearAllocation = () => {
    setAllocated(false)
    setLastTranslation(null)
  }

  const changeProcessSize = (value: number) => {
    setProcessSize(value)
    clearAllocation()
  }

  // Page or memory size changes the set of frames, so selections are dropped too.
  const changeFrameLayout = (setter: (v: number) => void) => (value: number) => {
    setter(value)
    setOccupied(new Set())
    clearAllocation()
  }

  const toggleFrame = (frame: number) => {
    const next = new Set(occupied)
    if (!next.delete(frame)) next.add(frame)
    setOccupied(next)
    clearAllocation()
  }

  const toggleMode = (enabled: boolean) => {
    setManualMode(enabled)
    clearAllocation()
  }

  const resetMemory = () => {
    setOccupied(new Set())
    toggleMode(false)
  }

  const allocatePages = () => {
    setAllocated(true)
    setLastTranslation(null)
  }

  // Remounting the translator clears the result it holds internally.
  const translatorKey = [processSize, pageSize, memorySize, manualMode, allocated, [...occupied]].join('|')

  const handleTranslate = (logicalAddress: number) => {
    const result = translateAddress(logicalAddress, pageSize, setup.pageTable)
    setLastTranslation(result)
    return result
  }

  return (
    <div className="max-w-2xl mx-auto px-6 py-8 space-y-8">
      <h1 className="text-lg font-semibold">Paging</h1>

      <section>
        <h2 className="text-sm text-neutral-500 dark:text-neutral-400 uppercase tracking-wide mb-2">Setup</h2>
        <PagingSetupInput
          processSize={processSize}
          onProcessSizeChange={changeProcessSize}
          pageSize={pageSize}
          onPageSizeChange={changeFrameLayout(setPageSize)}
          memorySize={memorySize}
          onMemorySizeChange={changeFrameLayout(setMemorySize)}
        />
        <p className="text-xs text-neutral-500 dark:text-neutral-500 mt-2">
          {setup.numPages} pages needed,{' '}
          {manualMode ? `${freeCount} of ${setup.numFrames} frames available.` : `${setup.numFrames} frames available.`}
        </p>
      </section>

      <section>
        <h2 className="text-sm text-neutral-500 dark:text-neutral-400 uppercase tracking-wide mb-2">
          Address Translation
        </h2>
        <AddressTranslator key={translatorKey} onTranslate={handleTranslate} />
      </section>

      <section>
        <h2 className="text-sm text-neutral-500 dark:text-neutral-400 uppercase tracking-wide mb-2">
          Physical Memory (Frames)
        </h2>
        <div className="no-print flex items-center gap-3 flex-wrap text-sm mb-3">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={manualMode}
              onChange={(e) => toggleMode(e.target.checked)}
              className="accent-amber-400"
            />
            Manual frame occupancy
          </label>
          {manualMode && (
            <button
              onClick={allocatePages}
              className="px-3 py-1.5 rounded-md bg-amber-400 text-neutral-950 font-semibold hover:bg-amber-300 transition-colors"
            >
              Allocate Pages
            </button>
          )}
          {(manualMode || occupied.size > 0) && (
            <button
              onClick={resetMemory}
              className="px-3 py-1.5 rounded-md border border-neutral-300 dark:border-neutral-700"
            >
              Reset Memory
            </button>
          )}
        </div>

        {manualMode && (
          <p className="text-xs text-neutral-500 mb-3" role="status">
            {!allocated
              ? 'Click frames to mark them as used by other processes, then select Allocate Pages.'
              : unmappedCount > 0
                ? `Insufficient physical frames: ${setup.numPages - unmappedCount} of ${setup.numPages} pages allocated, ${unmappedCount} unmapped. Free some frames and allocate again.`
                : `All ${setup.numPages} pages allocated.`}
          </p>
        )}

        <FrameGrid
          frames={setup.frames}
          highlightFrame={lastTranslation?.frameNumber ?? null}
          occupiedFrames={manualMode ? occupied : undefined}
          onToggleFrame={manualMode ? toggleFrame : undefined}
        />
      </section>

      <section>
        <h2 className="text-sm text-neutral-500 dark:text-neutral-400 uppercase tracking-wide mb-2">Page Table</h2>
        <PageTableView pageTable={setup.pageTable} highlightPage={lastTranslation?.pageNumber ?? null}
          unmappedLabel={!manualMode ? undefined : allocated ? 'unmapped' : 'not allocated yet'}
        />
      </section>

      <div className="pt-4 flex justify-end">
        <ExportPDFButton />
      </div>
    </div>
  )
}