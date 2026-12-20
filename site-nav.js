/* Site navigation: "Menu | logo | Let's Connect" bar that expands into a menu, on every page and
   at every width. The box widens, then grows downward, while the page behind dims and blurs.
   - Menu view: Pages, Work (hover or tap a category to see its projects) and a project card.
   - Let's Connect view: a three-step form that opens as a ready-to-send email (there is no server).
   Shape and look follow the site: square corners, grey border, corner marks, site fonts, orange
   accent. Edit PAGES, WORK, SOCIAL, EMAIL and PERSON below to change the content.
   Loaded synchronously from <head> so the old nav is hidden before the first paint. */
(function () {
  /* Microsoft Clarity (heatmaps and visit recordings): live site only, and after load so it stays out of the pages' hydration */
  if (/(^|\.)harshilbhandari\.com$/.test(location.hostname)) window.addEventListener('load', function () {
    window.clarity = window.clarity || function () { (window.clarity.q = window.clarity.q || []).push(arguments); };
    var tag = document.createElement('script');
    tag.async = true;
    tag.src = 'https://www.clarity.ms/tag/zsapl3suk1';
    document.head.appendChild(tag);
  });

  var EMAIL = 'harshilbhandari22@gmail.com';
  var PERSON = { name: 'Harshil Bhandari', role: 'Communication Designer & Researcher', photo: '/images/mine/harshil.webp' };
  var PAGES = [
    { label: 'Home', href: '/', match: function (p) { return p === '/'; } },
    { label: 'Work', href: '/#work', match: function (p) { return p.indexOf('/works/') === 0; } },
    { label: 'Photography', href: '/photography', match: function (p) { return p === '/photography'; } },
    { label: 'Research', href: '/publications', match: function (p) { return p === '/publications'; } },
    { label: 'Sandbox', href: '/sandbox', match: function (p) { return p === '/sandbox'; } },
    { label: 'About', href: '/about', match: function (p) { return p === '/about'; } }
  ];
  var WORK = [
    { name: 'Design', logo: 'design', short: 'Apps, brands, motion, 3D', items: [['Explore Design', '/design/']] },
    { name: 'Fine Arts', logo: 'fine-arts', short: 'Painting, illustration, 3D', items: [['Explore Fine Arts', '/fine-arts/']] },
    { name: 'Photography', logo: 'photography', short: 'Birds, wildlife, astro, studio', items: [['Explore Photography', '/photography/']] },
    { name: 'Research', logo: 'research', short: 'Papers and visualization', items: [['Explore Research', '/publications/']] },
  ];
  var TOPICS = ['UI/UX & product', 'Brand identity', 'Research', 'Illustration', 'Motion & film', 'Something else'];

  function badge(t, s) { return '<rect width="24" height="24" rx="3" fill="currentColor"/><text x="12" y="16.4" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="' + s + '" font-weight="700" fill="#ffffff">' + t + '</text>'; }
  var ICONS = {
    linkedin: badge('in', 12.5),
    whatsapp: '<path d="M20.5 11.7a8.5 8.5 0 0 1-12.6 7.5L3 20.5l1.3-4.7A8.5 8.5 0 1 1 20.5 11.7Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M8 7.5c.3-.5.7-.5 1-.2l1 1.5c.2.3.1.6-.3 1 .6 1.3 1.8 2.4 3.1 3 .4-.4.7-.5 1-.3l1.5.9c.4.2.4.6.2 1-.4.8-1.2 1.1-2 1-2.7-.4-5.9-3.5-6.4-6.2-.2-.8.2-1.5.9-1.9Z" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linejoin="round"/>',
    call: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
    instagram: '<rect x="3" y="3" width="18" height="18" rx="5.2" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="4.1" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="17.2" cy="6.8" r="1.2" fill="currentColor"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="m4 7.5 8 6 8-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>'
  };
  var SOCIAL = [
    { key: 'linkedin', label: 'LinkedIn', href: 'https://www.linkedin.com/in/harshilbhandari/' },
    { key: 'instagram', label: 'Instagram', href: 'https://www.instagram.com/harshilbhandari' },
    { key: 'call', label: 'Call', href: 'tel:+919408723066' },
    { key: 'whatsapp', label: 'WhatsApp', href: 'https://wa.me/919408723066' }
  ];

  var CSS = '' +
    /* the original nav stays in the HTML as a no-script fallback */
    'nav[aria-label="Main"]:not(.hn-bar){display:none!important}' +
    /* the Unplugged section and the Lab are gone, so their footer links go too */
    'footer a[href="/#unplugged"],footer a[href="/lab"]{display:none!important}' +
    '.hn{--ease:cubic-bezier(.22,.8,.2,1);--bar:29px;--hn-closed:505px;--hn-open:min(896px,calc(100vw - 24px));--line:#e7e7e7;position:fixed;top:0;left:0;right:0;z-index:10005;display:flex;justify-content:center;padding:16px 12px;pointer-events:none;box-sizing:border-box}' +
    '.hn *,.hn *:before,.hn *:after{box-sizing:border-box}' +
    '.hn-box{position:relative;pointer-events:auto;width:var(--hn-closed);max-width:100%;background-color:rgba(255,255,255,.34);background-image:linear-gradient(135deg,rgba(255,255,255,.7),rgba(255,255,255,.08) 42%,rgba(255,255,255,.28) 70%,rgba(255,255,255,.6));-webkit-backdrop-filter:blur(24px) saturate(200%) brightness(1.06);backdrop-filter:blur(24px) saturate(200%) brightness(1.06);border:2px solid rgba(144,144,144,.32);box-shadow:inset 0 1px 0 rgba(255,255,255,.95),inset 1px 0 0 rgba(255,255,255,.55),inset 0 -1px 0 rgba(255,255,255,.35),inset 0 0 22px rgba(255,255,255,.4),0 10px 34px rgba(69,69,69,.14),0 1px 3px rgba(0,0,0,.06);transition:width .5s var(--ease) .2s,background-color .35s ease .2s,box-shadow .3s ease;animation:hnIn .7s var(--ease) both}' +
    '@keyframes hnIn{from{opacity:0;transform:translateY(-10px)}to{opacity:1;transform:none}}' +
    '.hn.is-open .hn-box{width:var(--hn-open);background-color:rgba(255,255,255,.8);box-shadow:inset 0 1px 0 rgba(255,255,255,.2),0 24px 56px rgba(0,0,0,.18);transition:width .46s var(--ease),background-color .25s ease,box-shadow .3s ease}' +
    '.hn-c{position:absolute;width:9px;height:9px;border:0 solid rgba(144,144,144,.55);pointer-events:none;z-index:2}' +
    '.hn-c.hn-tl{top:-4.5px;left:-4.5px;border-top-width:1px;border-left-width:1px}.hn-c.hn-tr{top:-4.5px;right:-4.5px;border-top-width:1px;border-right-width:1px}.hn-c.hn-bl{bottom:-4.5px;left:-4.5px;border-bottom-width:1px;border-left-width:1px}.hn-c.hn-br{bottom:-4.5px;right:-4.5px;border-bottom-width:1px;border-right-width:1px}' +
    /* bar */
    '.hn-bar{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;height:var(--bar);padding:0 16px;font-family:DMSans,sans-serif;font-size:14px;color:#181818}' +
    ':where(.hn-bar button){all:unset;box-sizing:border-box;cursor:pointer;-webkit-tap-highlight-color:transparent}' +
    '.hn-bar button:focus-visible,.hn-logo:focus-visible,.hn-panel a:focus-visible,.hn-panel button:focus-visible{outline:2px solid #7b7b7b;outline-offset:2px}' +
    '.hn-toggle{display:inline-flex;align-items:center;gap:10px;justify-self:start;height:var(--bar);transition:color .25s,opacity .25s ease .25s,visibility 0s .25s}' +
    '@media (hover:hover){.hn-toggle:hover,.hn-talk:hover{color:#000000}}' +
    '.hn-toggle,.hn-logo,.hn-talk{position:relative}.hn-toggle:after,.hn-logo:after,.hn-talk:after{content:"";position:absolute;left:-6px;right:-6px;top:50%;height:44px;transform:translateY(-50%)}.hn-toggle:after{left:-12px;right:-12px}' +
    '.hn.is-mini:not(.is-open) .hn-box{width:calc(var(--bar) + 4px);transition:width .4s var(--ease),background-color .35s ease,box-shadow .3s ease}' +
    '.hn.is-mini:not(.is-open) .hn-bar{grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);padding:0}' +
    '.hn.is-mini:not(.is-open) .hn-toggle,.hn.is-mini:not(.is-open) .hn-talk{opacity:0;visibility:hidden;transition:opacity .12s ease,visibility 0s .12s}' +
    '.hn.is-mini:not(.is-open) .hn-logo:after{left:-14px;right:-14px}' +
    'body .hb-return{visibility:hidden;pointer-events:none;opacity:0;position:fixed;z-index:10004;top:82px;left:16px;display:flex;align-items:center;justify-content:center;width:50px;height:50px;padding:0;margin:0;background-color:rgba(255,255,255,.34);background-image:linear-gradient(135deg,rgba(255,255,255,.7),rgba(255,255,255,.08) 42%,rgba(255,255,255,.28) 70%,rgba(255,255,255,.6));-webkit-backdrop-filter:blur(24px) saturate(200%) brightness(1.06);backdrop-filter:blur(24px) saturate(200%) brightness(1.06);border:2px solid rgba(144,144,144,.32);box-shadow:inset 0 1px 0 rgba(255,255,255,.95),inset 1px 0 0 rgba(255,255,255,.55),inset 0 -1px 0 rgba(255,255,255,.35),inset 0 0 22px rgba(255,255,255,.4),0 10px 34px rgba(69,69,69,.14),0 1px 3px rgba(0,0,0,.06);color:#171717;cursor:pointer}' +
    'body .hb-return:before,body .hb-return:after{content:"";position:absolute;width:9px;height:9px;border:0 solid #aaa;pointer-events:none}' +
    'body .hb-return:before{top:-5px;left:-5px;border-top-width:1px;border-left-width:1px}body .hb-return:after{bottom:-5px;right:-5px;border-bottom-width:1px;border-right-width:1px}' +
    'body:has(.hn.is-mini:not(.is-open)) .hb-return{visibility:visible;pointer-events:auto;opacity:1;top:16px}' +
    'body:has(.hb-return):has(.hn.is-mini:not(.is-open)) .hn{justify-content:flex-end}' +
    'body .hb-return svg{width:21px;height:21px}' +
    '@media(max-width:767px){body .hb-return{top:70px;width:50px;height:50px}body:has(.hn.is-mini:not(.is-open)) .hb-return{top:10px}}' +
    '.hn-theme-slot{margin-top:auto;padding-top:20px;display:flex;align-items:center;min-height:54px}' +
    '.hn-theme-slot .tm-btn{position:static;right:auto;bottom:auto;width:auto;height:44px;min-width:44px;padding:0 12px;border-radius:0;gap:9px;box-shadow:none;transform:none;font:500 14px DMSans,sans-serif}' +
    '.hn-theme-slot .tm-btn:hover{transform:none;box-shadow:none}' +
    '@media(max-width:767px){.hn-theme-slot{padding-top:20px}.hn-col:has(.hn-theme-slot){min-height:100%}}' +
    '.hn-theme-slot .tm-btn{border:0;background:transparent;box-shadow:none;padding:0;gap:12px;color:#181818;min-height:44px}' +
    '.hn-theme-slot .tm-btn:hover{background:transparent;color:#181818}' +
    '.tm-track{position:relative;width:52px;height:28px;border:1px solid #888;border-radius:0;background:transparent;display:flex;align-items:center;padding:2px;transition:background .2s}' +
    '.tm-track-sun,.tm-track-moon{position:absolute;top:50%;transform:translateY(-50%);font:14px/1 DMSans,sans-serif;z-index:2}.tm-track-sun{left:6px;color:#333}.tm-track-moon{right:6px;color:#555}.tm-btn[aria-checked="true"] .tm-track-sun{color:#fff}.tm-btn[aria-checked="true"] .tm-track-moon{color:#222}' +
    '.tm-knob{position:relative;z-index:1;display:block;width:22px;height:22px;border-radius:0;background:#fff;box-shadow:0 0 0 1px #999;transition:transform .2s}' +
    '.tm-btn[aria-checked="true"] .tm-track{background:#333;border-color:#333}.tm-btn[aria-checked="true"] .tm-knob{transform:translateX(24px)}' +
    '@media(prefers-reduced-motion:reduce){.tm-track,.tm-knob{transition:none}}' +
    '.hn-bars{position:relative;display:block;width:20px;height:9px}' +
    '.hn-bars i{position:absolute;left:0;width:20px;height:1.6px;background:currentColor;transition:transform .45s var(--ease),top .45s var(--ease)}' +
    '.hn-bars i:first-child{top:0}.hn-bars i:last-child{top:7.4px}' +
    '.hn.is-open .hn-bars i:first-child{top:3.7px;transform:rotate(45deg)}.hn.is-open .hn-bars i:last-child{top:3.7px;transform:rotate(-45deg)}' +
    '.hn-logo{display:flex;align-items:center;justify-content:center;transition:transform .35s var(--ease)}' +
    '@media (hover:hover){.hn-logo:hover{transform:scale(1.08)}}.hn-logo img{display:block;width:17px;height:22px}' +
    '.hn-talk{justify-self:end;height:23px;line-height:21px;padding:0;border:1px solid transparent;white-space:nowrap;transition:color .25s,border-color .3s,padding .4s var(--ease),background-color .25s,opacity .25s ease .25s,visibility 0s .25s}' +
    '.hn.is-open .hn-talk{padding:0 12px;border-color:#d4d4d4}' +
    '.hn[data-view="contact"].is-open .hn-talk{background:#181818;border-color:#181818;color:#ffffff}' +
    /* panel */
    '.hn-panel{position:relative;height:0;overflow:hidden;overscroll-behavior:contain;transition:height .36s var(--ease)}' +
    '.hn.is-open .hn-panel{height:var(--panel-h,0);transition:height .56s var(--ease) .3s}' +
    '.hn.is-settled .hn-panel{overflow-y:auto;transition:height .42s var(--ease)}' +
    '.hn-views{display:grid;width:calc(var(--hn-open) - 4px);margin-left:calc((100% - var(--hn-open) + 4px)/2);border-top:1px solid var(--line)}' +
    '.hn-view{grid-area:1/1;align-self:start;min-width:0;transition:opacity .22s ease,visibility 0s}' +
    '.hn-view:not(.on){opacity:0;visibility:hidden;pointer-events:none;transition:opacity .16s ease,visibility 0s .16s}' +
    '.hn-reveal{opacity:0;transform:translateY(10px);transition:opacity .16s ease,transform .16s ease}' +
    '.hn.is-open .hn-view.on .hn-reveal{opacity:1;transform:none;transition:opacity .5s ease calc(.44s + var(--d,0)*.06s),transform .65s var(--ease) calc(.44s + var(--d,0)*.06s)}' +
    '.hn.is-settled .hn-view.on .hn-reveal{transition-delay:calc(.1s + var(--d,0)*.035s)}' +
    '.hn-eyebrow{margin:0 0 12px;font-family:DMSans,sans-serif;font-size:10px;letter-spacing:.12em;text-transform:uppercase;color:#a2a2a2}' +
    /* menu view */
    '.hn-cols{display:grid;grid-template-columns:1fr 1.05fr 1.2fr;gap:28px;padding:22px 26px 26px;align-items:stretch}' +
    '.hn-col{display:flex;flex-direction:column;min-width:0}' +
    '.hn-list{list-style:none;margin:0;padding:0}' +
    '.hn-page{position:relative;display:inline-flex;align-items:center;gap:10px;padding:2px 0;font-family:Fraunces,serif;font-weight:300;font-size:30px;line-height:1.26;letter-spacing:-.01em;color:#181818;text-decoration:none;transition:color .2s,transform .35s var(--ease)}' +
    '@media (hover:hover){.hn-page:hover{color:#000000;transform:translateX(4px)}}' +
    '.hn-page.cur{color:#000000}' +
    '.hn-cat{all:unset;box-sizing:border-box;display:flex;align-items:flex-start;justify-content:space-between;gap:10px;width:100%;padding:0 0 13px;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:opacity .25s}' +
    '.hn-cat b{display:block;font-family:Fraunces,serif;font-weight:300;font-size:23px;line-height:1.2;color:#181818;transition:color .2s}' +
    '.hn-cat small{display:block;margin-top:3px;font-family:DMSans,sans-serif;font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:#a2a2a2}' +
    '.hn-cat em{font-style:normal;font-family:DMSans,sans-serif;font-size:14px;line-height:28px;color:#000000;opacity:0;transform:translateX(-6px);transition:opacity .25s,transform .35s var(--ease)}' +
    '.hn-cats.has-active .hn-cat{opacity:.34}' +
    '.hn-cats.has-active .hn-cat.on{opacity:1}.hn-cat.on b{color:#000000}.hn-cat.on em{opacity:1;transform:none}' +
    '.hn-foot{margin-top:auto;padding-top:16px}' +
    '.hn-soc{display:flex;gap:8px}' +
    '.hn-soc a{display:flex;align-items:center;justify-content:center;width:34px;height:34px;border:1px solid var(--line);color:#545454;transition:color .2s,border-color .2s}' +
    '@media (hover:hover){.hn-soc a:hover{color:#000000;border-color:#dddddd}}.hn-soc svg{width:16px;height:16px;display:block}' +
    /* card */
    '.hn-card{position:relative;min-height:290px;border:1px solid var(--line);overflow:hidden;background:#ffffff}' +
    '.hn-face{position:absolute;inset:0;display:flex;flex-direction:column;padding:16px;opacity:0;visibility:hidden;overflow:auto;transition:opacity .22s ease,visibility 0s .22s}' +
    '.hn-face.on{opacity:1;visibility:visible;transition:opacity .28s ease .04s,visibility 0s}' +
    '.hn-head{display:flex;align-items:flex-start;justify-content:space-between;gap:8px;margin-top:auto}.hn-pitch h3{margin:0;font-family:Fraunces,serif;font-weight:300;font-size:34px;line-height:1.08;color:#181818}' +
    '.hn-pitch .hn-note{margin:12px 0 20px;font-family:DMSans,sans-serif;font-size:12px;color:#727272}' +
    /* the button is a dark bar running edge to edge along the foot of the card */
    '.hn-go{all:unset;box-sizing:border-box;display:flex;align-items:center;justify-content:space-between;flex:none;height:54px;margin:0 -16px -16px;padding:0 16px;cursor:pointer;font-family:DMSans,sans-serif;font-size:13px;background:#181818;color:#ffffff;transition:background-color .2s,color .2s}' +
    '@media (hover:hover){.hn-go:hover{background:#000000;color:#ffffff}}' +
    '.hn-panel .hn-go:focus-visible{outline-offset:-5px}' +
    '.hn-btn{all:unset;box-sizing:border-box;display:flex;align-items:center;justify-content:center;gap:8px;height:42px;padding:0 18px;cursor:pointer;font-family:DMSans,sans-serif;font-size:13px;border:1px solid #181818;color:#181818;transition:background-color .2s,color .2s,opacity .2s}' +
    '@media (hover:hover){.hn-btn:hover{background:#181818;color:#ffffff}}' +
    '.hn-btn.solid{background:#ffffff;color:#181818}@media (hover:hover){.hn-btn.solid:hover{background:#181818;color:#ffffff}}' +
    '.hn-face .hn-mark{display:block;flex:none;width:auto;height:96px;margin:auto}' +
    '.hn-face.hn-pitch .hn-mark{height:60px;margin:3px 0 0}' +
    /* the card is narrower until the open menu reaches its full width */
    '@media (min-width:768px) and (max-width:919px){.hn-pitch h3{font-size:26px}.hn-face.hn-pitch .hn-mark{height:46px}}' +
    '.hn-face ul{list-style:none;margin:0;padding:0}' +
    '.hn-svc{display:flex;align-items:center;gap:8px;padding:3px 0;font-family:DMSans,sans-serif;font-size:13px;line-height:1.3;color:#404040;text-decoration:none;transition:color .2s,transform .3s var(--ease)}' +
    '@media (hover:hover){.hn-svc:hover{color:#000000;transform:translateX(3px)}}' +
    '.hn-tag{font-size:8px;letter-spacing:.1em;text-transform:uppercase;padding:2px 5px;border:1px solid var(--line);color:#727272}' +
    /* contact view */
    '.hn-talkv{display:grid;grid-template-columns:.8fr 1.2fr;gap:28px;padding:22px 26px 26px}' +
    '.hn-talkv h2{margin:0 0 10px;font-family:Fraunces,serif;font-weight:300;font-size:32px;line-height:1.12;color:#181818}' +
    '.hn-talkv p.lede{margin:0 0 20px;font-family:DMSans,sans-serif;font-size:13px;line-height:1.55;color:#727272;max-width:20rem}' +
    '.hn-me{display:flex;align-items:center;gap:12px;margin-bottom:12px}' +
    '.hn-me img{width:64px;height:64px;object-fit:cover;object-position:50% 12%;border:1px solid var(--line);display:block}' +
    '.hn-me b{display:block;font-family:Fraunces,serif;font-weight:400;font-size:17px;color:#181818}' +
    '.hn-me small{display:block;margin-top:2px;font-family:DMSans,sans-serif;font-size:9px;letter-spacing:.1em;text-transform:uppercase;color:#a2a2a2}' +
    '.hn-steps{border:1px solid var(--line);align-self:start}' +
    '.hn-step{border-top:1px solid var(--line)}.hn-step:first-child{border-top:0}' +
    '.hn-step-h{all:unset;box-sizing:border-box;display:flex;align-items:center;gap:10px;width:100%;padding:12px 14px;font-family:DMSans,sans-serif;font-size:13px;color:#a2a2a2;cursor:default}' +
    '.hn-step-h i{font-style:normal;display:flex;align-items:center;justify-content:center;width:18px;height:18px;border:1px solid var(--line);font-size:10px}' +
    '.hn-step.on .hn-step-h{color:#181818}.hn-step.on .hn-step-h i{background:#181818;border-color:#181818;color:#ffffff}' +
    '.hn-step.done .hn-step-h{color:#545454;cursor:pointer}.hn-step.done .hn-step-h i{border-color:#dddddd;color:#000000}' +
    '.hn-step-b{display:none;padding:0 14px 14px}.hn-step.on .hn-step-b{display:block}' +
    '.hn-field{display:block;width:100%;margin:0 0 8px;padding:10px 12px;border:1px solid var(--line);border-radius:0;background:#fafafa;font-family:DMSans,sans-serif;font-size:13px;color:#181818;outline:none;transition:border-color .2s,background-color .2s;-webkit-appearance:none;appearance:none}' +
    '.hn-field:focus{border-color:#181818;background:#ffffff}.hn-field.bad{border-color:#686868}' +
    'textarea.hn-field{min-height:92px;resize:vertical;line-height:1.5}' +
    '.hn-chips{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;margin-bottom:8px}' +
    '.hn-chip{all:unset;box-sizing:border-box;padding:7px 11px;border:1px solid var(--line);background:#fafafa;cursor:pointer;font-family:DMSans,sans-serif;font-size:12px;color:#404040;transition:background-color .2s,color .2s,border-color .2s}' +
    '@media (hover:hover){.hn-chip:not([aria-pressed="true"]):hover{background:#181818;border-color:#181818;color:#ffffff}}.hn-chip[aria-pressed="true"]{background:#181818;border-color:#181818;color:#ffffff}' +
    '.hn-actions{display:grid;grid-template-columns:1fr 1.4fr;gap:8px;margin-top:4px}' +
    '.hn-btn:disabled{opacity:.6;cursor:default}' +
    '.hn-note{margin:10px 0 0;font-family:DMSans,sans-serif;font-size:12px;line-height:1.5;color:#727272}.hn-note a{color:#181818}' +
    '.hn-err{min-height:0;margin:0 0 8px;font-family:DMSans,sans-serif;font-size:11px;color:#4d4d4d}.hn-err:empty{display:none}' +
    '.hn-dot{display:inline-block;width:8px;height:8px;margin-right:8px;border-radius:50%;background:#ef4444;box-shadow:0 0 6px 1px rgba(239,68,68,.6);animation:hn-glow 2.4s ease-in-out infinite}' +
    /* the dot's glow breathes slowly; still, with reduced motion */
    '@keyframes hn-glow{50%{box-shadow:0 0 10px 3px rgba(239,68,68,.35)}}' +
    '@media (prefers-reduced-motion:reduce){.hn-dot{animation:none}}' +
    /* scrim */
    '.hn-scrim{position:fixed;inset:0;z-index:10003;background:rgba(10,10,10,.42);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);opacity:0;visibility:hidden;transition:opacity .4s ease,visibility 0s .4s}' +
    '.hn-scrim.on{opacity:1;visibility:visible;transition:opacity .4s ease,visibility 0s}' +
    /* dark mode inverts the whole page, so the scrim is lightened before the inversion */
    'html[data-theme="dark"] .hn-scrim{background:rgba(255,255,255,.5)}' +
    'html.hn-lock{overflow:hidden}' +
    '@media (min-width:768px){.hn{--bar:66px;--hn-closed:1200px;--hn-open:min(1200px,calc(100vw - 24px))}.hn-bar{padding:0 30px;font-size:20px}.hn-logo img{width:33px;height:43px}.hn-talk{height:42px;line-height:40px}.hn-toggle .hn-bars{transform:scale(1.3)}}' +
    '@media (max-width:767px){' +
    '.hn{--bar:50px;--hn-closed:calc(100vw - 24px);padding-block:10px}' +
    '.hn-bar{padding:0 10px;font-size:15px}.hn-toggle,.hn-logo{width:46px;height:48px;justify-content:center}.hn-toggle{margin-left:-7px}.hn-toggle .hn-bars{transform:scale(1.15)}.hn-logo img{width:23px;height:30px}.hn-talk{height:46px;line-height:44px}.hn.is-open .hn-talk{padding:0 6px}.hn .hn-bar :is(.hn-logo,.hn-talk,.hn-toggle):after{display:none}.hn .hn-page{min-height:44px}' +

    '.hn-cols{grid-template-columns:1fr 1fr;gap:20px 14px;padding:18px 16px 18px}' +
    '.hn-page{font-size:26px}.hn-cat{padding-bottom:11px}.hn-cat b{font-size:18px}.hn-cat small{font-size:8.5px;letter-spacing:.05em}.hn-cat em{display:none}' +
    '.hn-col.card{grid-column:1/-1}' +
    '.hn-card{min-height:0}' +
    '.hn-face{position:static;display:none;opacity:1;visibility:visible;overflow:visible}.hn-face.on{display:flex}' +
    '.hn-head{margin-top:22px}.hn-pitch h3{font-size:30px}.hn-face.hn-pitch .hn-mark{height:53px}' +
    '.hn-face .hn-mark{height:60px;margin:2px auto}.hn-face:not(.hn-pitch) .hn-mark{margin-top:14px}' +
    '.hn-foot{padding-top:12px}' +
    '.hn-cols .hn-soc{gap:5px}' +
    '.hn-talkv{grid-template-columns:1fr;gap:18px;padding:18px 16px}.hn-talkv h2{font-size:27px}.hn-talkv p.lede{margin-bottom:14px;max-width:none}' +
    '.hn-field{font-size:16px}' +
    '}' +
    '@media (prefers-reduced-motion:reduce){.hn-box,.hn-panel,.hn-reveal,.hn-view,.hn-scrim,.hn-bars i,.hn-face{transition:none!important;animation:none!important}}';

  var st = document.createElement('style');
  st.id = 'hn-style';
  st.textContent = CSS;
  (document.head || document.documentElement).appendChild(st);

  var root = document.documentElement, wrap, box, panel, scrim, toggle, talk, viewsEl, lastFocus, settleTimer, ro, home;
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function icon(k) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICONS[k] + '</svg>'; }
  function currentPath() { return location.pathname.replace(/\/+$/, '') || '/'; }

  /* category pages (and their projects) carry that category's version of the logo: <html data-cat="..."> */
  function logo(cat) {
    if (cat === undefined) cat = document.documentElement.getAttribute('data-cat');
    return '/images/mine/hb-' + (cat || 'filled') + '.svg';
  }
  /* the logo shown large on the menu card */
  function cardLogo(cat) { return '<img class="hn-mark" src="' + logo(cat) + '" alt="" width="84" height="110">'; }

  function markup() {
    var cur = currentPath();
    var pages = PAGES.map(function (p, i) {
      var on = p.match && p.match(cur);
      return '<li class="hn-reveal" style="--d:' + i + '"><a class="hn-page' + (on ? ' cur' : '') + '" href="' + esc(p.href) + '"' + (on ? ' aria-current="page"' : '') + '>' + esc(p.label) + '</a></li>';
    }).join('');
    var cats = WORK.map(function (w, i) {
      return '<li class="hn-reveal" style="--d:' + (i + 1) + '"><a class="hn-cat" href="' + esc(w.items[0][1]) + '" data-cat="' + i + '" aria-expanded="false" aria-controls="hn-face-' + i + '"><span><b>' + esc(w.name) + '</b><small>' + esc(w.short) + '</small></span><em aria-hidden="true">→</em></a></li>';
    }).join('');
    var faces = WORK.map(function (w, i) {
      return '<div class="hn-face" id="hn-face-' + i + '" data-face="' + i + '"><p class="hn-eyebrow">' + esc(w.name) + '</p><ul>' + w.items.map(function (it) {
        return '<li><a class="hn-svc" href="' + esc(it[1]) + '">' + esc(it[0]) + (it[2] ? '<span class="hn-tag">' + esc(it[2]) + '</span>' : '') + '</a></li>';
      }).join('') + '</ul>' + cardLogo(w.logo || '') + '</div>';
    }).join('');
    var soc = SOCIAL.map(function (s) { return '<a href="' + esc(s.href) + '"' + (/^tel:/.test(s.href) ? '' : ' target="_blank" rel="noopener"') + ' aria-label="' + esc(s.label) + '">' + icon(s.key) + '</a>'; }).join('') + '<a href="mailto:' + esc(EMAIL) + '" aria-label="Email">' + icon('mail') + '</a>';
    var chips = TOPICS.map(function (t) { return '<button type="button" class="hn-chip" aria-pressed="false">' + esc(t) + '</button>'; }).join('');

    return '' +
      '<div class="hn-box">' +
      '<span class="hn-c hn-tl"></span><span class="hn-c hn-tr"></span><span class="hn-c hn-bl"></span><span class="hn-c hn-br"></span>' +
      '<nav class="hn-bar" aria-label="Site">' +
      '<button type="button" class="hn-toggle" aria-expanded="false" aria-controls="hn-panel" aria-label="Open menu"><span class="hn-bars" aria-hidden="true"><i></i><i></i></span></button>' +
      '<a class="hn-logo" href="/" aria-label="Home"><img src="' + logo() + '" alt="" width="17" height="22"></a>' +
      '<button type="button" class="hn-talk" aria-haspopup="dialog">Let’s Connect</button>' +
      '</nav>' +
      '<div class="hn-panel" id="hn-panel" role="dialog" aria-modal="true" aria-label="Menu" inert>' +
      '<div class="hn-views">' +
      /* menu view */
      '<div class="hn-view on" data-pane="menu"><div class="hn-cols">' +
      '<nav class="hn-col" aria-label="Pages"><p class="hn-eyebrow hn-reveal">Pages</p><ul class="hn-list">' + pages + '</ul>' +
      '<div class="hn-foot hn-reveal" style="--d:6"><div class="hn-soc">' + soc + '</div></div></nav>' +
      '<div class="hn-col"><p class="hn-eyebrow hn-reveal" style="--d:1">Work</p><ul class="hn-list hn-cats">' + cats + '</ul>' +
      '<div class="hn-theme-slot hn-reveal" style="--d:6"></div></div>' +
      '<div class="hn-col card hn-reveal" style="--d:3"><div class="hn-card">' +
      '<div class="hn-face hn-pitch on" data-face="-1"><p class="hn-eyebrow">Start a project</p><div class="hn-head"><h3>Have a project<br>in mind?</h3>' + cardLogo() + '</div><p class="hn-note"><i class="hn-dot" aria-hidden="true"></i>Currently not available for freelancing</p><button type="button" class="hn-go" data-go="contact">Let’s connect <span aria-hidden="true">→</span></button></div>' +
      faces + '</div></div>' +

      '</div></div>' +
      /* contact view */
      '<div class="hn-view" data-pane="contact"><div class="hn-talkv">' +
      '<div class="hn-reveal"><h2>Let’s start with your idea.</h2><p class="lede">Fill this in and it comes straight to my inbox. The more you tell me, the more useful my first reply.</p>' +
      '<div class="hn-me"><img src="' + esc(PERSON.photo) + '" alt="' + esc(PERSON.name) + '" loading="lazy"><span><b>' + esc(PERSON.name) + '</b><small>' + esc(PERSON.role) + '</small></span></div>' +
      '<div class="hn-soc">' + soc + '</div></div>' +
      '<form class="hn-steps hn-reveal" data-clarity-mask="true" style="--d:2" novalidate><input name="_honey" type="text" tabindex="-1" autocomplete="off" aria-hidden="true" style="display:none">' +
      '<div class="hn-step on" data-step="0"><button type="button" class="hn-step-h"><i>1</i>Your details</button><div class="hn-step-b">' +
      '<input class="hn-field" name="name" type="text" placeholder="Your name" autocomplete="name" aria-label="Your name">' +
      '<input class="hn-field" name="email" type="email" placeholder="your@email.com" autocomplete="email" aria-label="Your email">' +
      '<p class="hn-err" role="alert"></p><div class="hn-actions"><button type="button" class="hn-btn" data-go="menu">Cancel</button><button type="button" class="hn-btn solid" data-next>Next</button></div></div></div>' +
      '<div class="hn-step" data-step="1"><button type="button" class="hn-step-h"><i>2</i>What it is about</button><div class="hn-step-b"><div class="hn-chips">' + chips + '</div>' +
      '<p class="hn-err" role="alert"></p><div class="hn-actions"><button type="button" class="hn-btn" data-back>Back</button><button type="button" class="hn-btn solid" data-next>Next</button></div></div></div>' +
      '<div class="hn-step" data-step="2"><button type="button" class="hn-step-h"><i>3</i>A little more</button><div class="hn-step-b">' +
      '<textarea class="hn-field" name="message" placeholder="What are you making, and when do you need it?" aria-label="Your message"></textarea>' +
      '<p class="hn-err" role="alert"></p><div class="hn-actions"><button type="button" class="hn-btn" data-back>Back</button><button type="submit" class="hn-btn solid">Send <span aria-hidden="true">→</span></button></div>' +
      '<p class="hn-note" role="status" hidden></p></div></div>' +
      '</form></div></div>' +
      '</div></div></div>';
  }

  /* ---------- open / close / views ---------- */
  function isOpen() { return wrap.classList.contains('is-open'); }
  function pane() { return wrap.getAttribute('data-view') === 'contact' ? 'contact' : 'menu'; }
  function activeView() { return panel.querySelector('.hn-view[data-pane="' + pane() + '"]'); }

  function measure() {
    if (!isOpen()) return;
    var view = activeView();
    var room = window.innerHeight - box.getBoundingClientRect().top - toggle.offsetHeight - 22;
    var h = Math.min(view.offsetHeight + 1, Math.max(220, room));
    panel.style.setProperty('--panel-h', h + 'px');
  }

  function setView(v) {
    wrap.setAttribute('data-view', v);
    var views = panel.querySelectorAll('.hn-view');
    for (var i = 0; i < views.length; i++) views[i].classList.toggle('on', views[i].getAttribute('data-pane') === v);
    panel.setAttribute('aria-label', v === 'contact' ? 'Let’s connect' : 'Menu');
    talk.setAttribute('aria-pressed', v === 'contact' ? 'true' : 'false');
    panel.scrollTop = 0;
    if (ro) { ro.disconnect(); ro.observe(activeView()); }
    measure();
  }

  function isMini() { return wrap.classList.contains('is-mini'); }
  /* a square while scrolling down the page; whole again at the top, on scrolling back up, and under
     the mouse or keyboard focus */
  var lastY = 0, tucked = false, held = false;
  function dress() {
    wrap.classList.toggle('is-mini', tucked && !held);
    home.setAttribute('aria-label', isMini() && !isOpen() ? 'Open menu' : 'Home');
  }
  function shrink() {
    var y = window.pageYOffset;
    if (y <= 60) { tucked = false; lastY = y; }
    else if (Math.abs(y - lastY) > 4) { tucked = y > lastY; lastY = y; }
    dress();
  }
  function hold(on) { held = on; dress(); }

  function open(v) {
    if (isOpen()) { setView(v || 'menu'); return; }
    lastFocus = document.activeElement;
    setView(v || 'menu');
    wrap.classList.add('is-open');
    scrim.classList.add('on');
    root.classList.add('hn-lock');
    panel.removeAttribute('inert');
    toggle.setAttribute('aria-expanded', 'true');
    toggle.setAttribute('aria-label', 'Close menu');
    shrink();
    measure();
    clearTimeout(settleTimer);
    settleTimer = setTimeout(function () { if (isOpen()) { wrap.classList.add('is-settled'); measure(); } }, 950);
  }

  function close(returnFocus) {
    if (!isOpen()) return;
    clearTimeout(settleTimer);
    wrap.classList.remove('is-open', 'is-settled');
    scrim.classList.remove('on');
    root.classList.remove('hn-lock');
    panel.setAttribute('inert', '');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'Open menu');
    setActive(-1);
    shrink();
    var back = isMini() ? home : toggle;
    if (returnFocus && back) { try { back.focus({ preventScroll: true }); } catch (e) {} }
  }

  /* ---------- work categories ---------- */
  function setActive(i) {
    var list = panel.querySelector('.hn-cats');
    list.classList.toggle('has-active', i >= 0);
    var cats = panel.querySelectorAll('.hn-cat'), faces = panel.querySelectorAll('.hn-face');
    for (var c = 0; c < cats.length; c++) {
      var on = +cats[c].getAttribute('data-cat') === i;
      cats[c].classList.toggle('on', on);
      cats[c].setAttribute('aria-expanded', on ? 'true' : 'false');
    }
    for (var f = 0; f < faces.length; f++) faces[f].classList.toggle('on', +faces[f].getAttribute('data-face') === i);
  }

  /* ---------- contact form ---------- */
  function goStep(n) {
    var steps = panel.querySelectorAll('.hn-step');
    for (var i = 0; i < steps.length; i++) {
      steps[i].classList.toggle('on', i === n);
      steps[i].classList.toggle('done', i < n);
    }
    var first = steps[n].querySelector('input,textarea,.hn-chip');
    if (first && isOpen() && pane() === 'contact') { try { first.focus({ preventScroll: true }); } catch (e) {} }
  }
  function checkStep(n) {
    var form = panel.querySelector('form'), step = panel.querySelectorAll('.hn-step')[n], err = step.querySelector('.hn-err'), msg = '';
    if (n === 0) {
      var name = form.elements.name, mail = form.elements.email;
      var nameOk = name.value.trim().length > 0, mailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail.value.trim());
      name.classList.toggle('bad', !nameOk); mail.classList.toggle('bad', !mailOk);
      if (!nameOk) msg = 'Please add your name.'; else if (!mailOk) msg = 'Please add a valid email.';
    } else if (n === 1) {
      if (!panel.querySelector('.hn-chip[aria-pressed="true"]')) msg = 'Pick at least one.';
    }
    err.textContent = msg;
    return !msg;
  }
  /* FormSubmit forwards each message to EMAIL. The first one only sends an "Activate Form" link there, which has to be clicked once. */
  function send(form) {
    var btn = form.querySelector('[type="submit"]'), note = form.querySelector('.hn-note');
    if (btn.disabled) return;
    var topics = [].map.call(panel.querySelectorAll('.hn-chip[aria-pressed="true"]'), function (b) { return b.textContent; }).join(', ');
    var name = form.elements.name.value.trim(), mail = form.elements.email.value.trim(), message = form.elements.message.value.trim();
    var subject = 'Project enquiry from ' + name;
    btn.disabled = true; btn.textContent = 'Sending…'; note.hidden = true;
    fetch('https://formsubmit.co/ajax/' + EMAIL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ name: name, email: mail, about: topics, message: message, _subject: subject, _template: 'table', _honey: form.elements._honey.value }),
      signal: window.AbortSignal && AbortSignal.timeout ? AbortSignal.timeout(15000) : undefined
    }).then(function (r) { return r.json(); }).then(function (d) {
      if (String(d.success) !== 'true') throw new Error(d.message);
      btn.textContent = 'Sent ✓';
      note.textContent = 'Thanks, your message has been sent. I’ll reply to ' + mail + '.';
      note.hidden = false;
    }).catch(function () {
      btn.disabled = false; btn.textContent = 'Try again';
      var a = document.createElement('a');
      a.href = 'mailto:' + EMAIL + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent('Name: ' + name + '\nEmail: ' + mail + '\nAbout: ' + topics + '\n\n' + message);
      a.textContent = 'email it to me instead';
      note.textContent = 'That didn’t send. Try again, or ';
      note.appendChild(a); note.appendChild(document.createTextNode('.'));
      note.hidden = false;
    });
  }

  /* ---------- wiring ---------- */
  function build() {
    wrap = document.createElement('div');
    wrap.className = 'hn';
    wrap.setAttribute('data-view', 'menu');
    wrap.innerHTML = markup();
    scrim = document.createElement('div');
    scrim.className = 'hn-scrim';
    box = wrap.querySelector('.hn-box');
    panel = wrap.querySelector('.hn-panel');
    toggle = wrap.querySelector('.hn-toggle');
    talk = wrap.querySelector('.hn-talk');
    home = wrap.querySelector('.hn-logo');
    viewsEl = wrap.querySelector('.hn-views');

    toggle.addEventListener('click', function () { isOpen() ? close(true) : open('menu'); });
    /* as a square the bar has no menu button, so the logo opens the menu (its first link is Home) */
    home.addEventListener('click', function (e) {
      if (isMini() && !isOpen() && !(e.metaKey || e.ctrlKey || e.shiftKey)) { e.preventDefault(); open('menu'); }
    });
    window.addEventListener('scroll', shrink, { passive: true });
    /* mouse only: a finger tap has to reach the square while it is still a square, to open the menu */
    box.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse' && !document.querySelector('.hb-return')) hold(true); });
    box.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse' && !document.querySelector('.hb-return')) hold(false); });
    box.addEventListener('focusin', function (e) { if (e.target.matches(':focus-visible') && !document.querySelector('.hb-return')) hold(true); });
    box.addEventListener('focusout', function (e) { if (!box.contains(e.relatedTarget)) hold(false); });
    talk.addEventListener('click', function () {
      if (isOpen() && pane() === 'contact') setView('menu'); else open('contact');
    });
    /* a mouse/touch close: don't move focus to the toggle, or a blue focus ring stays on it */
    scrim.addEventListener('click', function () { close(false); });

    panel.addEventListener('click', function (e) {
      var t = e.target;
      var go = t.closest('[data-go]');
      if (go) { setView(go.getAttribute('data-go')); return; }
      if (t.closest('.hn-next,[data-next]')) {
        var n = +t.closest('.hn-step').getAttribute('data-step');
        if (checkStep(n)) goStep(n + 1);
        return;
      }
      if (t.closest('[data-back]')) { goStep(+t.closest('.hn-step').getAttribute('data-step') - 1); return; }
      var head = t.closest('.hn-step.done .hn-step-h');
      if (head) { goStep(+head.parentNode.getAttribute('data-step')); return; }
      var chip = t.closest('.hn-chip');
      if (chip) { chip.setAttribute('aria-pressed', chip.getAttribute('aria-pressed') === 'true' ? 'false' : 'true'); return; }
      if (t.closest('a') && !t.closest('a[target],a[href^="mailto:"],a[href^="tel:"]')) close(false);
    });

    /* hover or the right arrow key shows a category's links; a click or tap goes to that category's page */
    var cats = panel.querySelectorAll('.hn-cat');
    for (var i = 0; i < cats.length; i++) (function (cat) {
      var idx = +cat.getAttribute('data-cat');
      cat.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') setActive(idx); });
      cat.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') { setActive(idx); } });
    })(cats[i]);
    var cols = panel.querySelector('.hn-cols');
    cols.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') setActive(-1); });
    panel.querySelector('.hn-col').addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') setActive(-1); });

    var form = panel.querySelector('form');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (checkStep(0) && checkStep(1)) send(form);
    });
    form.addEventListener('input', function () {
      var btn = form.querySelector('[type="submit"]');
      if (btn.textContent === 'Sent ✓') { btn.disabled = false; btn.textContent = 'Send →'; form.querySelector('.hn-note').hidden = true; }
    });
    form.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && e.target.tagName === 'INPUT') {
        e.preventDefault();
        var n = +e.target.closest('.hn-step').getAttribute('data-step');
        if (checkStep(n)) goStep(n + 1);
      }
    });

    /* keep the page behind still, including smooth-scroll libraries listening on window */
    [scrim, wrap].forEach(function (el) {
      ['wheel', 'touchmove'].forEach(function (ev) {
        el.addEventListener(ev, function (e) {
          if (!isOpen()) return;
          e.stopPropagation();
          if (el === scrim) e.preventDefault();
        }, { passive: false });
      });
    });
    panel.setAttribute('data-lenis-prevent', '');

    box.addEventListener('keydown', function (e) {
      if (e.key !== 'Tab' || !isOpen()) return;
      var f = [].filter.call(box.querySelectorAll('a[href],button,input,textarea'), function (x) { return x.offsetParent !== null && getComputedStyle(x).visibility !== 'hidden'; });
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });

    if (window.ResizeObserver) { ro = new ResizeObserver(measure); ro.observe(activeView()); }
  }

  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && wrap && isOpen()) close(true); });
  window.addEventListener('resize', function () { if (wrap) measure(); });
  window.addEventListener('pageshow', function (e) { if (wrap && e.persisted) close(false); });
  /* the page's "Say hello" button opens the connect form; its mailto stays for when the script has not loaded */
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a.lk[href^="mailto:"]');
    if (!a || !wrap || a.textContent.indexOf('Say hello') < 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    talk.focus({ preventScroll: true });
    open('contact');
  });

  function addBack() {
    if (location.pathname === "/" || location.pathname === "/index.html") return;
    var title = document.querySelector('main h1');
    if (!title || document.querySelector('.hb-return')) return;
    var back = document.createElement('button');
    back.type = 'button';
    back.className = 'hb-return';
    back.innerHTML = '<svg width="19" height="16" viewBox="0 0 19 16" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><path d="M18 8H1.5M8 1.5 1.5 8 8 14.5"/></svg>';
    back.setAttribute("aria-label", "Back");
    title.before(back);
    back.addEventListener('click', function () {
      if (isOpen()) { close(true); return; }
      var path = location.pathname.replace(/index[.]html$/, '');
      var nav = window.navigation;
      if (nav && nav.currentEntry) {
        var entries = nav.entries();
        for (var i = nav.currentEntry.index - 1; i >= 0; i--) {
          if (!entries[i].url) break;
          var url = new URL(entries[i].url);
          if (url.origin !== location.origin) break;
          if (url.pathname !== location.pathname) { nav.traverseTo(entries[i].key); return; }
        }
      } else if (history.length > 1 && document.referrer && new URL(document.referrer).origin === location.origin && !location.hash) {
        history.back(); return;
      }
      var slug = path.split('/')[2];
      var fine = ["stir-and-strokes", "ganesha-workshop", "coffee-workshop", "flame-painting", "sand-art", "painting-with-nails", "fine-art-flame-dove", "fine-art-flame-horse", "fine-art-sand-buddha", "fine-art-sand-yoda", "fine-art-balloon", "coffee-painting", "fine-art-save-ocean", "fine-art-ganesh-chaturthi", "fine-art-peacock-feather", "fine-art-oreo", "fine-art-zakir", "fine-art-wall", "fine-art-metal", "fine-art-pefi", "fine-art-soap", "fine-art-feather", "fine-art-cloud", "fine-art-car", "fine-art-live", "fine-art-clay", "fine-art-egg", "fine-art-walnut", "fine-art-paste", "fine-art-cover", "fine-art-foam", "fine-art-gayle", "fine-art-fish"] .concat(["canvas-painting", "watercolour-birds-series", "caricature-portraits", "digital-art", "sculpture-and-carving", "murals-and-objects", "painting-studies", "intellects-dilemma", "digital-studies", "digital-recreation", "material-experiments"]);
      if (path.indexOf('/works/') === 0) location.assign(fine.includes(slug) ? '/fine-arts/' : '/design/');
      else if (path !== '/') location.assign('/');
      else if (history.length > 1) history.back();
      else location.assign('#work');
    });
  }
  function place() {
    addBack();
    if (!wrap) build();
    if (!wrap.parentNode) document.body.appendChild(wrap);
    var themeButton = document.querySelector('.tm-btn'), slot = wrap.querySelector('.hn-theme-slot');
    if (themeButton && slot && themeButton.parentNode !== slot) slot.appendChild(themeButton);
    shrink(); /* the page may already be scrolled: a reload, or a link to a section */
    if (!scrim.parentNode) document.body.appendChild(scrim);
  }

  /* Pages rendered by React must finish hydrating before anything is added to <body>;
     the static pages can add the nav straight away. */
  function hydrated() {
    var m = document.querySelector('main');
    if (!m) return false;
    for (var k in m) if (k.indexOf('__reactFiber') === 0) return true;
    return false;
  }
  /* the footers are prebuilt, so these links are added here, modelled on the hidden Lab link */
  function footerLink() {
    var lab = document.querySelector('footer a[href="/lab"]');
    if (!lab) return;
    [['/publications', 'Research'], ['/photography', 'Photography']].forEach(function (l) {
      if (lab.parentNode.querySelector('a[href="' + l[0] + '"]')) return;
      var a = lab.cloneNode(false);
      a.setAttribute('href', l[0]);
      a.textContent = l[1];
      lab.parentNode.insertBefore(a, lab.nextSibling);
    });
  }

  function start() {
    var isReact = !!window.__next_f, n = 0;
    (function wait() {
      if (!document.body) { setTimeout(wait, 30); return; }
      if (isReact && !hydrated() && ++n < 60) { setTimeout(wait, 50); return; }
      place();
      footerLink();
      new MutationObserver(function () { if (!wrap.parentNode || !scrim.parentNode) place(); footerLink(); }).observe(document.body, { childList: true });
    })();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
