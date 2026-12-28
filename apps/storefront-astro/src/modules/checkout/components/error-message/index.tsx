import { useT } from "@lib/i18n"
import { localizeServerError } from "@lib/i18n/server-errors"

const ErrorMessage = ({ error, 'data-testid': dataTestid }: { error?: string | null, 'data-testid'?: string }) => {
  const t = useT()
  if (!error) {
    return null
  }

  return (
    <div className="pt-2 text-rose-500 text-small-regular" data-testid={dataTestid}>
      <span>
        {error
          .split(" · ")
          .map((part) => localizeServerError(part, t))
          .join(" · ")}
      </span>
    </div>
  )
}

export default ErrorMessage
