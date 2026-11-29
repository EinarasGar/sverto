import { SourceLink, StartFreeLink } from "../cta"
import { Wrap } from "../ui"

export function CloseSection() {
  return (
    <section className="sheet close">
      <Wrap className="doc">
        <h2>Close the spreadsheet. It’s been wrong since March anyway.</h2>
        <div className="actions">
          <StartFreeLink />
          <SourceLink />
        </div>
        <p className="fine">No card and no bank connection needed to try it.</p>
      </Wrap>
    </section>
  )
}
