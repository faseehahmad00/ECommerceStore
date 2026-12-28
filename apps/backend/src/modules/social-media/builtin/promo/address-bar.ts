import type { BuiltinTemplate } from "../types"

const template: BuiltinTemplate = {
  key: "promo-address-bar",
  name: "Address bar",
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
.dot{width:20px;height:20px;border-radius:50%;background:#ef6546}
.has-terms .site{height:96px}.has-terms .site [data-say]{display:none}.has-terms .site svg{width:58px;height:58px}
.terms{position:absolute;left:56px;right:56px;top:1212px;height:66px;display:flex;align-items:center;justify-content:center;text-align:center;font-size:29px;line-height:1.2;font-weight:700}.terms .ur{font-size:30px;line-height:1.7}`,
  html_en: `<section lang="en" dir="ltr" class="{{#terms}}has-terms {{/terms}}" style="background:#ef6546;color:#2a0f0a">
<div class="abs" style="top:32px;background:#fff;border-radius:18px;padding:6px 26px 6px 6px;inset-inline-start:52px;">
<img src="{{image.lockup}}" style="width:330px;display:block"></div>
<div class="abs" style="inset-inline-end:64px;top:60px;text-align:end;color:#2a0f0a">
<div style="font-size:32px;line-height:1.25;font-weight:600;max-width:400px;">{{tagline}}</div></div>
<div class="abs bx" style="left:52px;right:52px;top:214px;height:872px;background:#fff;border-radius:30px;box-shadow:0 24px 50px #6b1c0c66;overflow:hidden">
<div class="row" dir="ltr" style="height:64px;background:#f3dcd4;align-items:center;gap:14px;padding:0 30px"><i class="dot"></i><i class="dot"></i><i class="dot"></i></div>
<div dir="ltr" class="row" style="margin:0 24px;height:120px;border:6px solid #ef6546;border-radius:60px;margin-top:24px;align-items:center;gap:20px;padding:0 34px">
<svg width="46" height="46" viewBox="0 0 24 24" fill="none" stroke="#2a0f0a" stroke-width="2.600"><circle cx="10" cy="10" r="7"></circle><path d="M15.500 15.500L22 22"></path></svg><b data-shrink="30" style="font-size:70px;letter-spacing:-.01em">{{site}}</b><i style="width:5px;height:70px;background:#ef6546;margin-left:-10px"></i></div>
<div class="col" style="padding:34px 40px 0">
<div class="pf" style="font-size:68px;line-height:1.08;">Your favourites are<br>one click away</div>
<div style="font-size:38px;margin-top:14px;">The things you like at prices you’ll love</div>
<div class="row" style="width:100%;height:330px;margin-top:34px;background:#2a0f0a;color:#fff;border-radius:22px;align-items:center;justify-content:space-around;padding:0 24px">
<div class="col">
<div class="pf" dir="ltr" data-fit="" style="font-size:170px;font-weight:800;line-height:1;color:#ffb49f;margin-top:-14px"><span data-sample="5%">{{offer}}</span></div>
<div style="font-size:42px;font-weight:700;margin-top:4px;">Flat off</div></div>
<div class="col">
<div style="font-size:33px;font-weight:600;">{{^no_code}}Online orders only, use code{{/no_code}}{{#no_code}}Online orders only{{/no_code}}</div>
<div class="pf" dir="ltr" data-fit="" style="font-size:100px;font-weight:800;line-height:1.1;letter-spacing:.04em;"><span data-sample="SAVE5">{{code}}</span></div>
<div data-fit="" style="font-size:36px;font-weight:700;color:#ffb49f"><span data-sample="Valid till 31 January 2027">{{valid_line}}</span></div></div></div></div></div>
<div class="site" style="background:#2a0f0a;color:#fff;border-radius:71px;">
<svg width="82" height="82" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.700"><circle cx="12" cy="12" r="10"></circle><path d="M2 12h20M12 2c3.500 3 4.500 6.500 4.500 10S15.500 19 12 22c-3.500-3-4.500-6.500-4.500-10S8.500 5 12 2z"></path></svg>
<div>
<div data-say="" style="font-size:30px;line-height:1;font-weight:600;">Shop online at</div><b class="url" data-shrink="34" dir="ltr">{{site}}</b></div></div>{{#terms}}
<div class="terms" style="color:#2a0f0a">
<div data-shrink="16">{{terms}}</div></div>{{/terms}}
<div class="foot" style="color:#2a0f0a">{{#store_address}}<span>
<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="#2a0f0a" stroke-width="2"><path d="M12 22s7-7.200 7-12.500A7 7 0 0 0 5 9.500C5 14.800 12 22 12 22z"></path><circle cx="12" cy="9.500" r="2.600"></circle></svg>
<div style="font-size:28px;" data-shrink="16">{{store_address}}</div></span>{{/store_address}}{{#store_phone}}<span dir="ltr">
<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="#2a0f0a" stroke-width="2" stroke-linejoin="round"><path d="M3 21l1.500-4.800A9 9 0 1 1 8 19.700z"></path><path d="M9 8.200c-.8 3.600 3.200 7.600 6.800 6.800l.4-1.900-2.100-1-1 .9c-1-.5-1.700-1.200-2.200-2.200l.9-1-1-2.100z" fill="#2a0f0a" stroke="none"></path></svg>{{store_phone}}</span>{{/store_phone}}</div>
</section>`,
  html_ur: `<section lang="ur" dir="rtl" class="{{#terms}}has-terms {{/terms}}" style="background:#ef6546;color:#2a0f0a">
<div class="abs" style="top:32px;background:#fff;border-radius:18px;padding:6px 26px 6px 6px;inset-inline-start:52px;">
<img src="{{image.lockup}}" style="width:330px;display:block"></div>
<div class="abs" style="inset-inline-end:64px;top:60px;text-align:end;color:#2a0f0a">
<div class="ur" lang="ur" style="font-size:34px;line-height:1.65;margin-top:-14px;max-width:400px;">{{tagline}}</div></div>
<div class="abs bx" style="left:52px;right:52px;top:214px;height:872px;background:#fff;border-radius:30px;box-shadow:0 24px 50px #6b1c0c66;overflow:hidden">
<div class="row" dir="ltr" style="height:64px;background:#f3dcd4;align-items:center;gap:14px;padding:0 30px"><i class="dot"></i><i class="dot"></i><i class="dot"></i></div>
<div dir="ltr" class="row" style="margin:0 24px;height:120px;border:6px solid #ef6546;border-radius:60px;margin-top:24px;align-items:center;gap:20px;padding:0 34px">
<svg width="46" height="46" viewBox="0 0 24 24" fill="none" stroke="#2a0f0a" stroke-width="2.600"><circle cx="10" cy="10" r="7"></circle><path d="M15.500 15.500L22 22"></path></svg><b data-shrink="30" style="font-size:70px;letter-spacing:-.01em">{{site}}</b><i style="width:5px;height:70px;background:#ef6546;margin-left:-10px"></i></div>
<div class="col" style="padding:14px 40px 0">
<div class="ur" lang="ur" style="font-size:72px;line-height:1.5;">آپ کی پسند<br>بس ایک کلک پر</div>
<div class="ur" lang="ur" style="font-size:42px;line-height:1.6;">ایسی قیمت پر جو آپ کو پسند آئے</div>
<div class="row" style="width:100%;height:300px;margin-top:14px;background:#2a0f0a;color:#fff;border-radius:22px;align-items:center;justify-content:space-around;padding:0 24px">
<div class="col">
<div class="pf" dir="ltr" data-fit="" style="font-size:170px;font-weight:800;line-height:1;color:#ffb49f;margin-top:-14px"><span data-sample="5%">{{offer}}</span></div>
<div class="ur" lang="ur" style="font-size:46px;line-height:1.5;">فلیٹ رعایت</div></div>
<div class="col">
<div class="ur" lang="ur" style="font-size:38px;line-height:1.75;">{{^no_code}}صرف آن لائن آرڈرز کے لیے کوڈ{{/no_code}}{{#no_code}}صرف آن لائن آرڈرز کے لیے{{/no_code}}</div>
<div class="pf" dir="ltr" data-fit="" style="font-size:100px;font-weight:800;line-height:1.1;letter-spacing:.04em;"><span data-sample="SAVE5">{{code}}</span></div>
<div class="ur" lang="ur" data-fit="" style="font-size:40px;line-height:1.75;color:#ffb49f"><span data-sample="آفر 31 جنوری 2027 تک">{{valid_line}}</span></div></div></div></div></div>
<div class="site" style="background:#2a0f0a;color:#fff;border-radius:71px;">
<svg width="82" height="82" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.700"><circle cx="12" cy="12" r="10"></circle><path d="M2 12h20M12 2c3.500 3 4.500 6.500 4.500 10S15.500 19 12 22c-3.500-3-4.500-6.500-4.500-10S8.500 5 12 2z"></path></svg>
<div>
<div data-say="" class="ur" lang="ur" style="font-size:36px;line-height:1.3;">آن لائن خریداری کے لیے</div><b class="url" data-shrink="34" dir="ltr">{{site}}</b></div></div>{{#terms}}
<div class="terms" style="color:#2a0f0a">
<div data-shrink="16" class="ur">{{terms}}</div></div>{{/terms}}
<div class="foot" style="color:#2a0f0a">{{#store_address}}<span>
<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="#2a0f0a" stroke-width="2"><path d="M12 22s7-7.200 7-12.500A7 7 0 0 0 5 9.500C5 14.800 12 22 12 22z"></path><circle cx="12" cy="9.500" r="2.600"></circle></svg>
<div style="font-size:31px;line-height:1.5;" data-shrink="16">{{store_address}}</div></span>{{/store_address}}{{#store_phone}}<span dir="ltr">
<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="#2a0f0a" stroke-width="2" stroke-linejoin="round"><path d="M3 21l1.500-4.800A9 9 0 1 1 8 19.700z"></path><path d="M9 8.200c-.8 3.600 3.200 7.600 6.800 6.800l.4-1.900-2.100-1-1 .9c-1-.5-1.700-1.200-2.200-2.200l.9-1-1-2.100z" fill="#2a0f0a" stroke="none"></path></svg>{{store_phone}}</span>{{/store_phone}}</div>
</section>`,
}

export default template
