import { Wrap } from "../ui"

const QUESTIONS = [
  {
    question: "What is Sverto?",
    answer:
      "Sverto is an open-source personal finance app and net worth tracker for the web, iOS and Android. It records everyday spending and investments in one ledger, with trades and transfers stored double-entry style, and calculates balances, holdings, gains and net worth in the base currency you choose.",
  },
  {
    question:
      "How is Sverto different from a budgeting app plus a portfolio tracker?",
    answer:
      "Sverto is one set of records instead of two. An ETF purchase, a dividend and a grocery run are recorded in the same ledger, so your net worth includes your portfolio and nothing is copied between tools.",
  },
  {
    question: "Does Sverto do budgets or analytics?",
    answer:
      "Not for spending yet. Sverto records and categorises your spending, and Myra can total it by category, account or month, one currency at a time. Budget targets and a spending report are planned. Net worth and investments are charted today: net worth over time, and each holding’s value and gain.",
  },
  {
    question: "Which currencies does Sverto support?",
    answer:
      "More than 140 currencies are built in. Any account can hold several, and each amount stays in the currency you recorded it in. Totals are shown in your base currency: today’s balances at the latest rate, each past day on the net worth chart at that day’s rate, and an investment’s cost at the rate on the day you bought it.",
  },
  {
    question: "How do transactions get into Sverto?",
    answer:
      "Connect a bank through Open Banking, connect a broker account, import a statement (CSV, PDF or screenshot), photograph a receipt, tell Myra in chat, let your own AI assistant add it through Sverto’s MCP server, or type it in. Statements, receipts, Myra and the MCP server need AI features switched on.",
  },
  {
    question: "How does Sverto track investments?",
    answer:
      "Sverto tracks stocks, ETFs, funds, bonds and crypto by purchase lot, first in, first out (FIFO). Dealing fees are part of the cost basis, realised and unrealised gains are separate, and dividends are reported apart from gains. Prices are end-of-day.",
  },
  {
    question: "What does Sverto cost?",
    answer:
      "The hosted version is free during launch. An optional paid subscription is planned to cover market data, AI and servers, and no price has been set. Self-hosting is free: the code is the same, and you set up and manage its integrations yourself, such your own AI key.",
  },
  {
    question: "What happens to my records if Sverto shuts down?",
    answer:
      "You can export your whole ledger as CSV or Beancount at any time, and the application is open source under AGPL-3.0, so you can move to your own server or to another tool.",
  },
  {
    question: "Is Sverto a bank, or regulated?",
    answer:
      "No. Sverto is not a bank, a broker or an investment adviser, and it gives no financial or tax advice. It reads your data and never moves money.",
  },
]

export function FaqSection() {
  return (
    <section id="faq" className="sheet">
      <Wrap className="doc">
        <h2>Questions about Sverto</h2>
        <div className="faq">
          {QUESTIONS.map((item) => (
            <details key={item.question}>
              <summary>
                <h3>{item.question}</h3>
              </summary>
              <p>{item.answer}</p>
            </details>
          ))}
        </div>
      </Wrap>
    </section>
  )
}
