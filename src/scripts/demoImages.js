import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const imageRoot = fileURLToPath(new URL('../../../client/public/images/', import.meta.url));
const baseTypes = new Set(['laptop', 'desktop', 'cpu', 'motherboard', 'memory', 'keyboard', 'headphones', 'monitor']);
const palettes = [
  ['#635bff', '#bca5ff'], ['#167ac4', '#73d5f5'], ['#0e998f', '#75e0bc'],
  ['#d26b36', '#ffd196'], ['#9855c6', '#e8a9ff'], ['#c24e79', '#ffaac9'],
  ['#3673ad', '#a6cfff'], ['#38855e', '#a5e5b3'], ['#926c37', '#f1d69d'], ['#62569d', '#c8baf9']
];
const rect = (x, y, w, h, fill, radius = 5, stroke = 'none') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${radius}" fill="${fill}" stroke="${stroke}" stroke-width="2"/>`;
const circle = (x, y, r, fill, stroke = 'none') =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="2"/>`;
const line = (x1, y1, x2, y2, color, width = 2) =>
  `<path d="M${x1} ${y1} L${x2} ${y2}" stroke="${color}" stroke-width="${width}" stroke-linecap="round"/>`;
const repeat = (count, fn) => Array.from({ length: count }, (_, i) => fn(i)).join('');
const shadow = '<ellipse cx="250" cy="310" rx="155" ry="13" fill="#1d2940" opacity=".23" filter="url(#blur)"/>';
const screen = (x, y, w, h) => rect(x, y, w, h, 'url(#screen)', 4) +
  `<path d="M${x} ${y + h * .8} Q${x + w * .3} ${y + h * .1} ${x + w * .58} ${y + h * .5} T${x + w} ${y + h * .15} V${y + h * .48} Q${x + w * .7} ${y + h} ${x + w * .4} ${y + h * .7} T${x} ${y + h}Z" fill="url(#accent)" opacity=".8"/>`;
const ports = (x, y, count) => repeat(count, i => rect(x + i * 22, y, 15, 10, '#101a2d', 2, '#657891'));
const grille = (x, y, w, h) => repeat(Math.floor(w / 8), i => line(x + i * 8, y, x + i * 8, y + h, '#64738a', 1.5));
const device = (body) => shadow + `<g transform="translate(0 0)">${body}</g>`;

const shapes = {
  mouse: () => device(`<g transform="rotate(-15 250 180)">
    <path d="M250 48 C180 48 149 107 149 192 S178 303 250 303 351 270 351 192 320 48 250 48Z" fill="url(#metal)" stroke="#667891" stroke-width="3"/>
    <path d="M250 50 V158 M153 162 Q250 145 348 162" fill="none" stroke="#34435a" stroke-width="3"/>
    ${rect(239, 77, 22, 55, '#18253a', 10)}${rect(244, 86, 12, 32, 'url(#accent)', 5)}
    <path d="M176 215 Q190 270 221 282 M325 215 Q311 270 280 282" fill="none" stroke="url(#accent)" stroke-width="4"/></g>`),
  gamepad: () => device(`<path d="M140 100 Q180 72 217 104 H283 Q320 72 360 100 Q393 127 405 238 Q403 276 372 267 L312 218 H188 L128 267 Q97 276 95 238 Q107 127 140 100Z" fill="url(#metal)" stroke="#5a6b84" stroke-width="3"/>
    ${circle(184, 150, 28, '#23334b')}${rect(177, 130, 14, 40, '#7486a1', 3)}${rect(164, 143, 40, 14, '#7486a1', 3)}
    ${circle(217, 200, 20, '#1b2940')}${circle(283, 200, 20, '#1b2940')}
    ${[[316,125],[334,145],[298,145],[316,164]].map(([x,y]) => circle(x,y,8,'url(#accent)')).join('')}${rect(233, 132, 34, 8, '#566982')}`),
  phone: () => device(`<g transform="rotate(-10 250 180)">${rect(160, 30, 180, 280, 'url(#metal)', 23, '#667891')}
    ${rect(166, 36, 168, 268, '#10182a', 19)}${screen(172, 44, 156, 250)}${rect(225, 48, 50, 9, '#151e31', 5)}
    ${line(232, 283, 268, 283, '#c5d0e1', 3)}</g>`),
  tablet: () => device(`<g transform="rotate(-7 250 180)">${rect(100, 44, 300, 238, 'url(#metal)', 18, '#667891')}
    ${rect(106, 50, 288, 226, '#172137', 14)}${screen(116, 61, 268, 202)}${circle(250, 55, 2, '#96a8c1')}</g>`),
  router: () => device(`${[125, 188, 312, 375].map((x,i) => rect(x, 65 + i%2*12, 11, 145, 'url(#metal)', 5)).join('')}
    <path d="M108 195 L358 180 L400 220 L386 252 L125 267 L96 226Z" fill="url(#metal)" stroke="#63758e" stroke-width="3"/>
    <path d="M108 195 L358 180 L400 220 L135 237Z" fill="url(#dark)"/>${ports(150,242,6)}${circle(124,244,4,'url(#accent)')}`),
  mesh: () => device(`<g transform="translate(-60 18) scale(.85)">${rect(160, 65, 145, 225, 'url(#metal)', 36, '#72849d')}${rect(174, 76, 116, 194, 'url(#dark)', 29)}${circle(232,248,5,'url(#accent)')}</g>
    <g transform="translate(125 45) scale(.76)">${rect(160, 65, 145, 225, 'url(#metal)', 36, '#72849d')}${rect(174, 76, 116, 194, 'url(#dark)', 29)}${circle(232,248,5,'url(#accent)')}</g>`),
  switch: () => device(`<path d="M72 155 L365 132 L428 173 L409 223 L103 248 L70 211Z" fill="url(#metal)" stroke="#677891" stroke-width="3"/>
    <path d="M72 155 L365 132 L428 173 L107 200Z" fill="url(#dark)"/>${ports(115,211,12)}`),
  printer: () => device(`${rect(104, 139, 292, 126, 'url(#metal)', 15, '#60718a')}
    <path d="M104 150 L137 112 H366 L396 150Z" fill="url(#dark)"/>${rect(143, 87, 211, 48, 'url(#metal)', 8)}
    <path d="M179 94 L187 45 H312 L323 94Z" fill="#e5eaf2" stroke="#a8b7c9" stroke-width="2"/>
    ${rect(137, 192, 224, 29, '#24334b', 4)}${rect(167, 215, 172, 19, '#c0ccdc', 2)}${rect(330,137,37,14,'url(#accent)',3)}`),
  scanner: () => device(`${rect(87, 174, 326, 66, 'url(#metal)', 12, '#65758e')}
    <path d="M91 174 L332 108 L409 143 L164 204Z" fill="url(#dark)" stroke="#6f8099" stroke-width="3"/>
    <path d="M119 154 L325 102 L382 126 L172 180Z" fill="url(#screen)" opacity=".8"/>
    <path d="M91 142 L314 53 L381 79 L155 169Z" fill="url(#metal)" stroke="#73849d" stroke-width="3"/>
    ${circle(375,209,5,'url(#accent)')}`),
  watch: () => device(`<g transform="rotate(-12 250 180)">
    ${rect(210, 22, 80, 300, 'url(#metal)', 29, '#687b96')}${repeat(6,i=>circle(250,48+i*13,3,'#455671'))}
    ${rect(185, 104, 130, 143, 'url(#metal)', 28, '#8495ad')}${rect(194, 113, 112, 125, 'url(#dark)', 22)}
    ${circle(250,174,37,'none','url(#accent)')}${line(250,174,250,148,'#d7e3fa',4)}${line(250,174,272,183,'#d7e3fa',4)}
    ${rect(315,149,9,23,'#667891',4)}</g>`),
  speaker: () => device(`${rect(150, 46, 200, 251, 'url(#metal)', 23, '#63748d')}${rect(160, 57, 180, 230, 'url(#dark)', 17)}
    ${circle(250,194,72,'#17243b','url(#accent)')}${circle(250,194,47,'url(#metal)')}${circle(250,194,20,'#25334a')}
    ${circle(250,91,18,'#26364d','#7587a1')}`),
  soundbar: () => device(`<g transform="rotate(-7 250 180)">
    ${rect(45, 130, 410, 80, 'url(#metal)', 20, '#70819a')}${rect(52, 138, 396, 62, 'url(#dark)', 16)}
    ${grille(68,151,362,36)}${circle(416,169,4,'url(#accent)')}</g>`),
  webcam: () => device(`${rect(219, 201, 62, 87, 'url(#metal)', 11)}${rect(178, 277, 144, 20, 'url(#dark)', 8)}
    ${rect(115, 88, 270, 130, 'url(#metal)', 28, '#677a92')}${rect(124, 97, 252, 112, 'url(#dark)', 23)}
    ${circle(250,153,46,'#111b30','#7285a1')}${circle(250,153,31,'url(#screen)')}${circle(239,142,8,'#b6d7ff')}${circle(352,150,5,'url(#accent)')}`),
  camera: () => device(`${rect(97, 107, 306, 161, 'url(#metal)', 17, '#64768f')}
    ${rect(112, 120, 275, 134, 'url(#dark)', 13)}${rect(139,86,63,28,'url(#metal)',7)}
    ${circle(258,186,76,'url(#metal)','#9aaac2')}${circle(258,186,61,'#18253b','#4d607c')}
    ${circle(258,186,46,'url(#screen)')}${circle(244,169,10,'#a8d2f6')}${rect(345,133,25,12,'#9eacc1',3)}`),
  homecamera: () => device(`${rect(208, 237, 84, 48, 'url(#metal)', 13)}${rect(158, 274, 184, 24, 'url(#metal)', 12)}
    ${circle(250,144,94,'url(#metal)','#71829a')}${circle(250,144,76,'url(#dark)')}
    ${circle(250,144,44,'#101a2b','#70829c')}${circle(250,144,29,'url(#screen)')}${circle(240,132,8,'#bdd9ff')}`),
  doorbell: () => device(`${rect(179, 35, 142, 267, 'url(#metal)', 28, '#65778f')}${rect(188, 45, 124, 249, 'url(#dark)', 22)}
    ${circle(250,106,34,'#111c31','#71859f')}${circle(250,106,22,'url(#screen)')}${circle(250,218,30,'#34445d','url(#accent)')}
    ${grille(207,163,86,15)}`),
  sensor: () => device(`${rect(137, 66, 226, 218, 'url(#metal)', 36, '#64758d')}${rect(149, 78, 202, 194, 'url(#dark)', 30)}
    ${circle(250,167,60,'url(#metal)','#8899b0')}${circle(250,167,44,'#afbdd1')}${repeat(5,i=>circle(221+i*15,167,3,'#7e90a8'))}${circle(250,246,5,'url(#accent)')}`),
  charger: () => device(`<g transform="rotate(-12 250 180)">
    ${rect(180, 77, 145, 174, 'url(#metal)', 22, '#73859f')}
    ${rect(190, 87, 125, 154, 'url(#dark)', 17)}${rect(205, 40, 15, 48, '#8899b0', 4)}${rect(274, 40, 15, 48, '#8899b0', 4)}
    ${rect(217, 213, 51, 12, '#111b2e', 5)}${rect(230, 126, 40, 6, 'url(#accent)', 3)}</g>`),
  powerbank: () => device(`<g transform="rotate(-14 250 180)">
    ${rect(127, 91, 246, 133, 'url(#metal)', 20, '#687b96')}${rect(135, 98, 230, 117, 'url(#dark)', 15)}
    ${rect(151, 125, 13, 61, 'url(#accent)', 5)}${ports(285,198,3)}</g>`),
  ups: () => device(`${rect(158, 43, 184, 247, 'url(#metal)', 14, '#63758e')}${rect(169, 55, 162, 225, 'url(#dark)', 11)}
    ${rect(194, 83, 112, 54, '#162239', 6)}${rect(205, 95, 62, 27, 'url(#screen)', 3)}
    ${grille(190,165,120,65)}${circle(250,252,9,'url(#accent)')}`),
  kettle: () => device(`<path d="M303 112 Q386 96 378 190 Q374 231 315 238" fill="none" stroke="#35455d" stroke-width="24"/>
    <path d="M181 104 L129 82 L147 153 L174 174" fill="url(#metal)" stroke="#7889a0" stroke-width="3"/>
    <path d="M182 91 Q162 130 158 218 Q163 270 250 274 Q337 270 342 218 Q338 130 318 91Z" fill="url(#metal)" stroke="#71829b" stroke-width="3"/>
    ${rect(178, 74, 144, 24, 'url(#dark)', 10)}${rect(229, 62, 42, 16, '#40526d', 7)}${rect(167,263,166,20,'url(#dark)',9)}`),
  fan: () => device(`${rect(235, 196, 30, 94, 'url(#metal)', 12)}${rect(166, 281, 168, 20, 'url(#metal)', 10)}
    ${circle(250,133,100,'url(#metal)','#6b7c94')}${circle(250,133,88,'url(#dark)')}
    ${repeat(3,i=>`<path d="M250 133 Q182 129 195 75 Q215 46 249 106Z" fill="url(#accent)" transform="rotate(${i*120} 250 133)"/>`)}
    ${repeat(6,i=>`<circle cx="250" cy="133" r="${18+i*13}" fill="none" stroke="#8495ad" stroke-width="1" opacity=".7"/>`)}
    ${circle(250,133,17,'url(#metal)')}`),
  purifier: () => device(`${rect(157, 42, 186, 251, 'url(#metal)', 28, '#70829a')}${rect(167, 53, 166, 228, 'url(#dark)', 22)}
    ${rect(181, 69, 138, 38, '#26364e', 8)}${circle(250,88,8,'url(#accent)')}${grille(188,131,125,122)}`),
  software: () => device(`<g transform="rotate(-7 250 180)">
    <path d="M153 65 L316 48 L350 73 L350 279 L184 298 L153 272Z" fill="url(#metal)" stroke="#72839c" stroke-width="3"/>
    <path d="M153 65 L184 88 V298 L153 272Z" fill="url(#dark)"/><path d="M184 88 L350 73 V279 L184 298Z" fill="url(#screen)"/>
    ${rect(205,114,119,70,'none',7,'#d1d9ff')}${line(215,135,300,135,'#d1d9ff',4)}${line(215,149,280,149,'#d1d9ff',4)}
    ${rect(206,221,77,7,'#c0b6ff',3)}</g>`),
  server: () => device(`${repeat(3,i=>`<g transform="translate(0 ${i*52})">
    <path d="M78 112 L354 90 L420 119 L139 146Z" fill="url(#metal)" stroke="#65768e" stroke-width="2"/>
    <path d="M78 112 L139 146 L420 119 V153 L139 180 L78 147Z" fill="url(#dark)"/>
    ${ports(153,147,10)}${circle(130,153,4,'url(#accent)')}</g>`)}`),
  nas: () => device(`${rect(120, 60, 260, 229, 'url(#metal)', 18, '#65768f')}${rect(130, 70, 240, 208, 'url(#dark)', 12)}
    ${repeat(4,i=>rect(142+i*56, 92, 46, 153, 'url(#metal)', 5, '#657791') + rect(151+i*56,108,28,107,'#34445d',4))}
    ${circle(350,260,5,'url(#accent)')}`)
};

export async function generateDemoImage(product, index) {
  const [color, light] = palettes[index % palettes.length];
  let svg;
  if (baseTypes.has(product.type)) {
    svg = await readFile(path.join(imageRoot, product.type + '.svg'), 'utf8');
    svg = svg.replaceAll('#663cea', color).replaceAll('#c679ff', light)
      .replaceAll('#a78aff', light).replaceAll('#a889ff', light)
      .replaceAll('#8df4ff', light).replaceAll('#7482ff', color)
      .replaceAll('#ef91ff', light).replaceAll('#cbb2ff', light);
  } else {
    const shape = shapes[product.type];
    if (!shape) throw new Error('Missing illustration type: ' + product.type);
    svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 360">
      <defs>
        <linearGradient id="metal" x2=".85" y2="1"><stop stop-color="#d3deed"/><stop offset=".46" stop-color="#8192ab"/><stop offset="1" stop-color="#34445c"/></linearGradient>
        <linearGradient id="dark" x2=".8" y2="1"><stop stop-color="#495a74"/><stop offset=".5" stop-color="#233149"/><stop offset="1" stop-color="#101a2b"/></linearGradient>
        <linearGradient id="screen" x2="1" y2="1"><stop stop-color="#172951"/><stop offset=".5" stop-color="${color}"/><stop offset=".8" stop-color="${light}"/><stop offset="1" stop-color="${color}"/></linearGradient>
        <linearGradient id="accent" x2="1" y2="1"><stop stop-color="${light}"/><stop offset="1" stop-color="${color}"/></linearGradient>
        <filter id="blur" x="-30%" y="-50%" width="160%" height="200%"><feGaussianBlur stdDeviation="9"/></filter>
      </defs>${shape()}</svg>`;
  }
  const directory = path.join(imageRoot, 'demo');
  await mkdir(directory, { recursive: true });
  await writeFile(path.join(directory, product.sku.toLowerCase() + '.svg'), svg);
  return '/images/demo/' + product.sku.toLowerCase() + '.svg';
}
