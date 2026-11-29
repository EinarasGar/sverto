import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it } from "vitest"

import { Response } from "./response"

const TABLE = `### Portfolio

| Asset | Market value |
|:---|:---|
| Apple Inc | £12,480.20 |
| Cash | £1,204.00 |
`

describe("Response, Myra's markdown surface", () => {
  it("renders emphasis, headings and lists instead of their source", () => {
    render(
      <Response>{`Your net worth is **£156,452.75** today.

## Where it sits

- Liquid: £4,120.00
- Invested: £152,332.75
`}</Response>
    )

    expect(screen.queryByText(/\*\*/)).not.toBeInTheDocument()
    expect(screen.getByText("£156,452.75").tagName).toBe("STRONG")
    expect(
      screen.getByRole("heading", { level: 5, name: "Where it sits" })
    ).toBeInTheDocument()
    expect(screen.getAllByRole("listitem")).toHaveLength(2)
  })

  it("demotes headings so an answer never outranks the turn heading", () => {
    render(<Response>{"# Title\n\n## Section\n\n### Detail\n"}</Response>)

    expect(screen.getByRole("heading", { level: 4 })).toHaveTextContent("Title")
    expect(screen.getByRole("heading", { level: 5 })).toHaveTextContent(
      "Section"
    )
    expect(screen.getByRole("heading", { level: 6 })).toHaveTextContent(
      "Detail"
    )
  })

  it("marks a column of figures numeric without an inline style", () => {
    render(<Response>{TABLE}</Response>)

    const header = screen.getByRole("columnheader", { name: "Market value" })
    expect(header).toHaveAttribute("data-numeric")
    expect(header).toHaveAttribute("scope", "col")
    expect(header.getAttribute("style")).toBeNull()

    expect(screen.getByRole("cell", { name: "£12,480.20" })).toHaveAttribute(
      "data-numeric"
    )
    expect(screen.getByRole("cell", { name: "Apple Inc" })).not.toHaveAttribute(
      "data-numeric"
    )
  })

  it("copies a table as tab-separated rows a spreadsheet can take", async () => {
    const user = userEvent.setup()
    render(<Response>{TABLE}</Response>)

    await user.click(screen.getByRole("button", { name: "Copy table" }))

    await waitFor(async () => {
      expect(await navigator.clipboard.readText()).toBe(
        "Asset\tMarket value\nApple Inc\t£12,480.20\nCash\t£1,204.00"
      )
    })
    expect(
      await screen.findByRole("button", { name: "Copied" })
    ).toBeInTheDocument()
  })

  it("prints a fenced block as plain code, mermaid included", () => {
    render(<Response>{"```mermaid\ngraph TD; A-->B\n```"}</Response>)

    const code = screen.getByText("graph TD; A-->B")
    expect(code.tagName).toBe("CODE")
    expect(code.closest("pre")).not.toBeNull()
    expect(document.querySelector("svg")).toBeNull()
  })

  it("keeps inline code inline rather than promoting it to a block", () => {
    render(<Response>{"Call `aggregate_transactions` for that."}</Response>)

    const inline = screen.getByText("aggregate_transactions")
    expect(inline.tagName).toBe("CODE")
    expect(inline.closest("pre")).toBeNull()
  })

  it("opens external links in a new tab and never emits a javascript: href", () => {
    render(
      <Response>{`[docs](https://example.com/docs) and [ledger](/transactions) and [bad](javascript:alert(1))`}</Response>
    )

    const external = screen.getByRole("link", { name: "docs" })
    expect(external).toHaveAttribute("href", "https://example.com/docs")
    expect(external).toHaveAttribute("target", "_blank")
    expect(external).toHaveAttribute("rel", expect.stringContaining("noopener"))

    const internal = screen.getByRole("link", { name: "ledger" })
    expect(internal).toHaveAttribute("href", "/transactions")
    expect(internal).not.toHaveAttribute("target")

    expect(screen.queryByRole("link", { name: "bad" })).toBeNull()
    expect(screen.getByText(/bad/)).toBeInTheDocument()
    expect(document.querySelector('a[href^="javascript:"]')).toBeNull()
    expect(document.body).not.toHaveTextContent("[blocked]")
  })

  it("prints an unsafe image as its alt text alone", () => {
    render(<Response>{"![a chart](javascript:alert(1))"}</Response>)

    expect(document.querySelector("img")).toBeNull()
    expect(document.querySelector("span")).toBeNull()
    expect(screen.getByText("a chart")).toBeInTheDocument()
    expect(document.body).not.toHaveTextContent("blocked")
  })

  it("renders a half-written table as a table, not as broken pipe text", () => {
    const partial = "| Asset | Value |\n|:---|---:|\n| Apple Inc | £12,4"
    const { rerender } = render(<Response streaming>{partial}</Response>)

    expect(screen.getByRole("table")).toBeInTheDocument()
    expect(screen.queryByText(/\|:---\|/)).not.toBeInTheDocument()

    rerender(<Response streaming>{`${partial}80.20 |\n`}</Response>)
    expect(screen.getByRole("cell", { name: "£12,480.20" })).toBeInTheDocument()
  })

  it("prints TeX as typed instead of typesetting it", () => {
    render(<Response>{"The growth rate is $$r = V_1 / V_0 - 1$$."}</Response>)

    expect(document.querySelector(".katex")).toBeNull()
    expect(screen.getByText(/\$\$r = V_1/)).toBeInTheDocument()
  })

  it("does not close an unfinished bold run with visible asterisks", () => {
    render(<Response streaming>{"Your net worth is **£156,45"}</Response>)

    expect(screen.queryByText(/\*\*/)).not.toBeInTheDocument()
    expect(document.querySelector("strong")).not.toBeNull()
  })
})
