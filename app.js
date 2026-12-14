const menu = document.querySelector('dialog');
const burger = document.querySelector('header button');
const closeButton = menu.querySelector('button');
const last = menu.querySelector('a:last-child');
burger.onclick = () => {
  menu.showModal();
  burger.setAttribute('aria-expanded', 'true');
};
menu.addEventListener('close', () => burger.setAttribute('aria-expanded', 'false'));
menu.onclick = e => { if (e.target.closest('button,a')) menu.close(); };
menu.onkeydown = e => {
  if (e.key !== 'Tab') return;
  const edge = e.shiftKey ? closeButton : last;
  if (document.activeElement === edge) {
    e.preventDefault();
    (e.shiftKey ? last : closeButton).focus();
  }
};

const days = Array.from(document.querySelectorAll('tbody tr'), row => ({
  row, name: row.cells[0].textContent,
  hours: Array.from(row.querySelectorAll('time'), t => t.textContent)
}));
const london = {timeZone: 'Europe/London'};
const dayFormat = new Intl.DateTimeFormat('en-GB', {...london, weekday:'long'});
const clock = new Intl.DateTimeFormat('en-GB', {...london, hour:'2-digit', minute:'2-digit', hourCycle:'h23'});
const dateFormat = new Intl.DateTimeFormat('en-GB', {...london, weekday:'short', day:'2-digit', month:'short'});
function update(now = new Date()) {
  const today = days.findIndex(d => d.name === dayFormat.format(now));
  const time = clock.format(now);
  const [start,end] = days[today].hours;
  const open = time >= start && time < end;
  let text = `Open now · until ${end}`;
  if (!open) {
    const next = [...days.slice(today), ...days.slice(0,today)].find(d =>
      d.hours.length && (d !== days[today] || time < start));
    text = `Closed · opens ${next.name} ${next.hours[0]}`;
  }
  document.querySelector('#status').textContent = text;
  document.querySelector('#date').textContent = dateFormat.format(now);
  days.forEach((d,i) => d.row.classList.toggle('today', i === today));
}
function tick() {
  update();
  setTimeout(tick, 60000 - Date.now() % 60000);
}
tick();
document.addEventListener('visibilitychange', () => update());

const stampObserver = new IntersectionObserver(([entry]) => {
  if (entry.isIntersecting) {
    entry.target.classList.add('stamped');
    stampObserver.disconnect();
  }
});
stampObserver.observe(document.querySelector('.stamp'));

function hair(canvas) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const cover = canvas.closest('.cover');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const palettes = [
    [[52,21,14],[158,59,22],[243,151,80]],
    [[18,12,10],[61,35,25],[154,104,68]],
    [[36,34,34],[116,111,101],[210,202,184]],
    [[33,11,30],[111,33,75],[224,125,158]]
  ];
  const mix = (a,b,t) => a.map((v,i) => v + (b[i]-v)*t);
  const groups = Array.from({length:20}, () => []);
  let bitmap, buffer, dpr, width, height, locks, visible = false, frame, lastTime, previous;
  let colours = palettes[0], source, target, changed;
  const mask = document.createElement('canvas');
  const ink = mask.getContext('2d',{willReadFrequently:true});

  function setup() {
    dpr = Math.min(devicePixelRatio,2);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;
    canvas.width = width*2; // Horizontal supersampling smooths fine strands even at 1×.
    canvas.height = height*dpr;
    bitmap=ctx.createImageData(canvas.width,canvas.height);
    buffer=new Uint32Array(bitmap.data.buffer);
    // Sample separate runs so the counter of A and the gaps of E stay open.
    mask.width = Math.ceil(width*2);
    mask.height = height;
    ink.font = document.fonts.check('160px Anton') ? '160px Anton, sans-serif' : '900 160px Arial';
    const box = ink.measureText('TEAK');
    ink.translate(mask.width*.025,height*.063);
    ink.scale(mask.width*.95/(box.actualBoundingBoxRight+box.actualBoundingBoxLeft),height*.81/box.actualBoundingBoxAscent);
    ink.fillText('TEAK',box.actualBoundingBoxLeft,box.actualBoundingBoxAscent);
    const pixels = ink.getImageData(0,0,mask.width,height).data;
    let seed = 91;
    const random = () => (seed = seed*16807%2147483647)/2147483647;
    const runs = [];
    for (let x=0;x<mask.width;x++) {
      let top = -1;
      for (let y=0;y<=height;y++) {
        if (pixels[(y*mask.width+x)*4+3]>120) {
          if (top<0) top=y;
        } else if (top>=0) {
          runs.push([x/2,top,y]);
          top=-1;
        }
      }
    }
    const count = Math.min(runs.length,innerWidth<768 ? 700 : 1800,Math.ceil(width*1.58));
    locks = [];
    groups.forEach(g=>g.length=0);
    for (let i=0;i<count;i++) {
      const [x,top,end] = runs[Math.floor(i*runs.length/count)];
      const length = end-top + height*(.006+random()**3*(end > height*.83 ? .085 : .028));
      const shade = Math.floor(19*(.73*random()+.135*(1+Math.sin(x/width*90))));
      const phase = x/width*31+random()*.42;
      const lock = {x,top,step:length/7,phase,nodes:[]};
      for (let n=0;n<=7;n++) {
        const t=n/7;
        const bend = (Math.sin(t*6+phase)*.022 + .013*Math.sin(phase*3))*length*t;
        lock.nodes.push({base:x+bend,x,y:top+n*lock.step,offset:0,v:0});
      }
      groups[shade].push(lock);
      locks.push(lock);
    }
    tint();
    paint(performance.now());
  }

  function tint() {
    groups.forEach((group,i) => {
      const t=i/19;
      const rgb = t<.6 ? mix(colours[0],colours[1],t/.6) : mix(colours[1],colours[2],(t-.6)/.4);
      const stops=[1,.68,1.38,.98,.79,1.2,.82,1];
      const ramp=group.ramp=new Uint32Array(bitmap.height);
      for (let y=0;y<ramp.length;y++) {
        const t=y/ramp.length*7, k=Math.floor(t);
        const f=stops[k]+(stops[k+1]-stops[k])*(t-k);
        ramp[y]=0xff000000 | Math.min(255,rgb[0]*f) | (rgb[1]*f<<8) | (rgb[2]*f<<16);
      }
    });
  }

  // Rasterise a quadratic spline by scanline. Vertical spacing is fixed, so
  // forward differences need just two additions per pixel down the strand.
  function strand(lock, ramp, lineWidth) {
    const {nodes,step,top}=lock;
    const stride=bitmap.width, h=step*dpr;
    let y=Math.round(top*dpr);
    for (let n=0;n<8;n++) {
      const a=nodes[Math.max(0,n-1)].x*2;
      const b=nodes[n].x*2;
      const c=nodes[Math.min(7,n+1)].x*2;
      const begin=top*dpr+(n-.5)*h;
      const end=Math.min(bitmap.height,Math.round(begin+(n===7 ? .5 : 1)*h));
      const u=(y-begin)/h;
      const curvature=(c-2*b+a)*.5;
      let x=(a+b)*.5+u*(b-a+u*curvature)-lineWidth*.5;
      const dd=2*curvature/(h*h);
      let dx=(b-a+2*u*curvature)/h+dd*.5;
      for (;y<end;y++) {
        if (x>=0 && x<stride-5) {
          const index=y*stride+(x|0), colour=ramp[y];
          buffer[index]=colour;
          buffer[index+1]=colour;
          if (lineWidth>2.5) buffer[index+2]=colour;
          if (lineWidth>3.5) buffer[index+3]=colour;
        }
        x+=dx;
        dx+=dd;
      }
    }
  }

  function paint(now) {
    const dt = Math.min(2,Math.max(0,(now-lastTime)/16.67 || 1));
    lastTime=now;
    if (target) {
      const t=reduce.matches ? 1 : Math.min(1,Math.max(0,(now-changed)/400));
      colours=source.map((rgb,i)=>mix(rgb,target[i],t));
      if (t===1) target=null;
      tint();
    }
    buffer.fill(0);
    const damping = .814**dt;
    groups.forEach((group,i) => {
      const lineWidth=3.5*(1.2-i/42);
      for (const lock of group) {
        const breeze=reduce.matches ? 0 : Math.sin(now*.00145+lock.phase*.47)*lock.step*.104;
        for (let n=1;n<=7;n++) {
          const p=lock.nodes[n];
          p.v=(p.v-p.offset*.031*dt)*damping;
          p.offset+=p.v*dt;
          p.x=p.base+p.offset+breeze*n*n/49;
        }
        strand(lock,group.ramp,lineWidth);
      }
    });
    ctx.putImageData(bitmap,0,0);
  }

  function comb(e) {
    if (reduce.matches) return;
    const rect=canvas.getBoundingClientRect();
    const x=e.clientX-rect.left, y=e.clientY-rect.top;
    const last=previous;
    previous={x,y,time:e.timeStamp};
    if (!last) return;
    const elapsed=Math.max(8,e.timeStamp-last.time);
    const speed=Math.min(1,Math.hypot(x-last.x,y-last.y)/elapsed*1.6);
    const drag=Math.max(-1,Math.min(1,(x-last.x)/elapsed));
    const radius=height*.29;
    for (const lock of locks) {
      if (Math.abs(lock.x-x)>radius*1.6) continue;
      for (let n=1;n<=7;n++) {
        const p=lock.nodes[n], dx=p.x-x, dy=p.y-y;
        const weight=1-(dx*dx+dy*dy)/(radius*radius);
        if (weight<=0) continue;
        const push=(Math.sign(dx)*speed*.72+drag*.45)*radius*weight*Math.min(1,n*.45);
        p.v=.45*p.v+.16*push;
      }
    }
  }
  canvas.onpointermove=comb;
  canvas.onpointerdown=e=>{previous=null;comb(e)};
  canvas.onpointerleave=canvas.onpointercancel=()=>previous=null;
  const chips=cover.querySelectorAll('.tools button');
  chips.forEach((chip,i)=>chip.onclick=()=>{
    chips.forEach(b=>b.setAttribute('aria-pressed',b===chip));
    source=colours;
    target=palettes[i];
    changed=performance.now();
    if (reduce.matches) paint(changed);
  });
  function loop(now) {
    paint(now);
    frame=requestAnimationFrame(loop);
  }
  function sync() {
    cancelAnimationFrame(frame);
    if (visible && !reduce.matches) frame=requestAnimationFrame(loop);
  }
  // The canvas is display:none until 'ready', so the first measurement can be
  // 0×0 on mobile. Retry until it has a real size, or it stays 300×150 and the
  // browser stretches the strands.
  function schedule() {
    let tries = 0;
    (function attempt() {
      if (canvas.clientWidth && canvas.clientHeight) return setup();
      if (tries++ < 120) requestAnimationFrame(attempt);
    })();
  }
  reduce.onchange=()=>{setup();sync()};
  cover.classList.add('ready');
  schedule();
  new ResizeObserver(schedule).observe(canvas);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()}).observe(canvas);
  document.fonts.ready.then(() => { if (bitmap) setup(); });
  window.addEventListener('orientationchange', schedule);
}
hair(document.querySelector('canvas'));

// The inline image reserves space and remains the no-script fallback.
const photo = document.querySelector('.band img');
function revealPhoto() {
  if (!photo.naturalWidth) return;
  photo.parentNode.style.setProperty('--photo', `url("${photo.currentSrc}")`);
  photo.hidden = true;
}
photo.addEventListener('load', revealPhoto);
if (photo.complete) revealPhoto();
