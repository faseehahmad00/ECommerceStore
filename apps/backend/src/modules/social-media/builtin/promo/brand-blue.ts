import type { BuiltinTemplate } from "../types"

const template: BuiltinTemplate = {
  key: "promo-brand-blue",
  name: "Brand blue",
  type: "promo",
  css: `section{position:relative;width:1080px;height:1350px;overflow:hidden;font-family:Source Sans;font-variant-numeric:lining-nums}
.abs{position:absolute}
.row{display:flex}
.col{display:flex;flex-direction:column;align-items:center;text-align:center}
.pf{font-family:Playfair;font-weight:700}
.mo{font-family:Montserrat}
.ur{font-family:Mehr Nastaliq,Source Sans;font-weight:400;letter-spacing:0;word-spacing:.12em}
.ur .n,.n{font-family:Source Sans;font-weight:700;font-size:.92em;margin:0 .12em;letter-spacing:0}
.n.pf{font-family:Playfair;font-weight:800;font-size:1em}
.foot{position:absolute;left:56px;right:56px;bottom:26px;height:46px;display:flex;justify-content:space-between;align-items:center;font-family:Source Sans;font-size:28px;font-weight:600;white-space:nowrap}
.foot span{display:flex;align-items:center;gap:10px}
.foot .n{display:inline;margin:0}
.ic{width:30px;height:30px}
.site{position:absolute;left:56px;right:56px;top:1112px;height:146px;display:flex;align-items:center;justify-content:center;gap:28px;font-family:Source Sans;box-shadow:0 10px 24px #0002}
.site .url{display:block;font-size:76px;line-height:1.02;font-weight:800;letter-spacing:-.01em}
.has-terms .site{height:96px}.has-terms .site [data-say]{display:none}.has-terms .site svg{width:58px;height:58px}
.terms{position:absolute;left:56px;right:56px;top:1212px;height:66px;display:flex;align-items:center;justify-content:center;text-align:center;font-size:29px;line-height:1.2;font-weight:700}.terms .ur{font-size:30px;line-height:1.7}`,
  html_en: `<section lang="en" dir="ltr" class="{{#terms}}has-terms {{/terms}}mo" style="background:#fff;color:#1a1613">
<div class="abs" style="inset:0;background:#6bb3e2;clip-path:polygon(0 300px,100% 160px,100% 750px,0 890px)"></div>
<div class="abs" style="inset:0;background:#d5282e;clip-path:polygon(0 890px,100% 750px,100% 770px,0 910px)"></div>
<img class="abs" src="{{image.lockup}}" style="width:440px;inset-inline-start:46px;top:20px;">
<div class="abs" style="inset-inline-end:64px;top:46px;text-align:end">
<div style="font-size:30px;font-weight:700;line-height:1.3;max-width:400px;">{{tagline}}</div></div>
<div class="abs" style="left:84px;right:60px;top:330px;transform:rotate(-7.4deg);transform-origin:left center">
<div style="font-size:54px;font-weight:800;">FLAT</div>
<div class="row" style="align-items:center;gap:40px"><b dir="ltr" data-fit="" style="font-size:290px;font-weight:900;line-height:.9;letter-spacing:-.06em"><span data-sample="5%">{{offer}}</span></b>
<div style="font-size:200px;font-weight:900;line-height:.9;letter-spacing:-.01em;color:#fff">OFF</div></div>
<div style="font-size:42px;font-weight:700;margin-top:22px;line-height:1.2;">The things you like<br>at prices you’ll love</div></div>
<div class="abs row" style="left:64px;right:64px;top:934px;height:150px;justify-content:space-between;align-items:center">
<div class="col" style="background:#1a1613;color:#fff;padding:12px 34px 14px">
<div style="font-size:28px;font-weight:600;">{{^no_code}}Online orders only, code{{/no_code}}{{#no_code}}Online orders only{{/no_code}}</div><b dir="ltr" data-fit="" style="font-size:80px;line-height:1;font-weight:900;letter-spacing:.04em"><span data-sample="SAVE5">{{code}}</span></b></div>
<div style="text-align:end">
<div data-fit="" style="font-size:34px;font-weight:600;line-height:1.3;">{{#end_date}}Valid till<br><b style="font-size:46px;color:#c01f26"><span data-sample="31 January 2027">{{end_date}}</span></b>{{/end_date}}{{^end_date}}Order online<br><b style="font-size:46px;color:#c01f26">today</b>{{/end_date}}</div></div></div>
<div class="site" style="background:#d5282e;color:#fff;border-radius:0px;">
<svg width="82" height="82" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.700"><circle cx="12" cy="12" r="10"></circle><path d="M2 12h20M12 2c3.500 3 4.500 6.500 4.500 10S15.500 19 12 22c-3.500-3-4.500-6.500-4.500-10S8.500 5 12 2z"></path></svg>
<div>
<div data-say="" style="font-size:30px;line-height:1;font-weight:600;">Shop online at</div><b class="url" data-shrink="34" dir="ltr">{{site}}</b></div></div>{{#terms}}
<div class="terms" style="color:#1a1613">
<div data-shrink="16">{{terms}}</div></div>{{/terms}}
<div class="foot" style="color:#1a1613">{{#store_address}}<span>
<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="#c01f26" stroke-width="2"><path d="M12 22s7-7.200 7-12.500A7 7 0 0 0 5 9.500C5 14.800 12 22 12 22z"></path><circle cx="12" cy="9.500" r="2.600"></circle></svg>
<div style="font-size:28px;" data-shrink="16">{{store_address}}</div></span>{{/store_address}}{{#store_phone}}<span dir="ltr">
<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="#c01f26" stroke-width="2" stroke-linejoin="round"><path d="M3 21l1.500-4.800A9 9 0 1 1 8 19.700z"></path><path d="M9 8.200c-.8 3.600 3.200 7.600 6.800 6.800l.4-1.900-2.100-1-1 .9c-1-.5-1.700-1.200-2.200-2.200l.9-1-1-2.100z" fill="#c01f26" stroke="none"></path></svg>{{store_phone}}</span>{{/store_phone}}</div>
</section>`,
  html_ur: `<section lang="ur" dir="rtl" class="{{#terms}}has-terms {{/terms}}mo" style="background:#fff;color:#1a1613">
<div class="abs" style="inset:0;background:#6bb3e2;clip-path:polygon(0 300px,100% 160px,100% 750px,0 890px)"></div>
<div class="abs" style="inset:0;background:#d5282e;clip-path:polygon(0 890px,100% 750px,100% 770px,0 910px)"></div>
<img class="abs" src="{{image.lockup}}" style="width:440px;inset-inline-start:46px;top:20px;">
<div class="abs" style="inset-inline-end:64px;top:46px;text-align:end">
<div class="ur" lang="ur" style="font-size:34px;line-height:1.6;margin-top:-10px;max-width:400px;">{{tagline}}</div></div>
<div class="abs" style="left:84px;right:60px;top:340px;transform:rotate(-7.4deg);transform-origin:left center">
<div class="ur" lang="ur" style="font-size:1px;"></div>
<div class="row" style="align-items:center;gap:40px"><b dir="ltr" data-fit="" style="font-size:290px;font-weight:900;line-height:.9;letter-spacing:-.06em"><span data-sample="5%">{{offer}}</span></b>
<div class="ur" lang="ur" style="font-size:118px;line-height:1.35;color:#fff">فلیٹ<br>رعایت</div></div>
<div class="ur" lang="ur" style="font-size:46px;line-height:1.6;margin-top:6px;">آپ کی پسندیدہ مصنوعات<br>ایسی قیمت پر جو آپ کو پسند آئے</div></div>
<div class="abs row" style="left:64px;right:64px;top:934px;height:150px;justify-content:space-between;align-items:center">
<div class="col" style="background:#1a1613;color:#fff;padding:12px 34px 14px">
<div class="ur" lang="ur" style="font-size:32px;line-height:1.5;">{{^no_code}}صرف آن لائن آرڈرز کے لیے کوڈ{{/no_code}}{{#no_code}}صرف آن لائن آرڈرز کے لیے{{/no_code}}</div><b dir="ltr" data-fit="" style="font-size:80px;line-height:1;font-weight:900;letter-spacing:.04em"><span data-sample="SAVE5">{{code}}</span></b></div>
<div style="text-align:end">
<div class="ur" lang="ur" data-fit="" style="font-size:38px;line-height:1.7;">{{#end_date}}آفر<br><span style="color:#c01f26;font-size:1.25em"><span data-sample="31 جنوری 2027">{{end_date}}</span> تک</span>{{/end_date}}{{^end_date}}آن لائن<br><span style="color:#c01f26;font-size:1.25em">آج ہی آرڈر کریں</span>{{/end_date}}</div></div></div>
<div class="site" style="background:#d5282e;color:#fff;border-radius:0px;">
<svg width="82" height="82" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.700"><circle cx="12" cy="12" r="10"></circle><path d="M2 12h20M12 2c3.500 3 4.500 6.500 4.500 10S15.500 19 12 22c-3.500-3-4.500-6.500-4.500-10S8.500 5 12 2z"></path></svg>
<div>
<div data-say="" class="ur" lang="ur" style="font-size:36px;line-height:1.3;">آن لائن خریداری کے لیے</div><b class="url" data-shrink="34" dir="ltr">{{site}}</b></div></div>{{#terms}}
<div class="terms" style="color:#1a1613">
<div data-shrink="16" class="ur">{{terms}}</div></div>{{/terms}}
<div class="foot" style="color:#1a1613">{{#store_address}}<span>
<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="#c01f26" stroke-width="2"><path d="M12 22s7-7.200 7-12.500A7 7 0 0 0 5 9.500C5 14.800 12 22 12 22z"></path><circle cx="12" cy="9.500" r="2.600"></circle></svg>
<div style="font-size:31px;line-height:1.5;" data-shrink="16">{{store_address}}</div></span>{{/store_address}}{{#store_phone}}<span dir="ltr">
<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="#c01f26" stroke-width="2" stroke-linejoin="round"><path d="M3 21l1.500-4.800A9 9 0 1 1 8 19.700z"></path><path d="M9 8.200c-.8 3.600 3.200 7.600 6.800 6.800l.4-1.900-2.100-1-1 .9c-1-.5-1.700-1.200-2.200-2.200l.9-1-1-2.100z" fill="#c01f26" stroke="none"></path></svg>{{store_phone}}</span>{{/store_phone}}</div>
</section>`,
}

export default template
