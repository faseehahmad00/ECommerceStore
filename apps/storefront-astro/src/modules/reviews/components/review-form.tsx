import { getReviewEligibility, submitProductReview, type ReviewEligibility } from "@lib/data/reviews"
import { useLocale, useT } from "@lib/i18n"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { useEffect, useState } from "react"

type ReviewFormProps = {
  productId: string
}

/** Island: checks whether the signed-in customer may review, then shows the form. */
export default function ReviewForm({ productId }: ReviewFormProps) {
  const t = useT()
  const locale = useLocale()
  const [eligibility, setEligibility] = useState<ReviewEligibility | null>(null)
  const [open, setOpen] = useState(false)
  const [rating, setRating] = useState(0)
  const [state, setState] = useState<"idle" | "submitting" | "done" | "error">("idle")

  useEffect(() => {
    let alive = true
    getReviewEligibility(productId)
      .then((result) => alive && setEligibility(result))
      .catch(() => alive && setEligibility({ status: "signed_out" }))
    return () => {
      alive = false
    }
  }, [productId])

  if (!eligibility) return null

  if (eligibility.status === "signed_out") {
    return (
      <p className="mt-6 text-sm text-grey-60">
        {t("reviews.onlyBuyers")}{" "}
        <LocalizedClientLink href="/account" className="font-medium text-brand-700 underline" rel="nofollow">
          {t("reviews.signIn")}
        </LocalizedClientLink>
      </p>
    )
  }
  if (eligibility.status === "not_purchased") {
    return <p className="mt-6 text-sm text-grey-60">{t("reviews.notEligible")}</p>
  }
  if (eligibility.status === "already_reviewed") {
    return <p className="mt-6 text-sm text-grey-60">{t("reviews.already")}</p>
  }
  if (state === "done") {
    return (
      <p className="mt-6 rounded-md bg-brand-50 p-4 text-sm text-brand-800" role="status">
        {t("reviews.thanks")}
      </p>
    )
  }
  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mt-6 min-h-11 rounded-md border border-brand-600 px-4 text-sm font-semibold text-brand-700 hover:bg-brand-50"
      >
        {t("reviews.write")}
      </button>
    )
  }

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setState("submitting")
    const result = await submitProductReview({
      product_id: productId,
      rating,
      title: String(form.get("title") ?? ""),
      content: String(form.get("content") ?? ""),
      locale,
    }).catch(() => ({ ok: false as const, error: "network" }))
    setState(result.ok ? "done" : "error")
  }

  return (
    <form onSubmit={onSubmit} className="mt-6 grid max-w-xl gap-4">
      <fieldset>
        <legend className="mb-2 text-sm font-semibold text-grey-90">{t("reviews.rating")}</legend>
        <div className="flex gap-1" dir="ltr">
          {[1, 2, 3, 4, 5].map((n) => (
            <label key={n} className="cursor-pointer">
              <input
                type="radio"
                name="rating"
                value={n}
                required
                className="sr-only"
                onChange={() => setRating(n)}
              />
              <span
                aria-label={t("reviews.stars", { count: String(n) })}
                className={`flex h-11 w-11 items-center justify-center rounded-md border text-xl ${
                  rating >= n ? "border-amber-500 text-amber-600" : "border-grey-20 text-grey-30"
                }`}
              >
                ★
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <label className="grid gap-1 text-sm">
        <span className="font-semibold text-grey-90">{t("reviews.titleField")}</span>
        <input name="title" maxLength={120} className="min-h-11 rounded-md border border-grey-20 px-3" />
      </label>
      <label className="grid gap-1 text-sm">
        <span className="font-semibold text-grey-90">{t("reviews.body")}</span>
        <textarea
          name="content"
          required
          minLength={10}
          maxLength={2000}
          rows={5}
          className="rounded-md border border-grey-20 p-3"
        />
      </label>
      {state === "error" ? (
        <p className="text-sm text-rose-700" role="alert">{t("product.addError")}</p>
      ) : null}
      <button
        type="submit"
        disabled={state === "submitting" || rating === 0}
        className="min-h-11 rounded-md bg-brand-700 px-4 text-sm font-semibold text-white disabled:opacity-60"
      >
        {state === "submitting" ? t("reviews.submitting") : t("reviews.submit")}
      </button>
    </form>
  )
}
