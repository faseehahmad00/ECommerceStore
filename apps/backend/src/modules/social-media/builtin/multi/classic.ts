import type { BuiltinTemplate } from "../types"

const template: BuiltinTemplate = {
  key: "multi-classic",
  name: "Classic range",
  type: "multi",
  css: `section{position:relative;width:1080px;height:1350px;overflow:hidden;font-family:Source Sans;font-variant-numeric:lining-nums;display:flex;flex-direction:column;align-items:center}
.nm{font-family:Montserrat;font-weight:800;white-space:nowrap;line-height:1}.nm b,.nm i{display:block;font-style:normal}
.ur .n{font-family:Source Sans;unicode-bidi:isolate;margin:0 .12em}
.ph img{width:100%;height:100%;object-fit:contain;display:block}.ph.scene img{border-radius:14px}
header{direction:ltr;display:flex;align-items:center;justify-content:center;gap:22px;flex:none}header img{display:block}
.h{flex:none;width:960px;height:104px;display:flex;align-items:center;justify-content:center;text-align:center}
.g{flex:1;min-height:0;width:976px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-rows:minmax(0,1fr);gap:20px}
.c{background:#fff;color:#1a1612;border-radius:28px;padding:22px 24px;display:flex;flex-direction:column;gap:10px;min-width:0;min-height:0;overflow:hidden}
.ph{flex:1;min-height:0;min-width:0}
.d{flex:none;height:188px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;text-align:center;min-width:0}
/* An odd last product takes the whole row; five or six get flat cards. */
.c:last-child:nth-child(odd){grid-column:span 2}.c:last-child:nth-child(odd),.many .c{flex-direction:row;align-items:center;gap:22px}
.c:last-child:nth-child(odd) .ph,.many .c .ph{flex:none;width:40%;height:100%}section .c:last-child:nth-child(odd) .d,section .many .c .d{flex:1;height:100%;align-items:flex-start;text-align:start}
.t{font-weight:800;font-size:44px;line-height:1.08;text-wrap:balance}.m{font-size:27px;font-weight:600;line-height:1.2}
.p{font-size:40px;font-weight:800;border-radius:14px;padding:2px 18px 7px;line-height:1.15;white-space:nowrap}.p small{font-size:.6em}
.many .t{font-size:36px}.many .m{font-size:24px}.many .p{font-size:34px}
.o{flex:none;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}.o b{line-height:1.1}.o i{direction:ltr;font:800 70px/1.1 Source Sans;white-space:nowrap}
footer{flex:none;width:100%;display:flex;align-items:center;justify-content:center;gap:22px;font-size:38px;font-weight:600;white-space:nowrap}
.ur .h,.ur .t,.ur .m,.ur .p,.ur footer,.ur .o b{font-family:Mehr Large,Source Sans;font-weight:400}
.ur .d{gap:0}.ur .d{height:206px}.ur .t{font-size:42px;line-height:1.75}.ur .m{font-size:27px;line-height:1.6}.ur .p{font-size:33px;line-height:1.55;padding:0 18px}.ur .p .n{font-size:1.3em;font-weight:800;line-height:1}
.ur .many .t{font-size:34px;line-height:1.7}.ur .many .m{font-size:24px}.ur .many .p{font-size:29px}
.classic{color:#1a1612;background:linear-gradient(#f8fafd,#e1eaf6);border-top:24px solid #6fb4e3}
header{padding:24px 0 0}header img{width:170px}.nm b{font-size:68px;letter-spacing:-.01em}.nm i{font-size:46px;font-weight:700;color:#2f86c1;margin-top:6px}
.h{font-size:64px;font-weight:800;color:#1f6fa8}.ur .h{font-size:48px}
.c{box-shadow:0 8px 24px #2a4a7026}.m{color:#3b4652}.p{color:#fff;background:#d5282b}
.o{width:976px;height:138px;margin:22px 0;background:#1f6fa8;color:#fff;border-radius:30px}.o b{font-size:40px;font-weight:700}.ur .o b{font-size:34px;line-height:1.6}
footer{height:84px;background:#1a1612;border-top:6px solid #d5282b;color:#fff}.ur footer{font-size:31px;padding-top:12px}
section[data-size=story].classic{padding-bottom:230px}section[data-size=story] footer{position:absolute;bottom:0;height:200px;align-items:flex-start;padding-top:26px}
/* Square */
section[data-size=square]{height:1080px}section[data-size=square] header img{width:120px}section[data-size=square] .nm b{font-size:48px}section[data-size=square] .nm i{font-size:32px}section[data-size=square] header{padding:14px 0 0}section[data-size=square] .h{height:78px;font-size:50px}section[data-size=square].ur .h{font-size:38px}
section[data-size=square] .g{gap:14px}section[data-size=square] .c{padding:14px 20px}section[data-size=square] .d{height:170px}section[data-size=square] .many .d{height:100%}section[data-size=square] .t{font-size:36px}section[data-size=square] .many .t{font-size:31px}section[data-size=square].ur .t{font-size:33px}section[data-size=square].ur .many .t{font-size:29px}section[data-size=square] .many .p{font-size:29px}section[data-size=square].ur .p,section[data-size=square].ur .many .p{font-size:25px}
section[data-size=square] .o{height:112px;margin:14px 0}section[data-size=square] .o b{font-size:32px}section[data-size=square].ur .o b{font-size:26px;line-height:1.5}section[data-size=square] .o i{font-size:60px}section[data-size=square] footer{height:58px;font-size:32px}section[data-size=square].ur footer{font-size:26px}
/* Story: the top and bottom stay clear of the app's own buttons */
section[data-size=story]{height:1920px}section[data-size=story] header{padding-top:210px}section[data-size=story] .t{font-size:52px}section[data-size=story] .many .t{font-size:42px}section[data-size=story].ur .t{font-size:50px}section[data-size=story].ur .many .t{font-size:40px}section[data-size=story] .many .p{font-size:40px}section[data-size=story].ur .many .p{font-size:33px}section[data-size=story] .many .m{font-size:28px}section[data-size=story] .d{height:230px}section[data-size=story] .many .d{height:100%}`,
  html_en: `<section class="classic en" lang="en" dir="ltr">
<header>
  <img src="{{image.mark}}" alt="">
  <div class="nm" data-shrink="30"><b>{{store_name}}</b></div>
</header>
<div class="h"><span data-shrink="30">{{heading}}</span></div>
<div class="g {{#many}}many{{/many}}">
{{#products}}<div class="c">
  <div class="ph {{photo_class}}"><img src="{{photo}}" alt=""></div>
  <div class="d">
    <div class="t" data-shrink="22">{{title}}</div>
    <div class="m" data-shrink="18">{{brand}}{{#pack}} • {{pack}}{{/pack}}</div>
    <div class="p">{{#price_from}}<small>From</small> {{/price_from}}{{price}}</div>
  </div>
</div>
{{/products}}</div>
<div class="o"><b>Order now on</b><i>{{site}}</i></div>
<footer data-shrink="24">{{footer_line}}</footer>
</section>`,
  html_ur: `<section class="classic ur" lang="ur" dir="rtl">
<header>
  <img src="{{image.mark}}" alt="">
  <div class="nm" data-shrink="30"><b>{{store_name}}</b></div>
</header>
<div class="h"><span data-shrink="30">{{heading}}</span></div>
<div class="g {{#many}}many{{/many}}">
{{#products}}<div class="c">
  <div class="ph {{photo_class}}"><img src="{{photo}}" alt=""></div>
  <div class="d">
    <div class="t" data-shrink="22">{{title}}</div>
    <div class="m" data-shrink="18">{{brand}}{{#pack}} • {{pack}}{{/pack}}</div>
    <div class="p"><span class="n" dir="ltr">{{price}}</span>{{#price_from}} سے{{/price_from}}</div>
  </div>
</div>
{{/products}}</div>
<div class="o"><b>ابھی آرڈر کریں</b><i>{{site}}</i></div>
<footer data-shrink="24">{{footer_line}}</footer>
</section>`,
}

export default template
