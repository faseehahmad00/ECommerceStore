# Configuration

There are three places for settings:

| Where | What |
| --- | --- |
| Admin, **Store Front Assets** | Everything visitors see: name, logos, colours, images, texts, contact details, payment methods |
| Admin, **Settings** and **Products** | Products, prices, delivery, tax, countries, staff accounts |
| The `.env` file | Web addresses, secret keys, first country and currency |

## Store Front Assets

An empty field is simply not shown in the shop. Saved changes appear within
seconds. Images can be PNG, JPG, WebP or SVG.

| Section | Contents |
| --- | --- |
| Business | Store name, short name for phones, legal name, tagline, description, founding year, time zone |
| Logos | Logo, logo for dark backgrounds, icon, browser tab icon, home page logo, email logo, sharing image |
| Colours | Main colour and home page banner background. A main colour that is too light for white text is darkened by itself |
| Contact | Email, address for new orders, phones, WhatsApp, postal address, opening hours, map |
| Social media | Facebook, Instagram, TikTok, YouTube, X, LinkedIn, Pinterest |
| Header | Announcement bar and extra menu links |
| Home page | Banner image, title, text and button, highlights, an extra text block, brands, category pictures |
| Pages | About us, delivery, returns, terms, privacy, questions and answers |
| Payment | Cash on delivery, bank transfer with account details and an optional discount |
| Search engines and footer | Title and text for search results, footer note, credit line |
| Urdu | Turns on the second language and holds its texts |

Page texts use Markdown:

```markdown
## Delivery times

We send orders within **two working days**.

- City: 1 to 2 days
- Other places: 3 to 5 days

[Contact us](/contact)
```

### Image sizes

| Image | Size |
| --- | --- |
| Logo | Wide, at least 400 pixels |
| Icon | Square, at least 512 × 512 |
| Email logo | PNG or JPG; many mail apps do not show SVG |
| Banner | At least 1200 pixels wide |
| Sharing image | 1200 × 630 |

### Bank transfer

Turn on **Bank transfer** and enter an account number or IBAN; without one the
method is not offered. A discount above 0 is taken off when a customer chooses
bank transfer. Check your account before you send the goods: the shop does not
know when the money arrives.

## Products

- **Brand**: add a metadata entry `brand` to a product. The shop then has a page
  and a filter for that brand.
- **Order of featured products**: metadata `featured_rank`, a number.
- **Category menu**: active categories appear in the header by themselves. Add
  pictures for them in Store Front Assets under Home page.
- **Urdu**: product metadata `title_ur`, `description_ur` and `brand_ur`;
  category metadata `name_ur` and `description_ur`. A product's Urdu text shows
  only after you also set `translation_ur_reviewed` to `true`.

## Delivery

**Settings, Locations & Shipping** holds the delivery methods. The first start
creates one, "Standard delivery". Add zones and prices there, for example a
cheaper rate for one city or free delivery above an amount. The checkout shows
every method that fits the customer's address, with the cheapest one selected.

The shop can also state delivery and return times to search engines. It does so
only when all of these metadata entries are on the region
(**Settings, Regions**, your region, **Metadata**):

| Key | Example |
| --- | --- |
| `return_window_days` | `30` |
| `free_returns` | `false` |
| `shipping_rate` | `5` |
| `handling_days_min`, `handling_days_max` | `0`, `1` |
| `transit_days_min`, `transit_days_max` | `2`, `5` |

## Selling to more countries

**Settings, Regions** groups countries that share a currency. Add a country to
your region, or a new region for another currency. Then add a delivery zone and,
for a new currency, prices for your products. List extra currencies in
`STORE_EXTRA_CURRENCIES` in `.env` so that search can sort by price in them.

## Email

Open **Email** in the admin and enter the SMTP details of your mail account,
then send a test message. Many providers need an app password. Until this is
set up, no order emails are sent and the contact form reports an error.

## The .env file

`./setup.sh` writes it. [.env.template](../.env.template) explains each value.
After a change run `docker compose up -d --build`.

- `STORE_NAME`, `STORE_EMAIL` and `STORE_TIMEZONE` only count until you save
  Store Front Assets for the first time.
- `STORE_COUNTRY` and `STORE_CURRENCY` create the first sales region on the first
  start. Later, change regions in the admin and keep these two equal to your main
  country and currency.
- Never share this file or add it to git.
