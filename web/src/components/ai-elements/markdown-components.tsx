/* eslint-disable react-refresh/only-export-components */
import {
  Children,
  cloneElement,
  createContext,
  isValidElement,
  useContext,
  useMemo,
  type ComponentProps,
  type CSSProperties,
  type ElementType,
  type HTMLAttributes,
  type ReactElement,
} from "react"
import type { Components, ExtraProps } from "streamdown"

import { CopyButton } from "./copy-button"
import {
  fenceCode,
  tableColumnAlignment,
  tableToTsv,
  type ColumnAlign,
} from "./hast"
import { isExternalHref, safeImageSrc, safeLinkHref } from "./markdown-url"

const ColumnAlignContext = createContext<readonly ColumnAlign[]>([])

type BareProps = HTMLAttributes<HTMLElement> & ExtraProps

function bare(Tag: ElementType) {
  return function Bare({
    node: _node,
    className: _className,
    style: _style,
    ...rest
  }: BareProps) {
    return <Tag {...rest} />
  }
}

type CellProps = ComponentProps<"td"> &
  ExtraProps & { "data-column"?: number | undefined }

function useNumericCell(
  column: number | undefined,
  style: CSSProperties | undefined
): boolean {
  const alignment = useContext(ColumnAlignContext)
  if (style?.textAlign === "right") return true
  return column !== undefined && alignment[column] === "right"
}

function TableRow({
  node: _node,
  children,
}: ComponentProps<"tr"> & ExtraProps) {
  return (
    <tr>
      {Children.toArray(children)
        .filter((child) => isValidElement(child))
        .map((child, column) =>
          cloneElement(child as ReactElement<CellProps>, {
            "data-column": column,
          })
        )}
    </tr>
  )
}

function HeaderCell({
  node: _node,
  className: _className,
  style,
  children,
  "data-column": column,
}: CellProps) {
  const numeric = useNumericCell(column, style)
  return (
    <th scope="col" data-numeric={numeric ? "" : undefined}>
      {children}
    </th>
  )
}

function BodyCell({
  node: _node,
  className: _className,
  style,
  children,
  "data-column": column,
}: CellProps) {
  const numeric = useNumericCell(column, style)
  return <td data-numeric={numeric ? "" : undefined}>{children}</td>
}

function MarkdownTable({
  node,
  children,
}: ComponentProps<"table"> & ExtraProps) {
  const alignment = useMemo(() => tableColumnAlignment(node), [node])
  const tsv = useMemo(() => tableToTsv(node), [node])

  return (
    <ColumnAlignContext value={alignment}>
      <div data-slot="markdown-table">
        <div data-slot="data-table">
          <table>{children}</table>
        </div>
        <div>
          <CopyButton value={tsv} label="Copy table" />
        </div>
      </div>
    </ColumnAlignContext>
  )
}

function Fence({ node }: ComponentProps<"pre"> & ExtraProps) {
  return (
    <pre data-slot="markdown-code">
      <code>{fenceCode(node)}</code>
    </pre>
  )
}

function Anchor({
  node: _node,
  className: _className,
  target: _target,
  rel: _rel,
  href,
  children,
  ...rest
}: ComponentProps<"a"> & ExtraProps) {
  const safe = href === undefined ? null : safeLinkHref(href)
  if (safe === null) return <>{children}</>
  return (
    <a
      href={safe}
      {...(isExternalHref(safe)
        ? { target: "_blank", rel: "noreferrer noopener nofollow" }
        : {})}
      {...rest}
    >
      {children}
    </a>
  )
}

function Image({ node: _node, src, alt }: ComponentProps<"img"> & ExtraProps) {
  const safe = typeof src === "string" ? safeImageSrc(src) : null
  if (safe === null) return <>{alt ?? ""}</>
  return (
    <img data-slot="markdown-image" src={safe} alt={alt ?? ""} loading="lazy" />
  )
}

function TaskCheckbox({
  node: _node,
  checked,
}: ComponentProps<"input"> & ExtraProps) {
  return <input type="checkbox" checked={checked === true} disabled readOnly />
}

export const markdownComponents: Components = {
  h1: bare("h4"),
  h2: bare("h5"),
  h3: bare("h6"),
  h4: bare("h6"),
  h5: bare("h6"),
  h6: bare("h6"),
  p: bare("p"),
  strong: bare("strong"),
  em: bare("em"),
  del: bare("del"),
  hr: bare("hr"),
  blockquote: bare("blockquote"),
  ul: bare("ul"),
  ol: bare("ol"),
  li: bare("li"),
  inlineCode: bare("code"),
  thead: bare("thead"),
  tbody: bare("tbody"),
  sup: bare("sup"),
  section: bare("section"),
  input: TaskCheckbox,
  a: Anchor,
  img: Image,
  pre: Fence,
  table: MarkdownTable,
  tr: TableRow,
  th: HeaderCell,
  td: BodyCell,
}
