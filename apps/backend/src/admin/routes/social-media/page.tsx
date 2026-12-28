import { withStore } from "../../lib/store-context"
import { defineRouteConfig } from "@medusajs/admin-sdk"
import { Badge, Button, Checkbox, Container, Heading, Input, Select, Table, Text, toast } from "@medusajs/ui"
import { useCallback, useEffect, useRef, useState } from "react"
import { Link } from "react-router-dom"
import { api, errorText, listProducts, setPosted, type SocialProduct } from "../../lib/social/api"
import { ProductImageModal } from "../../lib/social/product-image-modal"

const PAGE = 50
/** Enough for a week of posts, and still a download a browser can hold. */
const MOST = 200
const ANY = "any"

const POSTED = [
  { value: "no", label: "Not posted" },
  { value: "yes", label: "Posted" },
  { value: "all", label: "All products" },
]

type Option = { id: string; label: string }

const SocialMediaPage = () => {
  const [posted, setPostedFilter] = useState("no")
  const [search, setSearch] = useState("")
  const [q, setQ] = useState("")
  const [category, setCategory] = useState(ANY)
  const [collection, setCollection] = useState(ANY)
  const [categories, setCategories] = useState<Option[]>([])
  const [collections, setCollections] = useState<Option[]>([])
  const [page, setPage] = useState(0)
  const [rows, setRows] = useState<SocialProduct[]>([])
  const [count, setCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState<Map<string, SocialProduct>>(new Map())
  const [open, setOpen] = useState<SocialProduct[] | null>(null)
  const [saving, setSaving] = useState(false)
  const request = useRef(0)

  useEffect(() => {
    api<{ product_categories: { id: string; name: string }[] }>(
      "/admin/product-categories?limit=200&fields=id,name"
    ).then(
      (body) => setCategories(body.product_categories.map(({ id, name }) => ({ id, label: name }))),
      () => undefined
    )
    api<{ collections: { id: string; title: string }[] }>(
      "/admin/collections?limit=200&fields=id,title&order=title"
    ).then(
      (body) => setCollections(body.collections.map(({ id, title }) => ({ id, label: title }))),
      () => undefined
    )
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => {
      setQ(search.trim())
      setPage(0)
    }, 300)
    return () => clearTimeout(timer)
  }, [search])

  const load = useCallback(async () => {
    const id = ++request.current
    setLoading(true)
    try {
      const body = await listProducts({
        posted,
        limit: String(PAGE),
        offset: String(page * PAGE),
        ...(q ? { q } : {}),
        ...(category !== ANY ? { category_id: category } : {}),
        ...(collection !== ANY ? { collection_id: collection } : {}),
      })
      if (id === request.current) {
        setRows(body.products)
        setCount(body.count)
      }
    } catch (error) {
      toast.error(errorText(error))
    } finally {
      if (id === request.current) {
        setLoading(false)
      }
    }
  }, [posted, page, q, category, collection])

  useEffect(() => {
    void load()
  }, [load])

  const pick = (items: SocialProduct[], on: boolean) => {
    const next = new Map(selected)
    for (const item of items) {
      if (!on) {
        next.delete(item.id)
      } else if (next.size < MOST) {
        next.set(item.id, item)
      }
    }
    if (on && items.some((item) => !next.has(item.id))) {
      toast.info(`You can select up to ${MOST} products at a time`)
    }
    setSelected(next)
  }

  const mark = async (ids: string[], value: boolean) => {
    setSaving(true)
    try {
      await setPosted(ids, value)
      toast.success(
        `${ids.length} ${ids.length === 1 ? "product" : "products"} marked as ${value ? "posted" : "not posted"}`
      )
      setSelected(new Map())
      await load()
    } catch (error) {
      toast.error(errorText(error))
    } finally {
      setSaving(false)
    }
  }

  const onPage = rows.filter((row) => selected.has(row.id)).length
  const pages = Math.max(1, Math.ceil(count / PAGE))

  return (
    <Container className="divide-y p-0">
      <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4">
        <div>
          <Heading level="h1">Social media images</Heading>
          <Text size="small" className="text-ui-fg-subtle">
            Select products, choose a template and download their images to post.
          </Text>
        </div>
        <Button size="small" variant="secondary" asChild>
          <Link to="/social-templates">Templates</Link>
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-3 px-6 py-4">
        <div className="flex gap-2" role="group" aria-label="Posted on social media">
          {POSTED.map(({ value, label }) => (
            <Button
              key={value}
              size="small"
              variant={posted === value ? "primary" : "secondary"}
              aria-pressed={posted === value}
              onClick={() => {
                setPostedFilter(value)
                setPage(0)
              }}
            >
              {label}
            </Button>
          ))}
        </div>
        {[
          { label: "All categories", value: category, set: setCategory, options: categories },
          { label: "All collections", value: collection, set: setCollection, options: collections },
        ].map(({ label, value, set, options }) =>
          options.length ? (
            <div key={label} className="w-48">
              <Select
                size="small"
                value={value}
                onValueChange={(next) => {
                  set(next)
                  setPage(0)
                }}
              >
                <Select.Trigger aria-label={label}>
                  <Select.Value />
                </Select.Trigger>
                <Select.Content>
                  <Select.Item value={ANY}>{label}</Select.Item>
                  {options.map((option) => (
                    <Select.Item key={option.id} value={option.id}>{option.label}</Select.Item>
                  ))}
                </Select.Content>
              </Select>
            </div>
          ) : null
        )}
        <div className="w-64">
          <Input
            type="search"
            size="small"
            placeholder="Search products"
            aria-label="Search products"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
      </div>

      {selected.size && !open ? (
        <div className="bg-ui-bg-subtle sticky top-0 z-10 flex flex-wrap items-center gap-2 px-6 py-3">
          <Text size="small" weight="plus" className="mr-2">{selected.size} selected</Text>
          <Button size="small" onClick={() => setOpen([...selected.values()])}>Make images</Button>
          <Button size="small" variant="secondary" disabled={saving} onClick={() => void mark([...selected.keys()], true)}>
            Mark as posted
          </Button>
          <Button size="small" variant="secondary" disabled={saving} onClick={() => void mark([...selected.keys()], false)}>
            Mark as not posted
          </Button>
          <Button size="small" variant="transparent" onClick={() => setSelected(new Map())}>Clear</Button>
        </div>
      ) : null}

      <div className="overflow-x-auto">
        <Table>
          <Table.Header>
            <Table.Row>
              <Table.HeaderCell className="w-10">
                <Checkbox
                  aria-label="Select this page"
                  checked={rows.length > 0 && onPage === rows.length ? true : onPage ? "indeterminate" : false}
                  onCheckedChange={(checked) => pick(rows, checked === true)}
                />
              </Table.HeaderCell>
              <Table.HeaderCell>Product</Table.HeaderCell>
              <Table.HeaderCell>Urdu name</Table.HeaderCell>
              <Table.HeaderCell>Brand</Table.HeaderCell>
              <Table.HeaderCell className="whitespace-nowrap">Social media</Table.HeaderCell>
              <Table.HeaderCell />
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {rows.map((row) => (
              <Table.Row key={row.id}>
                <Table.Cell>
                  <Checkbox
                    aria-label={`Select ${row.title}`}
                    checked={selected.has(row.id)}
                    onCheckedChange={(checked) => pick([row], checked === true)}
                  />
                </Table.Cell>
                <Table.Cell>
                  <Link to={`/products/${row.id}`} className="flex items-center gap-x-3 py-2">
                    <span className="bg-ui-bg-component h-10 w-8 shrink-0 overflow-hidden rounded">
                      {row.thumbnail ? <img src={row.thumbnail} alt="" loading="lazy" className="h-full w-full object-cover" /> : null}
                    </span>
                    <span>
                      {row.title}
                      {row.photo ? null : <span className="text-ui-fg-error block txt-compact-xsmall">No photo</span>}
                    </span>
                  </Link>
                </Table.Cell>
                <Table.Cell>
                  {row.title_ur ? <span lang="ur" dir="rtl">{row.title_ur}</span> : <span className="text-ui-fg-muted">None</span>}
                </Table.Cell>
                <Table.Cell>{row.brand}</Table.Cell>
                <Table.Cell>
                  <Badge size="2xsmall" className="whitespace-nowrap" color={row.posted_at ? "green" : "grey"}>
                    {row.posted_at ? "Posted" : "Not posted"}
                  </Badge>
                </Table.Cell>
                <Table.Cell className="text-right">
                  <Button size="small" variant="transparent" className="whitespace-nowrap" onClick={() => setOpen([row])}>Make image</Button>
                </Table.Cell>
              </Table.Row>
            ))}
          </Table.Body>
        </Table>
        {!rows.length ? (
          <Text size="small" className="text-ui-fg-subtle px-6 py-8 text-center">
            {loading ? "Loading products…" : "No products match these filters."}
          </Text>
        ) : null}
      </div>
      <Table.Pagination
        count={count}
        pageSize={PAGE}
        pageIndex={page}
        pageCount={pages}
        canPreviousPage={page > 0}
        canNextPage={page < pages - 1}
        previousPage={() => setPage(page - 1)}
        nextPage={() => setPage(page + 1)}
      />

      {open ? (
        <ProductImageModal
          products={open}
          onClose={() => setOpen(null)}
          onChange={() => {
            setSelected(new Map())
            void load()
          }}
        />
      ) : null}
    </Container>
  )
}

export const config = defineRouteConfig({
  label: "Social media images",
  nested: "/products",
})

const Page = withStore(SocialMediaPage)

export default Page
