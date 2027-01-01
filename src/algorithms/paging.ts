export interface PageTableEntry {
  pageNumber: number
  frameNumber: number | null // null means not currently loaded (page fault)
}

export interface PagingSetupResult {
  pageSize: number
  numFrames: number
  numPages: number
  pageTable: PageTableEntry[]
  frames: (number | null)[] // index = frame number, value = page number loaded there (or null if free)
}

export function setupPaging(
  processSize: number,
  pageSize: number,
  memorySize: number,
  occupiedFrames: ReadonlySet<number> = new Set(), // frames held by other processes
  allocate = true,
): PagingSetupResult {
  // A cleared input arrives as 0; treat invalid sizes as "nothing to map".
  const validPageSize = pageSize > 0
  const numPages = validPageSize ? Math.max(0, Math.ceil(processSize / pageSize)) : 0
  const numFrames = validPageSize ? Math.max(0, Math.floor(memorySize / pageSize)) : 0

  const frames: (number | null)[] = new Array(numFrames).fill(null)

  // Available frames in ascending order. With nothing occupied this is
  // 0, 1, 2, ... so page N lands in frame N.
  const freeFrames = frames.map((_, i) => i).filter((i) => !occupiedFrames.has(i))

  const pageTable: PageTableEntry[] = []
  for (let page = 0; page < numPages; page++) {
    // Pages beyond the available frames stay unmapped.
    const frameNumber = allocate && page < freeFrames.length ? freeFrames[page] : null
    if (frameNumber !== null) frames[frameNumber] = page
    pageTable.push({ pageNumber: page, frameNumber })
  }

  return { pageSize, numFrames, numPages, pageTable, frames }
}

export interface AddressTranslationResult {
  logicalAddress: number
  pageNumber: number
  offset: number
  frameNumber: number | null
  physicalAddress: number | null // null if page fault
  isPageFault: boolean
}

export function translateAddress(
  logicalAddress: number,
  pageSize: number,
  pageTable: PageTableEntry[],
): AddressTranslationResult {
  // Splitting a logical address into (page number, offset) is just
  // integer division and remainder against the page size.
  const pageNumber = Math.floor(logicalAddress / pageSize)
  const offset = logicalAddress % pageSize

  const entry = pageTable.find((e) => e.pageNumber === pageNumber)
  const frameNumber = entry ? entry.frameNumber : null

  const isPageFault = frameNumber === null
  const physicalAddress = isPageFault ? null : frameNumber * pageSize + offset

  return { logicalAddress, pageNumber, offset, frameNumber, physicalAddress, isPageFault }
}