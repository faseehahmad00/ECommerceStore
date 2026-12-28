"use client"

import { Dialog, DialogPanel, DialogTitle, Transition, TransitionChild } from "@headlessui/react"
import { Fragment } from "react"

import useToggleState from "@lib/hooks/use-toggle-state"
import { useLocale, useT } from "@lib/i18n"
import { LOCALE_BCP47 } from "@lib/router/locale"
import { storeName } from "@lib/store-config"
import { BarsThree, XMark } from "@medusajs/icons"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import StoreLogo from "@modules/layout/components/store-logo"

type SideMenuProps = {
  navLinks: { name: string; href: string }[]
  /** Same page in the other language (absolute path); null when there is only one. */
  alternateHref: string | null
}

const SideMenu = ({ navLinks, alternateHref }: SideMenuProps) => {
  const { state: open, open: openMenu, close } = useToggleState()
  const t = useT()
  const locale = useLocale()
  const rtl = locale === "ur"

  const sideMenuItems = [
    { name: t("shell.home"), href: "/" },
    ...navLinks,
    { name: t("shell.about"), href: "/about" },
    { name: t("shell.account"), href: "/account" },
    { name: t("shell.cart"), href: "/cart" },
    { name: t("shell.contact"), href: "/contact" },
  ]

  return (
    <>
      <button
        type="button"
        data-testid="nav-menu-button"
        className="flex h-11 w-11 items-center justify-center rounded-md text-grey-80 hover:bg-brand-50 hover:text-brand-700"
        onClick={openMenu}
        aria-label={t("shell.menu.open")}
        aria-expanded={open}
      >
        <BarsThree />
      </button>

      <Transition show={open} as={Fragment}>
        <Dialog onClose={close} className="relative z-[60] lg:hidden">
          <TransitionChild
            as={Fragment}
            enter="ease-out duration-200"
            enterFrom="opacity-0"
            enterTo="opacity-100"
            leave="ease-in duration-150"
            leaveFrom="opacity-100"
            leaveTo="opacity-0"
          >
            <div className="fixed inset-0 bg-black/40" aria-hidden="true" />
          </TransitionChild>

          <div className="fixed inset-0 flex justify-start">
            <TransitionChild
              as={Fragment}
              enter="ease-out duration-200"
              enterFrom={rtl ? "translate-x-full" : "-translate-x-full"}
              enterTo="translate-x-0"
              leave="ease-in duration-150"
              leaveFrom="translate-x-0"
              leaveTo={rtl ? "translate-x-full" : "-translate-x-full"}
            >
              <DialogPanel
                className="flex h-full w-[86vw] max-w-sm flex-col bg-white shadow-xl"
                data-testid="nav-menu-popup"
              >
                <div className="flex items-center justify-between border-b border-grey-20 px-4 py-3">
                  <DialogTitle className="sr-only">
                    {t("shell.menu.title")} · {storeName()}
                  </DialogTitle>
                  <StoreLogo
                    variant="header"
                    className="h-8 max-w-[11rem]"
                    href="/"
                    onClick={close}
                  />
                  <button
                    type="button"
                    data-testid="close-menu-button"
                    onClick={close}
                    aria-label={t("shell.menu.close")}
                    className="flex h-11 w-11 items-center justify-center rounded-md hover:bg-grey-10"
                  >
                    <XMark />
                  </button>
                </div>

                <ul className="flex flex-1 flex-col gap-1 overflow-y-auto p-3">
                  {sideMenuItems.map((item) => (
                    <li key={`${item.name}-${item.href}`}>
                      <LocalizedClientLink
                        href={item.href}
                        className="block rounded-md px-3 py-3 text-base text-grey-80 hover:bg-brand-50 hover:text-brand-700"
                        onClick={close}
                      >
                        {item.name}
                      </LocalizedClientLink>
                    </li>
                  ))}
                </ul>

                <div className="space-y-3 border-t border-grey-20 p-4">
                  {alternateHref ? (
                    <a
                      href={alternateHref}
                      hrefLang={LOCALE_BCP47[rtl ? "en" : "ur"]}
                      className="flex min-h-11 items-center justify-between rounded-md border border-grey-20 px-3 text-sm font-medium text-grey-80 hover:border-brand-300 hover:bg-brand-50"
                    >
                      <span>{t("shell.language")}</span>
                      <span lang={rtl ? "en" : "ur"} className="lang-switch">
                        {rtl ? t("shell.switchToEnglish") : t("shell.switchToUrdu")}
                      </span>
                    </a>
                  ) : null}
                  <p className="text-xs text-grey-50">
                    © {new Date().getFullYear()} {storeName()}
                  </p>
                </div>
              </DialogPanel>
            </TransitionChild>
          </div>
        </Dialog>
      </Transition>
    </>
  )
}

export default SideMenu
