import { renderSimpleMarkdown } from "@lib/util/simple-markdown"

/**
 * Renders policy Markdown as HTML (escaped). Used on /returns and /terms.
 */
export function PolicyMarkdown({ source }: { source: string }) {
  const html = renderSimpleMarkdown(source)
  return (
    <div
      className="flex flex-col gap-6 [&_a]:underline [&_a]:underline-offset-2 [&_code]:rounded [&_code]:bg-grey-10 [&_code]:px-1 [&_code]:py-0.5 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-grey-90 [&_h3]:text-base [&_h3]:font-semibold [&_h3]:text-grey-90 [&_h4]:text-sm [&_h4]:font-semibold [&_h4]:text-grey-90 [&_ol]:list-decimal [&_ol]:space-y-1 [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-5"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}
