import type { BuiltinTemplate } from "../types"

const template: BuiltinTemplate = {
  key: "promo-calendar",
  name: "Calendar (needs an end date)",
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
.cal{display:grid;grid-template-columns:repeat(7,1fr);padding:14px 34px;text-align:center;align-items:center;grid-auto-rows:77px}
.cal span{font-size:30px;font-weight:600;color:#5b5550;line-height:1.5}
.cal i{font-style:normal;font-size:44px;font-weight:600}
.cal .x{background:#d5282e;color:#fff;border-radius:50%;width:66px;height:66px;line-height:64px;justify-self:center;font-weight:800;box-shadow:0 0 0 3px #fff,0 0 0 7px #d5282e}
.has-terms .site{height:96px}.has-terms .site [data-say]{display:none}.has-terms .site svg{width:58px;height:58px}
.terms{position:absolute;left:56px;right:56px;top:1212px;height:66px;display:flex;align-items:center;justify-content:center;text-align:center;font-size:29px;line-height:1.2;font-weight:700}.terms .ur{font-size:30px;line-height:1.7}`,
  html_en: `<section lang="en" dir="ltr" class="{{#terms}}has-terms {{/terms}}br" style="background:#cfe5f5;color:#1a1613">
<img class="abs" src="{{image.lockup}}" style="width:370px;inset-inline-start:46px;top:24px;">
<div class="abs" style="inset-inline-end:64px;top:54px;text-align:end;color:inherit">
<div style="font-size:32px;line-height:1.25;font-weight:600;max-width:400px;">{{tagline}}</div></div>
<div class="abs" style="left:64px;right:64px;top:196px;height:604px;background:#fff;border-radius:20px;box-shadow:0 18px 40px #2a5b8033;overflow:hidden">
<div class="row" style="background:#d5282e;color:#fff;height:108px;align-items:center;justify-content:space-between;padding:0 44px">
<div data-fit="" style="font-size:64px;font-weight:700;"><span data-sample="January">{{end_month}}</span></div><b style="font-size:64px"><span data-sample="2027">{{end_year}}</span></b></div>
<div class="cal" style="grid-auto-rows:{{calendar_row_height}}px"><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span><span>Sun</span>{{{calendar_days}}}</div></div>
<div class="abs" style="inset-inline-start:64px;top:826px;width:590px">
<div data-fit="" style="font-size:90px;font-weight:800;line-height:.98;letter-spacing:-.03em;">Flat <span data-sample="5%">{{offer}}</span> off<br>till the <span data-sample="31st">{{end_day_ordinal}}</span></div>
<div style="font-size:33px;line-height:1.2;margin-top:14px;font-weight:500;">The things you like at prices you’ll love</div></div>
<div class="abs col" style="inset-inline-end:64px;top:832px;width:350px;height:246px;background:#1a1613;color:#fff;border-radius:20px;justify-content:center">
<div style="font-size:32px;font-weight:600;">Online orders only</div><b dir="ltr" data-fit="" style="font-size:96px;font-weight:800;line-height:1.1;color:#8cc8f0"><span data-sample="SAVE5">{{code}}</span></b>
<div data-fit="" style="font-size:30px;font-weight:700;"><span data-sample="Valid till 31 Jan 2027">{{valid_line_short}}</span></div></div>
<div class="site" style="background:#d5282e;color:#fff;border-radius:20px;">
<svg width="82" height="82" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.700"><circle cx="12" cy="12" r="10"></circle><path d="M2 12h20M12 2c3.500 3 4.500 6.500 4.500 10S15.500 19 12 22c-3.500-3-4.500-6.500-4.500-10S8.500 5 12 2z"></path></svg>
<div>
<div data-say="" style="font-size:30px;line-height:1;font-weight:600;">Shop online at</div><b class="url" data-shrink="34" dir="ltr">{{site}}</b></div></div>{{#terms}}
<div class="terms" style="color:#1a1613">
<div data-shrink="16">{{terms}}</div></div>{{/terms}}
<div class="foot" style="color:#1a1613">{{#store_address}}<span>
<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="#b81d24" stroke-width="2"><path d="M12 22s7-7.200 7-12.500A7 7 0 0 0 5 9.500C5 14.800 12 22 12 22z"></path><circle cx="12" cy="9.500" r="2.600"></circle></svg>
<div style="font-size:28px;" data-shrink="16">{{store_address}}</div></span>{{/store_address}}{{#store_phone}}<span dir="ltr">
<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="#b81d24" stroke-width="2" stroke-linejoin="round"><path d="M3 21l1.500-4.800A9 9 0 1 1 8 19.700z"></path><path d="M9 8.200c-.8 3.600 3.200 7.600 6.800 6.800l.4-1.900-2.100-1-1 .9c-1-.5-1.700-1.200-2.200-2.200l.9-1-1-2.100z" fill="#b81d24" stroke="none"></path></svg>{{store_phone}}</span>{{/store_phone}}</div>
</section>`,
  html_ur: `<section lang="ur" dir="rtl" class="{{#terms}}has-terms {{/terms}}br" style="background:#cfe5f5;color:#1a1613">
<img class="abs" src="{{image.lockup}}" style="width:370px;inset-inline-start:46px;top:24px;">
<div class="abs" style="inset-inline-end:64px;top:54px;text-align:end;color:inherit">
<div class="ur" lang="ur" style="font-size:34px;line-height:1.65;margin-top:-14px;max-width:400px;">{{tagline}}</div></div>
<div class="abs" style="left:64px;right:64px;top:196px;height:604px;background:#fff;border-radius:20px;box-shadow:0 18px 40px #2a5b8033;overflow:hidden">
<div class="row" style="background:#d5282e;color:#fff;height:108px;align-items:center;justify-content:space-between;padding:0 44px">
<div class="ur" lang="ur" data-fit="" style="font-size:64px;line-height:1.5;"><span data-sample="جنوری">{{end_month}}</span></div><b style="font-size:64px"><span data-sample="2027">{{end_year}}</span></b></div>
<div class="cal" style="grid-auto-rows:{{calendar_row_height}}px"><span class="ur">پیر</span><span class="ur">منگل</span><span class="ur">بدھ</span><span class="ur">جمعرات</span><span class="ur">جمعہ</span><span class="ur">ہفتہ</span><span class="ur">اتوار</span>{{{calendar_days}}}</div></div>
<div class="abs" style="inset-inline-start:64px;top:818px;width:590px">
<div class="ur" lang="ur" data-fit="" style="font-size:72px;line-height:1.5;"><span data-sample="31">{{end_day}}</span> تاریخ تک<br><span class="n" dir="ltr"><span data-sample="5%">{{offer}}</span></span> فلیٹ رعایت</div>
<div class="ur" lang="ur" style="font-size:38px;line-height:1.6;">آپ کی پسندیدہ مصنوعات</div></div>
<div class="abs col" style="inset-inline-end:64px;top:832px;width:350px;height:246px;background:#1a1613;color:#fff;border-radius:20px;justify-content:center">
<div class="ur" lang="ur" style="font-size:34px;line-height:1.75;">صرف آن لائن آرڈرز کے لیے</div><b dir="ltr" data-fit="" style="font-size:96px;font-weight:800;line-height:1.1;color:#8cc8f0"><span data-sample="SAVE5">{{code}}</span></b>
<div class="ur" lang="ur" data-fit="" style="font-size:34px;line-height:1.75;"><span data-sample="آفر 31 جنوری 2027 تک">{{valid_line}}</span></div></div>
<div class="site" style="background:#d5282e;color:#fff;border-radius:20px;">
<svg width="82" height="82" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.700"><circle cx="12" cy="12" r="10"></circle><path d="M2 12h20M12 2c3.500 3 4.500 6.500 4.500 10S15.500 19 12 22c-3.500-3-4.500-6.500-4.500-10S8.500 5 12 2z"></path></svg>
<div>
<div data-say="" class="ur" lang="ur" style="font-size:36px;line-height:1.3;">آن لائن خریداری کے لیے</div><b class="url" data-shrink="34" dir="ltr">{{site}}</b></div></div>{{#terms}}
<div class="terms" style="color:#1a1613">
<div data-shrink="16" class="ur">{{terms}}</div></div>{{/terms}}
<div class="foot" style="color:#1a1613">{{#store_address}}<span>
<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="#b81d24" stroke-width="2"><path d="M12 22s7-7.200 7-12.500A7 7 0 0 0 5 9.500C5 14.800 12 22 12 22z"></path><circle cx="12" cy="9.500" r="2.600"></circle></svg>
<div style="font-size:31px;line-height:1.5;" data-shrink="16">{{store_address}}</div></span>{{/store_address}}{{#store_phone}}<span dir="ltr">
<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="#b81d24" stroke-width="2" stroke-linejoin="round"><path d="M3 21l1.500-4.800A9 9 0 1 1 8 19.700z"></path><path d="M9 8.200c-.8 3.600 3.200 7.600 6.800 6.800l.4-1.900-2.100-1-1 .9c-1-.5-1.700-1.200-2.200-2.200l.9-1-1-2.100z" fill="#b81d24" stroke="none"></path></svg>{{store_phone}}</span>{{/store_phone}}</div>
</section>`,
}

export default template
