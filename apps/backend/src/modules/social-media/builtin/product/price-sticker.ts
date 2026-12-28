import type { BuiltinTemplate } from "../types"

const template: BuiltinTemplate = {
  key: "product-price-sticker",
  name: "Price sticker",
  type: "product",
  css: `section{position:relative;width:1080px;height:1350px;overflow:hidden;font-family:Source Sans;font-variant-numeric:lining-nums}
.nm{font-family:Montserrat;font-weight:800;white-space:nowrap;line-height:1}.nm b,.nm i{display:block;font-style:normal}
.ur .n{font-family:Source Sans;unicode-bidi:isolate;margin:0 .12em}
.ph img{width:100%;height:100%;object-fit:contain;display:block}.ph.scene img{height:auto;max-height:100%;width:auto;max-width:100%;border-radius:20px}
.sticker{background:#fff;color:#fff}
header{position:absolute;inset-inline-start:56px;top:44px;direction:ltr;display:flex;align-items:center;gap:22px;color:#1a1612}header img{width:182px;display:block}
.nm b{font-size:74px;letter-spacing:-.01em}.nm i{font-size:50px;font-weight:700;color:#2f86c1;margin-top:7px}
.ph{position:absolute;inset-inline-start:70px;width:610px;top:212px;height:500px;display:flex;align-items:center;justify-content:center}
.stripe,.slab{position:absolute;inset:0}.stripe{background:#6fb4e3;clip-path:polygon(0 790px,100% 700px,100% 100%,0 100%)}.slab{background:#0f2740;clip-path:polygon(0 812px,100% 722px,100% 100%,0 100%)}
.p{padding:0 26px;position:absolute;inset-inline-end:50px;top:396px;width:330px;height:330px;border-radius:50%;background:#d5282b;box-shadow:0 0 0 10px #fff,0 16px 34px 8px #0f274055;transform:rotate(-7deg);display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1}
.p em{font-style:normal;font-size:44px;font-weight:700}.p b{font-family:Bricolage;font-weight:800;font-size:122px;letter-spacing:-.04em;line-height:.95}
.d{position:absolute;left:0;right:0;top:812px;height:266px;padding:8px 60px;display:flex;flex-direction:column;justify-content:center;gap:16px}
.t{font-family:Bricolage;font-weight:800;font-size:92px;line-height:1;letter-spacing:-.025em;text-wrap:balance}
.m{font-size:44px;font-weight:600;color:#9fd0f1;line-height:1.2;white-space:nowrap}.m s{text-decoration:none;opacity:.6;margin:0 .35em}
.o{position:absolute;left:0;right:0;top:1094px;height:158px;background:#d5282b;display:flex;flex-direction:column;align-items:center;justify-content:center}
.o b{font-size:40px;font-weight:700;line-height:1}.o i{direction:ltr;font:800 86px/1.05 Source Sans;white-space:nowrap}
footer{position:absolute;left:0;right:0;bottom:20px;height:58px;display:flex;align-items:center;justify-content:center;font-size:40px;font-weight:600;gap:22px;white-space:nowrap}footer s{text-decoration:none;color:#6fb4e3}
.ur .t,.ur .m,.ur .p em,.ur footer,.ur .o b{font-family:Mehr Large,Source Sans;font-weight:400}
.ur .d{gap:0;top:806px;height:282px}.ur .t{font-size:74px;line-height:1.95;letter-spacing:0}.ur .m{font-size:40px;line-height:1.9}
.ur .p em{font-size:38px;line-height:1.6}.ur .p b{margin:0;font-family:Bricolage;font-size:112px;line-height:.9}
.ur .o b{font-size:35px;line-height:1.7;margin-top:-6px}.ur .o i{font-size:78px;line-height:.95}
.ur footer{font-size:31px;line-height:1.7}
/* Square */
section[data-size=square]{height:1080px}section[data-size=square] header{top:26px}section[data-size=square] header img{width:140px}section[data-size=square] .nm b{font-size:58px}section[data-size=square] .nm i{font-size:39px}
section[data-size=square] .ph{top:152px;height:400px}section[data-size=square] .stripe{clip-path:polygon(0 616px,100% 536px,100% 100%,0 100%)}section[data-size=square] .slab{clip-path:polygon(0 636px,100% 556px,100% 100%,0 100%)}
section[data-size=square] .p{top:236px;width:300px;height:300px}section[data-size=square] .p b{font-size:108px}section[data-size=square] .d{top:632px;height:220px}section[data-size=square] .t{font-size:76px}section[data-size=square].ur .t{font-size:60px}section[data-size=square] .o{top:862px;height:140px}section[data-size=square] footer{bottom:10px}
/* Story: the top and bottom stay clear of the app's own buttons */
section[data-size=story]{height:1920px}section[data-size=story] header{top:230px;inset-inline-start:0;width:100%;justify-content:center}section[data-size=story] .ph{top:430px;width:700px;height:640px}
section[data-size=story] .stripe{clip-path:polygon(0 1150px,100% 1060px,100% 100%,0 100%)}section[data-size=story] .slab{clip-path:polygon(0 1172px,100% 1082px,100% 100%,0 100%)}section[data-size=story] .p{top:760px}
section[data-size=story] .d{top:1180px;height:270px}section[data-size=story] .o{top:1462px}section[data-size=story] footer{bottom:auto;top:1636px}`,
  html_en: `<section class="sticker en" lang="en" dir="ltr">
<header>
  <img src="{{image.mark}}" alt="">
  <div class="nm" data-shrink="30"><b>{{store_name}}</b></div>
</header>
<div class="ph {{photo_class}}"><img src="{{photo}}" alt=""></div>
<div class="stripe"></div>
<div class="slab"></div>
<div class="p">
  <em data-shrink>{{#price_from}}From {{/price_from}}{{currency}}</em>
  <b data-shrink>{{amount}}</b>
</div>
<div class="d">
  <div class="t" data-shrink="44">{{title}}</div>
  <div class="m" data-shrink>{{brand}}{{#pack}}<s>•</s>{{pack}}{{/pack}}</div>
</div>
<div class="o"><b>Order now on</b><i>{{site}}</i></div>
<footer data-shrink="24">{{footer_line}}</footer>
</section>`,
  html_ur: `<section class="sticker ur" lang="ur" dir="rtl">
<header>
  <img src="{{image.mark}}" alt="">
  <div class="nm" data-shrink="30"><b>{{store_name}}</b></div>
</header>
<div class="ph {{photo_class}}"><img src="{{photo}}" alt=""></div>
<div class="stripe"></div>
<div class="slab"></div>
<div class="p">
  <em>{{#price_from}}قیمت شروع{{/price_from}}{{^price_from}}قیمت{{/price_from}}</em>
  <b class="n" data-shrink>{{amount}}</b>
  <em class="n">{{currency}}</em>
</div>
<div class="d">
  <div class="t" data-shrink="44">{{title}}</div>
  <div class="m" data-shrink>{{brand}}{{#pack}}<s>•</s>{{pack}}{{/pack}}</div>
</div>
<div class="o"><b>ابھی آرڈر کریں</b><i>{{site}}</i></div>
<footer data-shrink="24">{{footer_line}}</footer>
</section>`,
}

export default template
