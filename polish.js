(() => {
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  if (document.querySelector('.hb-next')) {
    const line = document.createElement('div');
    line.className = 'hb-reading';
    line.setAttribute('aria-hidden','true');
    document.body.append(line);
    let pending = false;
    function update(){
      pending = false;
      const ratio = scrollY / Math.max(1,root.scrollHeight-innerHeight);
      line.style.transform = 'scaleX('+Math.min(1,Math.max(0,ratio))+')';
    }
    function schedule(){if (!pending){pending=true;requestAnimationFrame(update)}}
    addEventListener('scroll',schedule,{passive:true});
    addEventListener('resize',schedule);
    new ResizeObserver(schedule).observe(document.body);
    update();
  }
  if (!Element.prototype.animate) return;
  const reveal = (el,delay=0) => {
    if (!el || reduced.matches) return;
    el.animate([{opacity:0,translate:'0 12px'},{opacity:1,translate:'0 0'}],
      {duration:480,delay,easing:'cubic-bezier(.2,.75,.22,1)',fill:'backwards'});
  };
  function intro(){
    document.querySelectorAll('.cs-page-title,.ph-name,.ph-role,.ph-intro,.ph-cta').forEach((el,i)=>reveal(el,i*65));
  }
  if (root.hasAttribute('data-hb-wait')) {
    const watch = new MutationObserver(()=>{
      if (!root.hasAttribute('data-hb-wait')){watch.disconnect();intro()}
    });
    watch.observe(root,{attributes:true,attributeFilter:['data-hb-wait']});
  } else intro();
  document.querySelectorAll('.cs-cards,.ph-grid').forEach(group=>{
    [...group.children].forEach((item,i)=>item.style.transitionDelay=(i%3)*55+'ms');
  });
  document.querySelector('.cs-filters')?.addEventListener('click',event=>{
    if(!event.target.closest('button')) return;
    document.querySelectorAll('.cs-group:not([hidden]) .cs-card').forEach((el,i)=>{
      if(el.getBoundingClientRect().top<innerHeight) reveal(el,(i%3)*50);
    });
  });
})();
addEventListener('message',event=>{
  if(event.origin!==location.origin || event.data!=='study-close') return;
  for(const frame of document.querySelectorAll('.sb-frame')){
    if(frame.contentWindow===event.source) frame.closest('.sb-device').querySelector('[data-sb-home]')?.click();
  }
});

// Keep quick clicks and keyboard activations visible for a moment after release.
(() => {
  const timers = new WeakMap();
  document.addEventListener('click', event => {
    const control = event.target.closest?.('a[href],button:enabled,summary,[role="button"]');
    if (!control || control.matches('[aria-disabled="true"]')) return;
    control.setAttribute('data-press','');
    clearTimeout(timers.get(control));
    timers.set(control,setTimeout(()=>control.removeAttribute('data-press'),240));
  },true);
})();
