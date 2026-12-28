import type { BuiltinTemplate } from "../types"

const template: BuiltinTemplate = {
  key: "product-classic",
  name: "Classic",
  type: "product",
  css: `section{position:relative;width:1080px;height:1350px;overflow:hidden;font-family:Source Sans;font-variant-numeric:lining-nums}
.nm{font-family:Montserrat;font-weight:800;white-space:nowrap;line-height:1}.nm b,.nm i{display:block;font-style:normal}
.ur .n{font-family:Source Sans;unicode-bidi:isolate;margin:0 .12em}
.ph img{width:100%;height:100%;object-fit:contain;display:block}.ph.scene img{height:auto;max-height:100%;width:auto;max-width:100%;border-radius:20px}
.classic{color:#1a1612;background:linear-gradient(#f8fafd,#e1eaf6);display:flex;flex-direction:column;align-items:center}
.top{width:100%;height:24px;background:#6fb4e3;border-bottom:7px solid #d5282b;flex:none}
header{direction:ltr;display:flex;align-items:center;gap:26px;padding:34px 0 32px;flex:none}header img{width:226px;display:block}
.nm b{font-size:90px;letter-spacing:-.01em}.nm i{font-size:61px;font-weight:700;color:#2f86c1;margin-top:8px}
.card{width:960px;flex:1;min-height:0;background:#fff;border-radius:36px;box-shadow:0 14px 40px #2a4a7030;display:flex;overflow:hidden}
.ph{flex:none;width:410px;padding:52px 8px 52px 52px;display:flex;align-items:center;justify-content:center}.ph.wide{width:480px}
.d{flex:1;min-width:0;padding:52px 48px 52px 40px;display:flex;flex-direction:column;justify-content:center;gap:30px}
.t{font-weight:800;font-size:84px;line-height:1.04;text-wrap:balance}.m{align-self:stretch;font-size:48px;font-weight:600;color:#3b4652;line-height:1.2}
.p{align-self:flex-start;font-size:80px;font-weight:800;color:#fff;background:#d5282b;border-radius:24px;padding:10px 34px 16px;line-height:1.1;white-space:nowrap}.p small{font-size:.48em;font-weight:700}
.o{flex:none;width:960px;margin:36px 0;background:#1f6fa8;color:#fff;border-radius:36px;text-align:center;padding:30px 40px 36px}
.o b{display:block;font-size:56px;font-weight:700;line-height:1.1}.o i{display:block;direction:ltr;font:800 76px/1.15 Source Sans;white-space:nowrap}
footer{width:100%;height:100px;flex:none;background:#1a1612;border-top:7px solid #d5282b;color:#fff;display:flex;align-items:center;justify-content:center;font-size:46px;font-weight:600;gap:24px;white-space:nowrap}
.ur .t,.ur .m,.ur .p,.ur footer,.ur .o b{font-family:Mehr Large,Source Sans;font-weight:400}
.ur .ph{padding:52px 52px 52px 8px}.ur .d{padding:78px 40px 48px 48px;gap:16px}
.ur .t{font-size:74px;line-height:2.15}.ur .m{font-size:46px;line-height:1.75}
.ur .p{font-size:62px;line-height:1.55;padding:0 34px}.ur .p .n{font-size:1.29em;font-weight:800;line-height:1}
.ur .o{padding:30px 40px 32px}.ur .o b{font-size:56px;line-height:1.75}
.ur footer{font-size:35px;padding-top:24px;line-height:1.5}
/* Square */
section[data-size=square]{height:1080px}section[data-size=square] header{padding:22px 0 20px}section[data-size=square] header img{width:176px}section[data-size=square] .nm b{font-size:70px}section[data-size=square] .nm i{font-size:47px}
section[data-size=square] .ph{padding-top:34px;padding-bottom:34px}section[data-size=square] .d{padding-top:30px;padding-bottom:30px;gap:20px}section[data-size=square] .t{font-size:74px}section[data-size=square].ur .t{font-size:62px;line-height:1.95}section[data-size=square].ur .d{gap:4px;padding-top:44px}
section[data-size=square] .o{margin:24px 0;padding:16px 40px 22px}section[data-size=square] .o b{font-size:46px}section[data-size=square].ur .o b{font-size:42px;line-height:1.6}section[data-size=square] footer{height:84px}
/* Story: the top and bottom stay clear of the app's own buttons */
section[data-size=story]{height:1920px;padding-bottom:250px}section[data-size=story] .top{height:14px}section[data-size=story] header{padding:190px 0 40px}
section[data-size=story] .card{flex-direction:column}section[data-size=story] .ph,section[data-size=story] .ph.wide{width:100%;flex:1;min-height:0;padding:48px 48px 10px}section[data-size=story] .d{flex:none;height:440px;align-items:center;text-align:center;padding:20px 48px 44px;gap:22px}
section[data-size=story] .p{align-self:center}section[data-size=story].ur .d{gap:4px;padding-top:30px}section[data-size=story] footer{position:absolute;bottom:0;height:200px;align-items:flex-start;padding-top:28px}`,
  html_en: `<section class="classic en" lang="en" dir="ltr">
<div class="top"></div>
<header>
  <img src="{{image.mark}}" alt="">
  <div class="nm" data-shrink="30"><b>{{store_name}}</b></div>
</header>
<div class="card">
  <div class="ph {{photo_class}}"><img src="{{photo}}" alt=""></div>
  <div class="d">
    <div class="t" data-shrink="44">{{title}}</div>
    <div class="m" data-shrink>{{brand}}{{#pack}}<br>{{pack}}{{/pack}}</div>
    <div class="p" data-shrink>{{#price_from}}<small>From</small> {{/price_from}}{{price}}</div>
  </div>
</div>
<div class="o"><b>Order now on</b><i>{{site}}</i></div>
<footer data-shrink="24">{{footer_line}}</footer>
</section>`,
  html_ur: `<section class="classic ur" lang="ur" dir="rtl">
<div class="top"></div>
<header>
  <img src="{{image.mark}}" alt="">
  <div class="nm" data-shrink="30"><b>{{store_name}}</b></div>
</header>
<div class="card">
  <div class="ph {{photo_class}}"><img src="{{photo}}" alt=""></div>
  <div class="d">
    <div class="t" data-shrink="44">{{title}}</div>
    <div class="m" data-shrink>{{brand}}{{#pack}}<br>{{pack}}{{/pack}}</div>
    <div class="p" data-shrink><span class="n" dir="ltr">{{price}}</span>{{#price_from}} سے{{/price_from}}</div>
  </div>
</div>
<div class="o"><b>ابھی آرڈر کریں</b><i>{{site}}</i></div>
<footer data-shrink="24">{{footer_line}}</footer>
</section>`,
}

export default template
