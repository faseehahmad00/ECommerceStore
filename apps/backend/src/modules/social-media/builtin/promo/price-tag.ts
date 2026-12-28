import type { BuiltinTemplate } from "../types"

const template: BuiltinTemplate = {
  key: "promo-price-tag",
  name: "Price tag",
  type: "promo",
  css: `section{position:relative;width:1080px;height:1350px;overflow:hidden;font-family:Source Sans;font-variant-numeric:lining-nums}
.abs{position:absolute}
.row{display:flex}
.col{display:flex;flex-direction:column;align-items:center;text-align:center}
.pf{font-family:Playfair;font-weight:700}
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
  html_en: `<section lang="en" dir="ltr" class="{{#terms}}has-terms {{/terms}}" style="background:#d8e36b;color:#22301a">
<img class="abs" src="{{image.lockup}}" style="width:370px;inset-inline-start:46px;top:36px;">
<div class="abs" style="inset-inline-end:64px;top:66px;text-align:end">
<div style="font-size:32px;line-height:1.25;font-weight:600;">{{^bank_transfer}}{{#cod}}Cash on delivery{{/cod}}{{/bank_transfer}}</div></div>
<div class="abs" style="left:64px;right:64px;top:190px;text-align:center">
<div class="pf" style="font-size:100px;line-height:1.05;white-space:nowrap">A little less to pay</div></div>
<svg class="abs" style="inset:0;filter:drop-shadow(0 16px 20px #22301a44)" width="1080" height="1350"><path fill-rule="evenodd" d="M360 366H720Q742 366 758 382L904 520Q920 536 920 558V1046Q920 1082 884 1082H196Q160 1082 160 1046V558Q160 536 176 520L322 382Q338 366 360 366zM540 384a24 24 0 1 0 .1 0z" fill="#fff"></path><circle cx="540" cy="408" r="30" fill="none" stroke="#c8322b" stroke-width="10"></circle><path d="M540 408C560 372 600 344 660 338S760 348 800 326" fill="none" stroke="#22301a" stroke-width="7" stroke-linecap="round"></path></svg>
<div class="abs col" style="left:180px;right:180px;top:466px;height:612px;justify-content:center">
<div class="row" style="align-items:center;gap:30px">
<div class="pf" dir="ltr" data-fit="" style="font-size:240px;font-weight:800;line-height:1;color:#c8322b;margin-top:-20px"><span data-sample="5%">{{offer}}</span></div>
<div class="pf" style="font-size:88px;font-weight:800;line-height:1;">Flat<br>off</div></div>
<div style="font-size:38px;font-weight:600;line-height:1.2;margin-top:8px;">The things you like<br>at prices you’ll love</div>
<div style="width:620px;border-top:4px dashed #22301a66;margin:16px 0 10px"></div>
<div style="font-size:34px;font-weight:600;">{{^no_code}}Online orders only, use code{{/no_code}}{{#no_code}}Online orders only{{/no_code}}</div>
<div class="pf" dir="ltr" data-fit="" style="font-size:110px;font-weight:800;line-height:1.1;letter-spacing:.04em;line-height:1.02"><span data-sample="SAVE5">{{code}}</span></div>
<div data-fit="" style="font-size:40px;font-weight:700;color:#c8322b;margin-top:4px"><span data-sample="Valid till 31 January 2027">{{valid_line}}</span></div></div>
<div class="site" style="background:#22301a;color:#fff;border-radius:20px;">
<svg width="82" height="82" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.700"><circle cx="12" cy="12" r="10"></circle><path d="M2 12h20M12 2c3.500 3 4.500 6.500 4.500 10S15.500 19 12 22c-3.500-3-4.500-6.500-4.500-10S8.500 5 12 2z"></path></svg>
<div>
<div data-say="" style="font-size:30px;line-height:1;font-weight:600;">Shop online at</div><b class="url" data-shrink="34" dir="ltr">{{site}}</b></div></div>{{#terms}}
<div class="terms" style="color:#22301a">
<div data-shrink="16">{{terms}}</div></div>{{/terms}}
<div class="foot" style="color:#22301a">{{#store_address}}<span>
<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="#c8322b" stroke-width="2"><path d="M12 22s7-7.200 7-12.500A7 7 0 0 0 5 9.500C5 14.800 12 22 12 22z"></path><circle cx="12" cy="9.500" r="2.600"></circle></svg>
<div style="font-size:28px;" data-shrink="16">{{store_address}}</div></span>{{/store_address}}{{#store_phone}}<span dir="ltr">
<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="#c8322b" stroke-width="2" stroke-linejoin="round"><path d="M3 21l1.500-4.800A9 9 0 1 1 8 19.700z"></path><path d="M9 8.200c-.8 3.600 3.200 7.600 6.800 6.800l.4-1.900-2.100-1-1 .9c-1-.5-1.700-1.200-2.200-2.200l.9-1-1-2.100z" fill="#c8322b" stroke="none"></path></svg>{{store_phone}}</span>{{/store_phone}}</div>
</section>`,
  html_ur: `<section lang="ur" dir="rtl" class="{{#terms}}has-terms {{/terms}}" style="background:#d8e36b;color:#22301a">
<img class="abs" src="{{image.lockup}}" style="width:370px;inset-inline-start:46px;top:36px;">
<div class="abs" style="inset-inline-end:64px;top:66px;text-align:end">
<div class="ur" lang="ur" style="font-size:34px;line-height:1.65;margin-top:-14px;">{{^bank_transfer}}{{#cod}}کیش آن ڈیلیوری{{/cod}}{{/bank_transfer}}</div></div>
<div class="abs" style="left:64px;right:64px;top:176px;text-align:center">
<div class="ur" lang="ur" style="font-size:84px;line-height:1.5;white-space:nowrap">خریداری کریں، بچت پائیں</div></div>
<svg class="abs" style="inset:0;filter:drop-shadow(0 16px 20px #22301a44)" width="1080" height="1350"><path fill-rule="evenodd" d="M360 366H720Q742 366 758 382L904 520Q920 536 920 558V1046Q920 1082 884 1082H196Q160 1082 160 1046V558Q160 536 176 520L322 382Q338 366 360 366zM540 384a24 24 0 1 0 .1 0z" fill="#fff"></path><circle cx="540" cy="408" r="30" fill="none" stroke="#c8322b" stroke-width="10"></circle><path d="M540 408C560 372 600 344 660 338S760 348 800 326" fill="none" stroke="#22301a" stroke-width="7" stroke-linecap="round"></path></svg>
<div class="abs col" style="left:180px;right:180px;top:466px;height:612px;justify-content:center">
<div class="row" style="align-items:center;gap:30px">
<div class="pf" dir="ltr" data-fit="" style="font-size:240px;font-weight:800;line-height:1;color:#c8322b;margin-top:-20px"><span data-sample="5%">{{offer}}</span></div>
<div class="ur" lang="ur" style="font-size:78px;line-height:1.4;">فلیٹ<br>رعایت</div></div>
<div class="ur" lang="ur" style="font-size:42px;line-height:1.6;">آپ کی پسندیدہ مصنوعات</div>
<div style="width:620px;border-top:4px dashed #22301a66;margin:16px 0 10px"></div>
<div class="ur" lang="ur" style="font-size:38px;line-height:1.75;">{{^no_code}}صرف آن لائن آرڈرز کے لیے کوڈ{{/no_code}}{{#no_code}}صرف آن لائن آرڈرز کے لیے{{/no_code}}</div>
<div class="pf" dir="ltr" data-fit="" style="font-size:110px;font-weight:800;line-height:1.1;letter-spacing:.04em;line-height:1.02"><span data-sample="SAVE5">{{code}}</span></div>
<div class="ur" lang="ur" data-fit="" style="font-size:42px;line-height:1.75;color:#c8322b;margin-top:4px"><span data-sample="آفر 31 جنوری 2027 تک">{{valid_line}}</span></div></div>
<div class="site" style="background:#22301a;color:#fff;border-radius:20px;">
<svg width="82" height="82" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.700"><circle cx="12" cy="12" r="10"></circle><path d="M2 12h20M12 2c3.500 3 4.500 6.500 4.500 10S15.500 19 12 22c-3.500-3-4.500-6.500-4.500-10S8.500 5 12 2z"></path></svg>
<div>
<div data-say="" class="ur" lang="ur" style="font-size:36px;line-height:1.3;">آن لائن خریداری کے لیے</div><b class="url" data-shrink="34" dir="ltr">{{site}}</b></div></div>{{#terms}}
<div class="terms" style="color:#22301a">
<div data-shrink="16" class="ur">{{terms}}</div></div>{{/terms}}
<div class="foot" style="color:#22301a">{{#store_address}}<span>
<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="#c8322b" stroke-width="2"><path d="M12 22s7-7.200 7-12.500A7 7 0 0 0 5 9.500C5 14.800 12 22 12 22z"></path><circle cx="12" cy="9.500" r="2.600"></circle></svg>
<div style="font-size:31px;line-height:1.5;" data-shrink="16">{{store_address}}</div></span>{{/store_address}}{{#store_phone}}<span dir="ltr">
<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="#c8322b" stroke-width="2" stroke-linejoin="round"><path d="M3 21l1.500-4.800A9 9 0 1 1 8 19.700z"></path><path d="M9 8.200c-.8 3.600 3.200 7.600 6.800 6.800l.4-1.900-2.100-1-1 .9c-1-.5-1.700-1.200-2.200-2.200l.9-1-1-2.100z" fill="#c8322b" stroke="none"></path></svg>{{store_phone}}</span>{{/store_phone}}</div>
</section>`,
}

export default template
