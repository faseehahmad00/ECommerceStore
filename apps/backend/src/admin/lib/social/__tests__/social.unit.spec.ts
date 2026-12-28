import { BUILTIN_TEMPLATES, CAPTIONS } from "../../../../modules/social-media/builtin"
import { checkTemplate, fillCaption, fillTemplate, imageName, imagesIn, placeholdersIn } from "../fill-template"
import { groupProducts } from "../group"
import { hasOwnLayout, imageFile } from "../sizes"
import { multiValues, productValues, postPack, postTitle } from "../product-text"
import { promoProblem, promoValues } from "../promo-values"
import { crc32, zipFiles } from "../zip"

describe("fillTemplate", () => {
  it("escapes values, and keeps HTML only when asked", () => {
    const values = { a: "<b>&" }
    expect(fillTemplate("{{a}}", values, "en")).toBe("&#60;b&#62;&#38;")
    expect(fillTemplate("{{{a}}}", values, "en")).toBe("<b>&")
  })

  it("keeps or drops sections, nested ones too", () => {
    const html = "{{#a}}A{{#b}}B{{/b}}{{/a}}{{^a}}none{{/a}}"
    expect(fillTemplate(html, { a: "1", b: "1" }, "en")).toBe("AB")
    expect(fillTemplate(html, { a: "1" }, "en")).toBe("A")
    expect(fillTemplate(html, {}, "en")).toBe("none")
  })

  it("wraps numbers in Urdu text but not inside a tag", () => {
    expect(fillTemplate('<p class="{{a}}">{{a}}</p>', { a: "60 ملی" }, "ur")).toBe(
      '<p class="60 ملی"><span class="n" dir="ltr">60</span> ملی</p>'
    )
  })

  it("keeps Latin words in Urdu text together", () => {
    expect(fillTemplate("{{a}}", { a: "نام (Acme 11.11 deal) اور 3X" }, "ur")).toBe(
      'نام <span class="n" dir="ltr" style="white-space:nowrap">(Acme 11.11 deal)</span> اور <span class="n" dir="ltr">3X</span>'
    )
  })

  it("keeps an amount in one piece", () => {
    const n = (text: string) => `<span class="n" dir="ltr">${text}</span>`
    expect(fillTemplate("{{a}}", { a: "کم از کم آرڈر 2,000 روپے • 12,50,000" }, "ur")).toContain(`آرڈر ${n("2,000")} روپے`)
    expect(fillTemplate("{{a}}", { a: "10\u00a0/ 20" }, "ur")).toBe(
      `${n("10")}<span style="white-space:nowrap"> /</span> ${n("20")}`
    )
  })

  it("leaves pictures for the renderer", () => {
    expect(fillTemplate("{{image.mark}}", {}, "en")).toBe("{{image.mark}}")
  })
})

describe("lists", () => {
  const post = { title: "A <b>", brand: "Acme", pack: "", price: 1250, priceFrom: false }
  const photo = { src: "data:x", className: "wide" }
  const values = multiValues("Heading", [{ post, photo }, { post: { ...post, title: "B", pack: "60 ml" }, photo }], "en")

  it("repeats a part for each item, with the item's own sections", () => {
    expect(fillTemplate("{{heading}}:{{#products}}[{{title}}{{#pack}} {{pack}}{{/pack}}]{{/products}}{{#many}}!{{/many}}", values, "en")).toBe(
      "Heading:[A &#60;b&#62;][B 60 ml]"
    )
  })

  it("writes captions as plain text", () => {
    expect(fillCaption("{{#products}}{{title}}: {{amount}}\n{{/products}}", values)).toBe("A <b>: 1,250\nB: 1,250\n")
    expect(fillCaption("{{a}}", { a: "BL\u20111 USD\u00a05" })).toBe("BL-1 USD 5")
  })

  it("spreads products evenly over images", () => {
    const sizes = (count: number, most: number) =>
      groupProducts(Array.from({ length: count }, (_, i) => i), most).map((group) => group.length)
    expect(sizes(7, 6)).toEqual([4, 3])
    expect(sizes(4, 4)).toEqual([4])
    expect(sizes(9, 4)).toEqual([3, 3, 3])
    expect(groupProducts([1, 2, 3, 4, 5], 3).flat()).toEqual([1, 2, 3, 4, 5])
  })
})

describe("sizes", () => {
  it("knows which sizes a design lays out itself", () => {
    expect(hasOwnLayout("a{}", "post")).toBe(true)
    expect(hasOwnLayout("a{}", "story")).toBe(false)
    expect(hasOwnLayout("section[data-size=story]{}", "story")).toBe(true)
    expect(hasOwnLayout('section[data-size="square"]{}', "story")).toBe(false)
  })

  it("names files", () => {
    expect(imageFile("a", "en", "post")).toBe("a-en.png")
    expect(imageFile("a", "ur", "story")).toBe("a-ur-story.png")
  })
})

describe("checkTemplate", () => {
  it("finds unclosed sections and unknown fields", () => {
    expect(checkTemplate("{{#a}}x", ["a"])).toHaveLength(1)
    expect(checkTemplate("{{b}}", ["a"])).toHaveLength(1)
    expect(checkTemplate("{{#a}}{{a}}{{/a}}", ["a"])).toEqual([])
  })
})

describe("template pictures", () => {
  it("lists the pictures the code places, once each", () => {
    expect(imagesIn('<img src="{{image.lockup}}">{{ image.my-logo }}{{image.lockup}}{{photo}}')).toEqual([
      "lockup",
      "my-logo",
    ])
  })

  it("names an upload after its file, without taking a used name", () => {
    expect(imageName("My Logo (1).png", [])).toBe("my-logo-1")
    expect(imageName("logo.png", ["logo", "logo-2"])).toBe("logo-3")
    expect(imageName("لوگو.png", [])).toBe("picture")
  })
})

describe("product words", () => {
  it("leaves the brand out of the name", () => {
    expect(postTitle("Desk  Lamp (Acme)", "Acme")).toBe("Desk Lamp")
    expect(postTitle("Desk Lamp (large)", "Acme")).toBe("Desk Lamp (large)")
  })

  it("joins sizes", () => {
    expect(postPack(["120 ml", "60ml"], "en")).toBe("60 / 120 ml")
    expect(postPack(["30 ml", "60 ml", "120 ml", "450 ml"], "en")).toBe("30 to 450 ml")
    expect(postPack(["S", "M", "L"], "en")).toBe("S / M / L")
    expect(postPack(["Default variant"], "en")).toBe("")
    expect(postPack(["60 ml", "120 ml"], "ur")).toBe("60 / 120 ملی لیٹر")
  })

  it("writes prices in the store's currency", () => {
    const post = { title: "A", brand: "", pack: "", price: 1250, priceFrom: false }
    expect(productValues(post, { src: "", className: "" }, "en")).toMatchObject({
      price: "$1,250",
      currency: "$",
      amount: "1,250",
    })
    expect(productValues({ ...post, price: 9.5 }, { src: "", className: "" }, "en").price).toBe("$9.50")
  })
})

describe("promoValues", () => {
  const facts = {
    code: "SAVE5",
    offer: "5%",
    end_date: "2027-01-31",
    conditions: { en: ["One-time use only"], ur: ["صرف ایک بار قابل استعمال"] },
  }

  it("writes the discount's own end date", () => {
    expect(promoValues(facts, "en")).toMatchObject({
      valid_line: "Valid till 31 January 2027",
      end_day_ordinal: "31st",
      terms: "One-time use only",
    })
    const caption = CAPTIONS.promo.caption_ur
    expect(fillCaption(caption, promoValues(facts, "ur"))).toContain(
      "31 جنوری 2027 تک آن لائن آرڈرز پر کوڈ SAVE5 کے ساتھ 5 فیصد رعایت۔\nصرف ایک بار قابل استعمال"
    )
    expect(fillCaption(CAPTIONS.promo.caption_en, { ...promoValues(facts, "en"), facebook: true })).not.toContain("http")
    expect(promoValues(facts, "ur").valid_line).toBe("آفر 31 جنوری 2027 تک")
  })

  it("doesn't ask for a code when the discount needs none", () => {
    const bank = { ...facts, code: "BANKTRANSFER", no_code: "BANK TRANSFER" }
    for (const { caption_en, caption_ur } of [CAPTIONS.promo]) {
      for (const text of [fillCaption(caption_en, promoValues(bank, "en")), fillCaption(caption_ur, promoValues(bank, "ur"))]) {
        expect(text).not.toMatch(/BANKTRANSFER|with code|کوڈ|[Cc]ash|کیش/)
      }
    }
    const usable = BUILTIN_TEMPLATES.filter((item) => item.type === "promo" && !promoProblem(item, bank))
    expect(usable).toHaveLength(5)
    for (const item of usable) {
      expect(fillTemplate(item.html_en, promoValues(bank, "en"), "en")).not.toMatch(/BANKTRANSFER|use code|Use code|Cash on/)
      expect(fillTemplate(item.html_ur, promoValues(bank, "ur"), "ur")).not.toMatch(/BANKTRANSFER|کوڈ|کیش/)
    }
  })

  it("has no date fields without an end date", () => {
    const values = promoValues({ ...facts, end_date: null }, "en")
    expect(values.end_date).toBeUndefined()
    expect(values.valid_line).toBe("Order online today")
  })
})

describe("built-in templates", () => {
  it.each(BUILTIN_TEMPLATES.map((template) => [template.key, template] as const))(
    "%s has no fixed offer and well-formed sections",
    (_, template) => {
      for (const html of [template.html_en, template.html_ur]) {
        expect(checkTemplate(html, placeholdersIn(html))).toEqual([])
        // data-sample is only a measure for fitting, never shown.
        expect(html.replace(/ data-sample="[^"]*"/g, "")).not.toMatch(/SAVE5|2027|January|جنوری/)
        expect([template.caption_en, template.caption_ur].flatMap((text) => checkTemplate(text, placeholdersIn(text)))).toEqual([])
        if (template.type === "promo") {
          expect(html).toContain("{{terms}}")
          expect(html).toContain("{{code}}")
        }
      }
    }
  )
})

describe("zipFiles", () => {
  it("matches the standard checksum", () => {
    expect(crc32(new TextEncoder().encode("123456789"))).toBe(0xcbf43926)
  })

  it("makes a file that other tools can open", async () => {
    const zip = await zipFiles([
      { name: "a.txt", blob: new Blob(["one"]) },
      { name: "b.txt", blob: new Blob(["two"]) },
    ])
    const bytes = Buffer.from(await zip.arrayBuffer())
    expect(bytes.readUInt32LE(0)).toBe(0x04034b50)
    expect(bytes.readUInt16LE(bytes.length - 22 + 10)).toBe(2)
    const directory = bytes.readUInt32LE(bytes.length - 22 + 16)
    expect(bytes.readUInt32LE(directory)).toBe(0x02014b50)
  })
})
