import type { BuiltinTemplate } from "../types"

const template: BuiltinTemplate = {
  key: "promo-burgundy-ticket",
  name: "Burgundy ticket",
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
  html_en: `<section lang="en" dir="ltr" class="{{#terms}}has-terms {{/terms}}" style="background:#74202c">
<div class="abs col bx" style="left:90px;right:90px;top:52px;height:1036px;background:#fbf4e4;border-radius:36px;color:#3c1218;-webkit-mask:radial-gradient(circle 38px at 0 680px,#0000 98%,#000) left/51% 100% no-repeat,radial-gradient(circle 38px at 100% 680px,#0000 98%,#000) right/51% 100% no-repeat">
<div class="row" style="width:100%;height:190px;justify-content:space-between;align-items:center;padding:24px 54px 0">
<img src="{{image.lockup}}" style="width:330px;margin-inline-start:-14px">
<div style="font-size:30px;font-weight:600;line-height:1.25;text-align:endmax-width:400px;">{{tagline}}</div></div>
<div style="width:792px;border-top:3px solid #3c1218;margin-top:14px"></div>
<div class="row" style="align-items:center;margin-top:10px;gap:30px;height:290px">
<div class="pf" dir="ltr" data-fit="" style="font-size:320px;font-weight:800;line-height:1;letter-spacing:-.03em;color:#74202c;margin-top:-40px"><span data-sample="5%">{{offer}}</span></div>
<div class="pf" style="font-size:88px;font-weight:800;line-height:1;">Flat<br>off</div></div>
<div style="font-size:41px;font-weight:600;line-height:1.2;margin-top:16px;text-align:center">The things you like<br>at prices you’ll love</div>
<div class="abs" style="left:52px;right:52px;top:678px;border-top:5px dashed #74202c"></div>
<div class="abs col" style="top:716px;left:0;right:0">
<div style="font-size:36px;font-weight:600;">{{^no_code}}Online orders only, use code{{/no_code}}{{#no_code}}Online orders only{{/no_code}}</div>
<div class="pf" dir="ltr" data-fit="" style="font-size:138px;font-weight:800;line-height:1.1;letter-spacing:.04em;color:#74202c;line-height:1;margin-top:2px"><span data-sample="SAVE5">{{code}}</span></div>
<div data-fit="" style="font-size:46px;font-weight:700;background:#3c1218;color:#fff;padding:10px 44px 14px;border-radius:12px;margin-top:22px"><span data-sample="Valid till 31 January 2027">{{valid_line}}</span></div></div></div>
<div class="site" style="background:linear-gradient(100deg,#f8e3b0,#dcb266);color:#3c1218;border-radius:71px;">
<svg width="82" height="82" viewBox="0 0 24 24" fill="none" stroke="#3c1218" stroke-width="1.700"><circle cx="12" cy="12" r="10"></circle><path d="M2 12h20M12 2c3.500 3 4.500 6.500 4.500 10S15.500 19 12 22c-3.500-3-4.500-6.500-4.500-10S8.500 5 12 2z"></path></svg>
<div>
<div data-say="" style="font-size:30px;line-height:1;font-weight:600;">Shop online at</div><b class="url" data-shrink="34" dir="ltr">{{site}}</b></div></div>{{#terms}}
<div class="terms" style="color:#fff">
<div data-shrink="16">{{terms}}</div></div>{{/terms}}
<div class="foot" style="color:#fff">{{#store_address}}<span>
<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="#f0c98a" stroke-width="2"><path d="M12 22s7-7.200 7-12.500A7 7 0 0 0 5 9.500C5 14.800 12 22 12 22z"></path><circle cx="12" cy="9.500" r="2.600"></circle></svg>
<div style="font-size:28px;" data-shrink="16">{{store_address}}</div></span>{{/store_address}}{{#store_phone}}<span dir="ltr">
<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="#f0c98a" stroke-width="2" stroke-linejoin="round"><path d="M3 21l1.500-4.800A9 9 0 1 1 8 19.700z"></path><path d="M9 8.200c-.8 3.600 3.200 7.600 6.800 6.800l.4-1.900-2.100-1-1 .9c-1-.5-1.700-1.200-2.200-2.200l.9-1-1-2.100z" fill="#f0c98a" stroke="none"></path></svg>{{store_phone}}</span>{{/store_phone}}</div>
</section>`,
  html_ur: `<section lang="ur" dir="rtl" class="{{#terms}}has-terms {{/terms}}" style="background:#74202c">
<div class="abs col bx" style="left:90px;right:90px;top:52px;height:1036px;background:#fbf4e4;border-radius:36px;color:#3c1218;-webkit-mask:radial-gradient(circle 38px at 0 680px,#0000 98%,#000) left/51% 100% no-repeat,radial-gradient(circle 38px at 100% 680px,#0000 98%,#000) right/51% 100% no-repeat">
<div class="row" style="width:100%;height:190px;justify-content:space-between;align-items:center;padding:24px 54px 0">
<img src="{{image.lockup}}" style="width:330px;margin-inline-start:-14px">
<div class="ur" lang="ur" style="font-size:32px;line-height:1.7;text-align:endmax-width:400px;">{{tagline}}</div></div>
<div style="width:792px;border-top:3px solid #3c1218;margin-top:14px"></div>
<div class="row" style="align-items:center;margin-top:10px;gap:30px;height:290px">
<div class="pf" dir="ltr" data-fit="" style="font-size:320px;font-weight:800;line-height:1;letter-spacing:-.03em;color:#74202c;margin-top:-40px"><span data-sample="5%">{{offer}}</span></div>
<div class="ur" lang="ur" style="font-size:80px;line-height:1.5;">فلیٹ<br>رعایت</div></div>
<div class="ur" lang="ur" style="font-size:42px;line-height:1.65;margin-top:-6px;text-align:center">آپ کی پسندیدہ مصنوعات<br>ایسی قیمت پر جو آپ کو پسند آئے</div>
<div class="abs" style="left:52px;right:52px;top:678px;border-top:5px dashed #74202c"></div>
<div class="abs col" style="top:716px;left:0;right:0">
<div class="ur" lang="ur" style="font-size:40px;line-height:1.75;">{{^no_code}}صرف آن لائن آرڈرز کے لیے کوڈ{{/no_code}}{{#no_code}}صرف آن لائن آرڈرز کے لیے{{/no_code}}</div>
<div class="pf" dir="ltr" data-fit="" style="font-size:122px;font-weight:800;line-height:1.1;letter-spacing:.04em;color:#74202c;line-height:1;margin-top:2px"><span data-sample="SAVE5">{{code}}</span></div>
<div class="ur" lang="ur" data-fit="" style="font-size:46px;line-height:1.75;background:#3c1218;color:#fff;padding:0 44px 12px;border-radius:12px;margin-top:22px"><span data-sample="آفر 31 جنوری 2027 تک">{{valid_line}}</span></div></div></div>
<div class="site" style="background:linear-gradient(100deg,#f8e3b0,#dcb266);color:#3c1218;border-radius:71px;">
<svg width="82" height="82" viewBox="0 0 24 24" fill="none" stroke="#3c1218" stroke-width="1.700"><circle cx="12" cy="12" r="10"></circle><path d="M2 12h20M12 2c3.500 3 4.500 6.500 4.500 10S15.500 19 12 22c-3.500-3-4.500-6.500-4.500-10S8.500 5 12 2z"></path></svg>
<div>
<div data-say="" class="ur" lang="ur" style="font-size:36px;line-height:1.3;">آن لائن خریداری کے لیے</div><b class="url" data-shrink="34" dir="ltr">{{site}}</b></div></div>{{#terms}}
<div class="terms" style="color:#fff">
<div data-shrink="16" class="ur">{{terms}}</div></div>{{/terms}}
<div class="foot" style="color:#fff">{{#store_address}}<span>
<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="#f0c98a" stroke-width="2"><path d="M12 22s7-7.200 7-12.500A7 7 0 0 0 5 9.500C5 14.800 12 22 12 22z"></path><circle cx="12" cy="9.500" r="2.600"></circle></svg>
<div style="font-size:31px;line-height:1.5;" data-shrink="16">{{store_address}}</div></span>{{/store_address}}{{#store_phone}}<span dir="ltr">
<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="#f0c98a" stroke-width="2" stroke-linejoin="round"><path d="M3 21l1.500-4.800A9 9 0 1 1 8 19.700z"></path><path d="M9 8.200c-.8 3.600 3.200 7.600 6.800 6.800l.4-1.900-2.100-1-1 .9c-1-.5-1.700-1.200-2.200-2.200l.9-1-1-2.100z" fill="#f0c98a" stroke="none"></path></svg>{{store_phone}}</span>{{/store_phone}}</div>
</section>`,
}

export default template
