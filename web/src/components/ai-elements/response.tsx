import { memo } from "react"
import { cjk } from "@streamdown/cjk"
import { defaultRehypePlugins, Streamdown, type PluginConfig } from "streamdown"

import { markdownComponents } from "./markdown-components"
import { markdownUrlTransform } from "./markdown-url"

const PLUGINS: PluginConfig = { cjk }

// Streamdown's harden step turns a link or image our URL transform refused into
// "[blocked]" text before our components see it; they render the text alone.
const REHYPE_PLUGINS = Object.entries(defaultRehypePlugins)
  .filter(([name]) => name !== "harden")
  .map(([, plugin]) => plugin)

export interface ResponseProps {
  children: string
  streaming?: boolean
}

export const Response = memo(
  function Response({ children, streaming = false }: ResponseProps) {
    return (
      <div data-slot="markdown">
        <Streamdown
          mode={streaming ? "streaming" : "static"}
          parseIncompleteMarkdown
          isAnimating={streaming}
          controls={false}
          urlTransform={markdownUrlTransform}
          components={markdownComponents}
          plugins={PLUGINS}
          rehypePlugins={REHYPE_PLUGINS}
        >
          {children}
        </Streamdown>
      </div>
    )
  },
  (previous, next) =>
    previous.children === next.children && previous.streaming === next.streaming
)
