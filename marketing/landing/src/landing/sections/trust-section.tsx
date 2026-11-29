import type { Commit } from "../commits"
import {
  LANDING_COMMITS_URL,
  LANDING_ISSUES_URL,
  LANDING_SOURCE_URL,
} from "../links"
import { ArrowLink, ButtonLink, Wrap } from "../ui"

const DAY_MONTH = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
})

export function TrustSection({ commits }: { commits: readonly Commit[] }) {
  return (
    <section id="self-hosting" className="sheet">
      <Wrap className="doc">
        <div className="intro">
          <h2>Open source, so you can read the code or self-host it.</h2>
          <p className="lede">
            Sverto is AGPL-3.0, and the application in the repository is the one
            I host. On your own server you add what the hosted service includes:
            a price feed, an instrument catalogue and an AI API key. Without
            them you enter prices by hand and the AI features stay off.
          </p>
          <p className="lede">
            Missing a feature?{" "}
            <a href={LANDING_ISSUES_URL} target="_blank" rel="noopener">
              Open an issue
            </a>{" "}
            to ask for it, or build it and send a pull request. What gets merged
            ships to the hosted service too.
          </p>
          <ButtonLink href={LANDING_SOURCE_URL} tone="outline" external>
            Read the source
          </ButtonLink>
        </div>

        {commits.length > 0 ? (
          <figure className="figure commits">
            <table className="tt">
              <caption>Latest commits</caption>
              <thead className="sr-only">
                <tr>
                  <th scope="col">When</th>
                  <th scope="col">Change</th>
                </tr>
              </thead>
              <tbody>
                {commits.map((commit) => (
                  <tr key={commit.sha}>
                    <td className="commit__when">
                      <time dateTime={commit.date.toISOString()}>
                        {DAY_MONTH.format(commit.date)}
                      </time>
                    </td>
                    <td>
                      {commit.subject}
                      <span className="tt__note">{commit.sha}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <figcaption>
              <ArrowLink href={LANDING_COMMITS_URL} external>
                The whole commit history is public
              </ArrowLink>
            </figcaption>
          </figure>
        ) : null}
      </Wrap>
    </section>
  )
}
