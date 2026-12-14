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

// Fan a single ribbon of hair out into fine, crossing strands.
const locks = document.querySelector('#locks');
for (let i = 0; i < 54; i++) {
  const t = i / 53;
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', `M${310+184*t} 0 C${320+70*t} ${190+80*t} ${24-90*t} ${50+170*t} ${87+110*t} ${250+36*t} S${445-215*t} ${390-130*t} ${380-360*t} 480`);
  locks.append(path);
}
