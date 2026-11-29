interface HastNode {
  readonly type: string
}

interface HastText extends HastNode {
  readonly type: "text"
  readonly value: string
}

interface HastElement extends HastNode {
  readonly type: "element"
  readonly tagName: string
  readonly children: readonly HastNode[]
}

function isText(node: HastNode): node is HastText {
  return node.type === "text"
}

function isElement(node: HastNode): node is HastElement {
  return node.type === "element"
}

export type ColumnAlign = "left" | "right"

const MONEY = "[-+−]?[£$€¥]\\s?\\d[\\d,]*(?:\\.\\d+)?"
const PERCENT = "[-+−]?\\d[\\d,]*(?:\\.\\d+)?\\s?%"
const GROUPED = "[-+−]?\\d{1,3}(?:,\\d{3})+(?:\\.\\d+)?"
const PLAIN = "[-+−]?\\d+(?:\\.\\d+)?"

const WHOLE_FIGURE_PATTERN = new RegExp(
  `^(?:${MONEY}|${PERCENT}|${GROUPED}|${PLAIN})$`
)

function isFigureText(text: string): boolean {
  return WHOLE_FIGURE_PATTERN.test(text.trim())
}

function nodeText(node: HastNode | undefined): string {
  if (node === undefined) return ""
  if (isText(node)) return node.value
  if (!isElement(node)) return ""
  return node.children.map((child) => nodeText(child)).join("")
}

function elements(
  node: HastElement | undefined,
  tagName: string
): HastElement[] {
  if (node === undefined) return []
  const found: HastElement[] = []
  for (const child of node.children) {
    if (!isElement(child)) continue
    if (child.tagName === tagName) found.push(child)
    else found.push(...elements(child, tagName))
  }
  return found
}

function cells(row: HastElement): HastElement[] {
  return row.children.filter(
    (child): child is HastElement =>
      isElement(child) && (child.tagName === "td" || child.tagName === "th")
  )
}

function tableGrid(node: HastElement | undefined): string[][] {
  return elements(node, "tr").map((row) =>
    cells(row).map((cell) => nodeText(cell))
  )
}

export function tableColumnAlignment(
  node: HastElement | undefined
): readonly ColumnAlign[] {
  const grid = tableGrid(node)
  const body = grid.slice(1)
  const width = grid.reduce((widest, row) => Math.max(widest, row.length), 0)
  return Array.from({ length: width }, (_, column) => {
    const values = body
      .map((row) => (row[column] ?? "").trim())
      .filter((value) => value !== "")
    return values.length > 0 && values.every(isFigureText) ? "right" : "left"
  })
}

export function tableToTsv(node: HastElement | undefined): string {
  return tableGrid(node)
    .map((row) => row.map((cell) => cell.trim()).join("\t"))
    .join("\n")
}

export function fenceCode(node: HastElement | undefined): string {
  return nodeText(elements(node, "code")[0]).replace(/\n$/, "")
}
