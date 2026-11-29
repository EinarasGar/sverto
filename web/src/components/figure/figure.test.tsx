import { render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import { EM_DASH, MINUS, NBSP } from "@/lib/format"

import { Figure } from "./figure"

const session = vi.hoisted(() => ({
  baseCurrency: "GBP" as string | null,
}))

vi.mock("./base-currency", () => ({
  useFigureBaseCurrency: () => session.baseCurrency,
}))

afterEach(() => {
  session.baseCurrency = "GBP"
})

function renderFigure(element: React.ReactElement) {
  render(element)
  return screen.getByTestId("figure")
}

describe("Figure values", () => {
  it("renders money at two decimals", () => {
    expect(
      renderFigure(<Figure data-testid="figure" value={1020} currency="GBP" />)
    ).toHaveTextContent("£1,020.00")
  })

  it("renders units at four decimals", () => {
    const figure = renderFigure(
      <Figure data-testid="figure" value={2} kind="units" ticker="BTC" />
    )
    expect(figure.textContent).toBe(`2.0000${NBSP}BTC`)
  })

  it("shows the given text in place of the number", () => {
    const figure = renderFigure(
      <Figure data-testid="figure" value={1} kind="units" text="Golf GTI" />
    )
    expect(figure.textContent).toBe("Golf GTI")
  })

  it("compacts axis figures", () => {
    expect(
      renderFigure(
        <Figure data-testid="figure" value={341000} currency="GBP" compact />
      )
    ).toHaveTextContent("£341k")
  })

  it("uses the true minus, never a hyphen", () => {
    const figure = renderFigure(
      <Figure data-testid="figure" value={-588} currency="GBP" />
    )
    expect(figure.textContent).toBe(`${MINUS}£588.00`)
  })

  it("falls back to the base currency", () => {
    expect(
      renderFigure(<Figure data-testid="figure" value={12} />)
    ).toHaveTextContent("£12.00")
  })
})

describe("Figure not-applicable state", () => {
  it("renders a labelled em dash for missing values, never a zero", () => {
    const values = [null, undefined, "", Number.NaN]
    values.forEach((value, index) => {
      render(
        <Figure
          data-testid={`empty-${index}`}
          value={value}
          currency="GBP"
          intent="inflow"
        />
      )
      const figure = screen.getByTestId(`empty-${index}`)
      expect(figure.textContent).toBe(EM_DASH)
      expect(figure).toHaveAttribute("aria-label", "Not applicable")
    })
  })

  it("renders a real zero as a zero", () => {
    expect(
      renderFigure(<Figure data-testid="figure" value={0} currency="GBP" />)
    ).toHaveTextContent("£0.00")
  })
})

describe("Figure signs", () => {
  it("signs money arriving, whatever sign was asked for", () => {
    const figure = renderFigure(
      <Figure
        data-testid="figure"
        value={1020}
        currency="GBP"
        intent="inflow"
        sign="never"
      />
    )
    expect(figure).toHaveTextContent("+£1,020.00")
  })

  it("signs gains and losses by direction, and not a rounded-away zero", () => {
    render(
      <Figure
        data-testid="gain"
        value={2418.9}
        currency="GBP"
        intent="gainLoss"
      />
    )
    render(
      <Figure
        data-testid="loss"
        value={-588}
        currency="GBP"
        intent="gainLoss"
      />
    )
    render(
      <Figure
        data-testid="flat"
        value={-0.001}
        currency="GBP"
        intent="gainLoss"
      />
    )
    expect(screen.getByTestId("gain")).toHaveTextContent("+£2,418.90")
    expect(screen.getByTestId("loss")).toHaveTextContent(`${MINUS}£588.00`)
    expect(screen.getByTestId("flat").textContent).toBe("£0.00")
  })

  it("keeps spending to a minus and lets the caller suppress it", () => {
    expect(
      renderFigure(
        <Figure
          data-testid="figure"
          value={-42.18}
          currency="GBP"
          intent="spending"
        />
      )
    ).toHaveTextContent(`${MINUS}£42.18`)
    render(
      <Figure
        data-testid="unsigned"
        value={-1240.1}
        currency="GBP"
        sign="never"
      />
    )
    expect(screen.getByTestId("unsigned").textContent).toBe("£1,240.10")
  })
})
