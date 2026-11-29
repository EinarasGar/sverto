import { useState } from "react"
import { configure, getConfig, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it } from "vitest"

import { magnitudeOf } from "./draft"
import { DateField } from "./fields"
import { MoneyField } from "./money-field"

function Money() {
  const [value, setValue] = useState("")
  return (
    <>
      <MoneyField label="Amount" value={value} onChange={setValue} />
      <output aria-label="Read">
        {String(magnitudeOf({ amountText: value }))}
      </output>
    </>
  )
}

describe("an amount field", () => {
  it.each([
    ["1,50", "1.5"],
    ["0,5", "0.5"],
    ["1 234,5", "1234.5"],
    ["1.234,50", "1234.5"],
    ["1,234.50", "1234.5"],
  ])(
    "reads a typed %s as %s, while typing and after leaving",
    async (typed, read) => {
      const user = userEvent.setup()
      render(<Money />)
      const field = screen.getByLabelText("Amount")
      await user.type(field, typed)
      expect(screen.getByRole("status", { name: "Read" })).toHaveTextContent(
        read
      )
      await user.tab()
      expect(field).toHaveValue(read)
      expect(screen.getByRole("status", { name: "Read" })).toHaveTextContent(
        read
      )
    }
  )

  it("reads a pasted comma decimal and settles it on Enter", async () => {
    const user = userEvent.setup()
    render(<Money />)
    const field = screen.getByLabelText("Amount")
    await user.click(field)
    await user.paste("12,50")
    expect(screen.getByRole("status", { name: "Read" })).toHaveTextContent(
      "12.5"
    )
    await user.keyboard("{Enter}")
    expect(field).toHaveValue("12.5")
  })
})

function Day({ max }: { max?: string }) {
  const [value, setValue] = useState("2026-11-20")
  return (
    <>
      <DateField
        label="Date"
        value={value}
        onValueChange={setValue}
        {...(max === undefined ? {} : { max })}
      />
      <output aria-label="Read">{value === "" ? "none" : value}</output>
    </>
  )
}

async function typeDate(text: string) {
  const user = userEvent.setup()
  const field = screen.getByLabelText("Date")
  await user.clear(field)
  await user.type(field, text)
  await user.tab()
  return field
}

describe("a date field", () => {
  it("reads a typed date day first", async () => {
    render(<Day />)
    await typeDate("05/06/2026")
    expect(screen.getByRole("status", { name: "Read" })).toHaveTextContent(
      "2026-06-05"
    )
  })

  it("never keeps the old date behind text it cannot read", async () => {
    render(<Day />)
    const field = await typeDate("31/02/2026")
    expect(screen.getByRole("status", { name: "Read" })).toHaveTextContent(
      "none"
    )
    expect(field).toHaveValue("31/02/2026")
    expect(await screen.findByText("Enter a date.")).toBeInTheDocument()
  })

  it.each([
    ["garbage", undefined],
    ["01/12/2026", "2026-11-28"],
  ])("takes the next date typed after refusing %s", async (refused, max) => {
    render(<Day {...(max === undefined ? {} : { max })} />)
    await typeDate("01/03/2023")
    await typeDate(refused)
    // A browser flushes React's updates in a microtask after the blur handlers; act would
    // flush them first and hide a field that acts on the picker's stale value.
    const { eventWrapper } = getConfig()
    configure({ eventWrapper: (dispatch) => dispatch() })
    const field = await typeDate("05/04/2022").finally(() => {
      configure({ eventWrapper })
    })
    expect(screen.getByRole("status", { name: "Read" })).toHaveTextContent(
      "2022-04-05"
    )
    expect(field).toHaveValue("05/04/2022")
  })

  it("refuses a date past its latest", async () => {
    render(<Day max="2026-11-28" />)
    const field = await typeDate("01/12/2026")
    expect(screen.getByRole("status", { name: "Read" })).toHaveTextContent(
      "none"
    )
    expect(field).toHaveValue("01/12/2026")
    expect(
      await screen.findByText("Enter a date on or before 28 Nov 2026.")
    ).toBeInTheDocument()
  })
})
