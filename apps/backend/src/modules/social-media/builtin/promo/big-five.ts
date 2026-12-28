import type { BuiltinTemplate } from "../types"

const template: BuiltinTemplate = {
  key: "promo-big-five",
  name: "Big number",
  type: "promo",
  css: `section{position:relative;width:1080px;height:1350px;overflow:hidden;font-family:Source Sans;font-variant-numeric:lining-nums}
.abs{position:absolute}
.row{display:flex}
.col{display:flex;flex-direction:column;align-items:center;text-align:center}
.pf{font-family:Playfair;font-weight:700}
.br{font-family:Bricolage}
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
  html_en: `<section lang="en" dir="ltr" class="{{#terms}}has-terms {{/terms}}br" style="background:#f2b632;color:#06332a">
<img class="abs" src="{{image.lockup}}" style="width:370px;inset-inline-start:46px;top:36px;filter:brightness(0)">
<div class="abs" style="inset-inline-end:64px;top:62px;text-align:end">
<div data-fit="" style="font-size:36px;font-weight:700;line-height:1.2;">{{#end_date}}Valid till<br><span data-sample="31 January 2027">{{end_date}}</span>{{/end_date}}{{^end_date}}Order online<br>today{{/end_date}}</div></div>
<div class="abs" style="left:0;right:0;top:170px;text-align:center">
<div class="br" dir="ltr" data-fit="" style="font-size:600px;font-weight:800;line-height:1;letter-spacing:-.07em;text-indent:-.05em"><span data-sample="5%">{{offer}}</span></div></div>
<div class="abs row" style="left:64px;right:64px;top:772px;height:150px;justify-content:space-between;align-items:center">
<div style="font-size:124px;font-weight:800;line-height:.95;letter-spacing:-.03em;">Flat off</div>
<div class="col" style="background:#06332a;color:#fff;border-radius:24px;padding:14px 38px 18px">
<div style="font-size:30px;font-weight:600;">{{^no_code}}Use code{{/no_code}}{{#no_code}}Online{{/no_code}}</div><b dir="ltr" data-fit="" style="font-size:84px;font-weight:800;line-height:1;letter-spacing:.03em"><span data-sample="SAVE5">{{code}}</span></b></div></div>
<div class="abs" style="left:64px;right:64px;top:958px">
<div style="font-size:42px;font-weight:600;line-height:1.22;">The things you like at prices you’ll love. Online orders only.</div></div>
<div class="site" style="background:#06332a;color:#f2b632;border-radius:71px;">
<svg width="82" height="82" viewBox="0 0 24 24" fill="none" stroke="#f2b632" stroke-width="1.700"><circle cx="12" cy="12" r="10"></circle><path d="M2 12h20M12 2c3.500 3 4.500 6.500 4.500 10S15.500 19 12 22c-3.500-3-4.500-6.500-4.500-10S8.500 5 12 2z"></path></svg>
<div>
<div data-say="" style="font-size:30px;line-height:1;font-weight:600;">Shop online at</div><b class="url" data-shrink="34" dir="ltr">{{site}}</b></div></div>{{#terms}}
<div class="terms" style="color:#06332a">
<div data-shrink="16">{{terms}}</div></div>{{/terms}}
<div class="foot" style="color:#06332a">{{#store_address}}<span>
<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="#06332a" stroke-width="2"><path d="M12 22s7-7.200 7-12.500A7 7 0 0 0 5 9.500C5 14.800 12 22 12 22z"></path><circle cx="12" cy="9.500" r="2.600"></circle></svg>
<div style="font-size:28px;" data-shrink="16">{{store_address}}</div></span>{{/store_address}}{{#store_phone}}<span dir="ltr">
<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="#06332a" stroke-width="2" stroke-linejoin="round"><path d="M3 21l1.500-4.800A9 9 0 1 1 8 19.700z"></path><path d="M9 8.200c-.8 3.600 3.200 7.600 6.800 6.800l.4-1.900-2.100-1-1 .9c-1-.5-1.700-1.200-2.200-2.200l.9-1-1-2.100z" fill="#06332a" stroke="none"></path></svg>{{store_phone}}</span>{{/store_phone}}</div>
</section>`,
  html_ur: `<section lang="ur" dir="rtl" class="{{#terms}}has-terms {{/terms}}br" style="background:#f2b632;color:#06332a">
<img class="abs" src="{{image.lockup}}" style="width:370px;inset-inline-start:46px;top:36px;filter:brightness(0)">
<div class="abs" style="inset-inline-end:64px;top:62px;text-align:end">
<div class="ur" lang="ur" data-fit="" style="font-size:40px;line-height:1.65;margin-top:-18px;">{{#end_date}}آفر <span data-sample="31 جنوری 2027">{{end_date}}</span><br>تک{{/end_date}}{{^end_date}}آج ہی آن لائن<br>آرڈر کریں{{/end_date}}</div></div>
<div class="abs" style="left:0;right:0;top:170px;text-align:center">
<div class="br" dir="ltr" data-fit="" style="font-size:600px;font-weight:800;line-height:1;letter-spacing:-.07em;text-indent:-.05em"><span data-sample="5%">{{offer}}</span></div></div>
<div class="abs row" style="left:64px;right:64px;top:772px;height:150px;justify-content:space-between;align-items:center">
<div class="ur" lang="ur" style="font-size:112px;line-height:1.5;">فلیٹ رعایت</div>
<div class="col" style="background:#06332a;color:#fff;border-radius:24px;padding:14px 38px 18px">
<div class="ur" lang="ur" style="font-size:34px;line-height:1.3;">{{^no_code}}کوڈ{{/no_code}}</div><b dir="ltr" data-fit="" style="font-size:84px;font-weight:800;line-height:1;letter-spacing:.03em"><span data-sample="SAVE5">{{code}}</span></b></div></div>
<div class="abs" style="left:64px;right:64px;top:936px">
<div class="ur" lang="ur" style="font-size:41px;line-height:1.75;">آپ کی پسندیدہ مصنوعات<br>ایسی قیمت پر جو آپ کو پسند آئے، صرف آن لائن آرڈرز کے لیے</div></div>
<div class="site" style="background:#06332a;color:#f2b632;border-radius:71px;">
<svg width="82" height="82" viewBox="0 0 24 24" fill="none" stroke="#f2b632" stroke-width="1.700"><circle cx="12" cy="12" r="10"></circle><path d="M2 12h20M12 2c3.500 3 4.500 6.500 4.500 10S15.500 19 12 22c-3.500-3-4.500-6.500-4.500-10S8.500 5 12 2z"></path></svg>
<div>
<div data-say="" class="ur" lang="ur" style="font-size:36px;line-height:1.3;">آن لائن خریداری کے لیے</div><b class="url" data-shrink="34" dir="ltr">{{site}}</b></div></div>{{#terms}}
<div class="terms" style="color:#06332a">
<div data-shrink="16" class="ur">{{terms}}</div></div>{{/terms}}
<div class="foot" style="color:#06332a">{{#store_address}}<span>
<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="#06332a" stroke-width="2"><path d="M12 22s7-7.200 7-12.500A7 7 0 0 0 5 9.500C5 14.800 12 22 12 22z"></path><circle cx="12" cy="9.500" r="2.600"></circle></svg>
<div style="font-size:31px;line-height:1.5;" data-shrink="16">{{store_address}}</div></span>{{/store_address}}{{#store_phone}}<span dir="ltr">
<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="#06332a" stroke-width="2" stroke-linejoin="round"><path d="M3 21l1.500-4.800A9 9 0 1 1 8 19.700z"></path><path d="M9 8.200c-.8 3.600 3.200 7.600 6.800 6.800l.4-1.900-2.100-1-1 .9c-1-.5-1.700-1.200-2.200-2.200l.9-1-1-2.100z" fill="#06332a" stroke="none"></path></svg>{{store_phone}}</span>{{/store_phone}}</div>
</section>`,
}

export default template
