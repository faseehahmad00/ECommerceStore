import { Button, Heading, Text } from "@modules/common/components/ui"
import { useT } from "@lib/i18n"
import LocalizedClientLink from "@modules/common/components/localized-client-link"

const SignInPrompt = () => {
  const t = useT()
  return (
    <div className="bg-white flex items-center justify-between gap-4">
      <div>
        <Heading level="h2" className="txt-xlarge">
          {t("cart.signIn.title")}
        </Heading>
        <Text className="txt-medium text-ui-fg-subtle mt-2">
          {t("cart.signIn.body")}
        </Text>
      </div>
      <div className="shrink-0">
        <LocalizedClientLink href="/account">
          <Button variant="secondary" className="h-10 whitespace-nowrap" data-testid="sign-in-button">
            {t("cart.signIn.cta")}
          </Button>
        </LocalizedClientLink>
      </div>
    </div>
  )
}

export default SignInPrompt
