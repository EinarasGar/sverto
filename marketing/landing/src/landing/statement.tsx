import type { ReactNode } from "react"

import { DEMO_STATEMENT } from "./demo"
import { REFERENCE_CURRENCIES, type Currency } from "./money"

export function PerReference({
  render,
}: {
  render: (reference: Currency) => ReactNode
}) {
  return (
    <>
      {REFERENCE_CURRENCIES.map((reference) => (
        <span key={reference} className="per-reference" data-ref={reference}>
          {render(reference)}
        </span>
      ))}
    </>
  )
}

export function BaseCurrencyControl() {
  return (
    <fieldset className="reference">
      <legend>Base currency</legend>
      {REFERENCE_CURRENCIES.map((reference) => (
        <label key={reference}>
          <input
            type="radio"
            name="reference"
            value={reference}
            defaultChecked={reference === "EUR"}
          />
          <span>{reference}</span>
        </label>
      ))}
    </fieldset>
  )
}

export function Statement() {
  const statement = DEMO_STATEMENT

  return (
    <figure className="statement">
      <table>
        <caption>Sample statement, {statement.period}</caption>
        <thead>
          <tr>
            <th scope="col">Date</th>
            <th scope="col">Transaction</th>
            <th scope="col" data-numeric>
              As recorded
            </th>
            <th scope="col" data-numeric>
              In <PerReference render={(reference) => reference} />
            </th>
          </tr>
        </thead>
        <tbody>
          {statement.rows.map((row) => (
            <tr key={row.label}>
              <td data-col="date">{row.date}</td>
              <th scope="row" data-col="entry">
                {row.anchor ? (
                  <a href={`#${row.anchor}`}>{row.label}</a>
                ) : (
                  row.label
                )}
                <span className="statement__account">{row.account}</span>
              </th>
              <td data-col="recorded" data-numeric>
                {row.recorded}
              </td>
              <td data-col="value" data-numeric>
                <PerReference
                  render={(reference) => (
                    <>
                      <mark>{row.value[reference]}</mark>
                      {row.note[reference] ? (
                        <span className="margin-note">
                          {row.note[reference]}
                        </span>
                      ) : null}
                    </>
                  )}
                />
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row" colSpan={3}>
              Net worth, {statement.closes}
            </th>
            <td data-numeric data-col="total">
              <PerReference
                render={(reference) => (
                  <>
                    <mark>{statement.netWorth[reference].total}</mark>
                    <span className="margin-note">
                      <span>
                        {statement.netWorth[reference].parts
                          .map(
                            (part, index) =>
                              `${index === 0 ? "" : part.negative ? "− " : "+ "}${part.label} ${part.amount}`
                          )
                          .join(" ")}
                      </span>
                    </span>
                  </>
                )}
              />
            </td>
          </tr>
        </tfoot>
      </table>
    </figure>
  )
}
