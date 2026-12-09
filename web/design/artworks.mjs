import { readFileSync } from 'node:fs'
import { execSync } from 'node:child_process'

const FONT_CSS = readFileSync('/tmp/fonts/embedded.css', 'utf8')
export const W = 1200
export const H = 1500

const grain = (seed = 3, opacity = 0.5) => `
  <filter id="grain${seed}" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="3" seed="${seed}" stitchTiles="stitch"/>
    <feColorMatrix type="saturate" values="0"/>
  </filter>
  <filter id="grainSoft${seed}" x="-10%" y="-10%" width="120%" height="120%">
    <feTurbulence type="fractalNoise" baseFrequency="${0.55 + seed * 0.03}" numOctaves="2" seed="${seed + 7}" stitchTiles="stitch"/>
    <feColorMatrix type="saturate" values="0"/>
  </filter>`

const grainLayer = (seed = 3, op = 0.16, soft = false) =>
  `<rect width="${W}" height="${H}" filter="url(#${soft ? 'grainSoft' : 'grain'}${seed})" opacity="${op}" style="mix-blend-mode:overlay"/>`

/* ---- shared fragments ---------------------------------------------- */

const ticker = (y, color, op = 0.5) => {
  let s = `<g stroke="${color}" opacity="${op}" stroke-width="1">`
  for (let i = 0; i < 41; i++) {
    const h = i % 5 === 0 ? 12 : 6
    s += `<line x1="${70 + i * 26.4}" y1="${y}" x2="${70 + i * 26.4}" y2="${y - h}"/>`
  }
  return s + '</g>'
}

const indexLabel = (n, x, y, color, op = 0.7) =>
  `<text x="${x}" y="${y}" font-family="sansCond" font-size="26" letter-spacing="6" fill="${color}" opacity="${op}">${n}</text>`

const rule = (x1, y, x2, color, op = 0.35, w = 1) =>
  `<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" stroke="${color}" opacity="${op}" stroke-width="${w}"/>`

const caption = (x, y, text, color, { size = 24, op = 0.72, ls = 5, anchor = 'start' } = {}) =>
  `<text x="${x}" y="${y}" font-family="sans500" font-size="${size}" letter-spacing="${ls}" fill="${color}" opacity="${op}" text-anchor="${anchor}">${text}</text>`

/* ---- artwork definitions ------------------------------------------- */

export function unical() {
  const ink = '#101b1c', deep = '#16292b', ochre = '#d9b26a', ivory = '#efeadd', sage = '#7c9486'
  let buildings = ''
  // architectural stacked planes receding toward a central portal
  const cols = [
    { x: 150, w: 150, h: 430 }, { x: 300, w: 120, h: 520 }, { x: 420, w: 92, h: 470 },
    { x: 512, w: 176, h: 610 },
    { x: 688, w: 92, h: 470 }, { x: 780, w: 120, h: 540 }, { x: 900, w: 150, h: 400 },
  ]
  const base = 1130
  cols.forEach((c, i) => {
    const fill = i === 3 ? deep : ink
    buildings += `<rect x="${c.x}" y="${base - c.h}" width="${c.w}" height="${c.h}" fill="${fill}" stroke="${ivory}" stroke-opacity="${i === 3 ? 0.28 : 0.12}" stroke-width="1"/>`
    // windows
    for (let wy = base - c.h + 46; wy < base - 40; wy += 46) {
      for (let wx = c.x + 20; wx < c.x + c.w - 20; wx += 30) {
        const lit = (wx * 7 + wy * 3 + i * 11) % 5 === 0
        buildings += `<rect x="${wx}" y="${wy}" width="9" height="16" fill="${lit ? ochre : ivory}" opacity="${lit ? 0.85 : 0.1}"/>`
      }
    }
  })
  let figures = ''
  for (let i = 0; i < 7; i++) {
    const x = 430 + i * 58, h = 30 + (i % 3) * 8
    figures += `<circle cx="${x}" cy="${base - h}" r="5" fill="${ivory}" opacity=".55"/><path d="M${x - 6} ${base} L${x - 4} ${base - h + 6} Q${x} ${base - h - 2} ${x + 4} ${base - h + 6} L${x + 6} ${base} Z" fill="${ivory}" opacity=".55"/>`
  }
  return `<g>
    ${grain(4, 0.5)}
    <rect width="${W}" height="${H}" fill="${ink}"/>
    <rect x="0" y="0" width="${W}" height="${H}" fill="${deep}" opacity=".35"/>
    <circle cx="600" cy="560" r="330" fill="${ochre}" opacity=".92"/>
    <circle cx="600" cy="560" r="330" fill="none" stroke="${ivory}" stroke-opacity=".25" stroke-width="1"/>
    <circle cx="600" cy="560" r="420" fill="none" stroke="${ivory}" stroke-opacity=".12" stroke-width="1"/>
    <g opacity=".9">${buildings}</g>
    <rect x="0" y="${1130}" width="${W}" height="370" fill="${ink}" opacity=".92"/>
    ${figures}
    <g stroke="${ochre}" stroke-width="1" opacity=".5"><line x1="70" y1="142" x2="1130" y2="142"/></g>
    ${indexLabel('01 / CAMPUS', 70, 122, ivory, .68)}
    ${caption(1130, 122, 'UNIVERSITY OF CALABAR', ivory, { op: .68, ls: 4, anchor: 'end', size: 22 })}
    <text x="66" y="1320" font-family="sans600" font-size="128" letter-spacing="-4" fill="${ivory}">UNICAL</text>
    <text x="66" y="1448" font-family="serifItalic" font-size="150" letter-spacing="-2" fill="${ochre}">Life 3D</text>
    <g transform="translate(676,1244)">
      <rect width="456" height="1.2" fill="${ivory}" opacity=".35"/>
      <text y="44" font-family="sansCond" font-size="26" letter-spacing="6" fill="${ivory}" opacity=".75">EIGHT SEMESTERS · ONE CAMPUS</text>
      <text y="96" font-family="sans400" font-size="24" letter-spacing="2" fill="${sage}">A browser simulation of student life</text>
    </g>
    ${ticker(1392, ivory, .4)}
    ${grainLayer(4, .18)}
  </g>`
}

export function xandycore() {
  const night = '#14201b', bone = '#eae3d2', ember = '#c0623b', leaf = '#5f7f66', gold = '#c9a86a'
  let rings = ''
  ;[300, 360, 420, 480, 540].forEach((r, i) => {
    rings += `<circle cx="600" cy="640" r="${r}" fill="none" stroke="${gold}" stroke-opacity="${0.44 - i * 0.06}" stroke-width="${i === 0 ? 2 : 1}" stroke-dasharray="${i % 2 ? '3 9' : 'none'}"/>`
  })
  // palm silhouettes
  const palm = (x, y, s, op) => {
    let d = ''
    for (let i = 0; i < 7; i++) {
      const a = (-150 + i * 24) * Math.PI / 180
      const len = 105 + (i % 3) * 26
      const ex = x + Math.cos(a) * len * s, ey = y + Math.sin(a) * len * s
      d += `M${x} ${y} Q${x + Math.cos(a - .35) * len * .6 * s} ${y + Math.sin(a - .35) * len * .6 * s} ${ex} ${ey} `
    }
    return `<g opacity="${op}" stroke="${bone}" fill="none" stroke-width="${2.2 * s}" stroke-linecap="round"><path d="${d}"/><path d="M${x} ${y} Q${x - 6} ${y + 120 * s} ${x - 2} ${y + 300 * s}" opacity=".5" stroke-width="${2 * s}"/></g>`
  }
  // storyteller and listeners
  const person = (x, y, s, op, staff = false) => `<g fill="${night}" opacity="${op}">
      <circle cx="${x}" cy="${y - 210 * s}" r="${26 * s}"/>
      <path d="M${x - 46 * s} ${y} Q${x - 40 * s} ${y - 150 * s} ${x} ${y - 168 * s} Q${x + 40 * s} ${y - 150 * s} ${x + 48 * s} ${y} Z"/>
      ${staff ? `<line x1="${x + 78 * s}" y1="${y + 4}" x2="${x + 96 * s}" y2="${y - 260 * s}" stroke="${night}" stroke-width="${7 * s}" /><circle cx="${x + 97 * s}" cy="${y - 266 * s}" r="${9 * s}" fill="${gold}" opacity=".9"/>` : ''}
    </g>`
  return `<g>
    ${grain(9, .5)}
    <rect width="${W}" height="${H}" fill="${bone}"/>
    <rect x="0" y="0" width="${W}" height="${H}" fill="${night}"/>
    <path d="M0 1010 Q 300 930 600 985 Q 900 1040 1200 960 L1200 1500 L0 1500 Z" fill="#0d1714"/>
    <circle cx="600" cy="640" r="262" fill="${ember}"/>
    <g>${rings}</g>
    <circle cx="600" cy="640" r="262" fill="none" stroke="${bone}" stroke-opacity=".22"/>
    <g>${[0, 1, 2, 3, 4, 5].map(i => {
      const a = (i / 6) * Math.PI * 2 + 0.35
      return `<circle cx="${600 + Math.cos(a) * 640}" cy="${640 + Math.sin(a) * 640}" r="2.4" fill="${bone}" opacity=".6"/>`
    }).join('')}</g>
    ${palm(150, 500, 1.15, .38)}
    ${palm(1044, 560, .9, .3)}
    ${palm(980, 470, .55, .18)}
    <g transform="translate(0,8)">
      ${person(255, 1120, .62, .82)}
      ${person(345, 1140, .5, .7)}
      ${person(600, 1150, .92, .95, true)}
      ${person(852, 1140, .5, .7)}
      ${person(942, 1122, .62, .82)}
    </g>
    <g opacity=".85" stroke="${gold}" stroke-width="1.1" fill="none">
      <path d="M600 1500 Q 600 1300 600 1230" stroke-dasharray="2 8"/>
    </g>
    <g stroke="${bone}" opacity=".35"><line x1="70" y1="142" x2="1130" y2="142"/></g>
    ${indexLabel('02 / FOLKLORE', 70, 122, bone, .66)}
    ${caption(1130, 122, 'AI-ANIMATED SERIES', bone, { op: .66, ls: 4, anchor: 'end', size: 22 })}
    <text x="64" y="1332" font-family="serifItalic" font-size="132" fill="${bone}">XandyCore</text>
    <g transform="translate(70,1360)">
      <rect width="1060" height="1" fill="${bone}" opacity=".3"/>
      <text y="52" font-family="sansCond" font-size="27" letter-spacing="6" fill="${gold}">AFRICAN LEGENDS, RETOLD FOR A PHONE SCREEN</text>
      <text y="104" font-family="sans400" font-size="25" letter-spacing="1.5" fill="${bone}" opacity=".6">Ozidi · Sikan · Emere · Kintu and Nambi</text>
    </g>
    ${ticker(1432, bone, .28)}
    ${grainLayer(9, .2)}
  </g>`
}

export function zand() {
  const paper = '#e7e2ea', ink = '#1e2422', green = '#5d7d6a', mist = '#cfc9d6'
  let dots = ''
  for (let r = 1; r <= 9; r++) {
    const rad = 64 * r
    for (let a = 0; a < 360; a += 7) {
      const th = a * Math.PI / 180
      dots += `<circle cx="${(600 + Math.cos(th) * rad).toFixed(1)}" cy="${(560 + Math.sin(th) * rad).toFixed(1)}" r="${r > 7 ? 1.4 : 2.1}" fill="${ink}" opacity="${Math.max(0.05, 0.5 - r * 0.045)}"/>`
    }
  }
  // waveform
  let wave = ''
  for (let i = 0; i < 64; i++) {
    const x = 130 + i * 15.4
    const h = 6 + Math.abs(Math.sin(i * 0.52) * 46 + Math.sin(i * 1.31 + 1) * 18)
    wave += `<rect x="${x}" y="${1060 - h / 2}" width="3" height="${h}" fill="${ink}" opacity="${0.25 + (h / 120) * 0.6}"/>`
  }
  return `<g>
    ${grain(12, .5)}
    <rect width="${W}" height="${H}" fill="${paper}"/>
    <circle cx="600" cy="560" r="688" fill="${mist}" opacity=".55"/>
    ${dots}
    <circle cx="600" cy="560" r="112" fill="${ink}"/>
    <circle cx="600" cy="560" r="112" fill="none" stroke="${green}" stroke-width="2" stroke-dasharray="3 6"/>
    <circle cx="600" cy="560" r="74" fill="${green}"/>
    <circle cx="600" cy="560" r="74" fill="none" stroke="${paper}" stroke-opacity=".5"/>
    <g stroke="${ink}" opacity=".55" fill="none" stroke-width="1.3">
      <path d="M600 448 L600 300"/><path d="M600 672 L600 820"/>
      <path d="M488 560 L340 560"/><path d="M712 560 L860 560"/>
      <path d="M521 481 L414 374"/><path d="M679 481 L786 374"/>
      <path d="M521 639 L414 746"/><path d="M679 639 L786 746"/>
    </g>
    ${[300, 340, 820, 860, 380, 740].map((v, i) => i < 2 ? '' : '').join('')}
    <g>${wave}</g>
    <g stroke="${ink}" opacity=".55"><line x1="70" y1="142" x2="1130" y2="142"/></g>
    ${indexLabel('03 / ASSISTANT', 70, 122, ink, .62)}
    ${caption(1130, 122, 'CONVERSATIONAL AI', ink, { op: .62, ls: 4, anchor: 'end', size: 22 })}
    <text x="64" y="1318" font-family="sans600" font-size="196" letter-spacing="-8" fill="${ink}">ZAN D</text>
    <g transform="translate(70,1352)">
      <rect width="1060" height="1.2" fill="${ink}" opacity=".45"/>
      <text y="54" font-family="sansCond" font-size="27" letter-spacing="6" fill="${green}">A CONVERSATION WITH YOUR OWN CURIOSITY</text>
      <text y="108" font-family="sans400" font-size="25" letter-spacing="1.5" fill="${ink}" opacity=".6">AI assistant · early build · in development</text>
    </g>
    ${ticker(1428, ink, .35)}
    ${grainLayer(12, .16)}
  </g>`
}

export function xandy404() {
  const paper = '#efe9df', ink = '#191b1a', red = '#b8452f'
  let halftone = ''
  for (let y = 0; y < 26; y++) {
    for (let x = 0; x < 22; x++) {
      const d = Math.hypot(x - 11, y - 12)
      const r = Math.max(0, 7.5 - d * 0.52)
      if (r > 0.6) halftone += `<circle cx="${74 + x * 48}" cy="${196 + y * 46}" r="${r.toFixed(1)}" fill="${ink}" opacity="${(0.9 - d * 0.03).toFixed(2)}"/>`
    }
  }
  return `<g>
    ${grain(16, .5)}
    <rect width="${W}" height="${H}" fill="${paper}"/>
    <g opacity=".9">${halftone}</g>
    <rect x="0" y="720" width="${W}" height="290" fill="${paper}" opacity=".94"/>
    <text x="600" y="960" text-anchor="middle" font-family="sans600" font-size="520" letter-spacing="-24" fill="${ink}">404</text>
    <text x="612" y="950" text-anchor="middle" font-family="sans600" font-size="520" letter-spacing="-24" fill="${red}" opacity=".28">404</text>
    <g stroke="${ink}" opacity=".55"><line x1="70" y1="142" x2="1130" y2="142"/></g>
    ${indexLabel('04 / AUTOMATION', 70, 122, ink, .7)}
    ${caption(1130, 122, 'WHATSAPP / BOT', ink, { op: .7, ls: 4, anchor: 'end', size: 22 })}
    <g transform="translate(70,1244)">
      <rect width="1060" height="1.2" fill="${ink}" opacity=".4"/>
      <text y="60" font-family="sansCond" font-size="34" letter-spacing="8" fill="${ink}">XANDY 404 BOT</text>
      <text y="126" font-family="serifItalic" font-size="58" fill="${red}">commands, answers, reminders.</text>
      <text y="190" font-family="sans400" font-size="25" letter-spacing="1.5" fill="${ink}" opacity=".62">Automation for the chat you already use · in development</text>
    </g>
    ${ticker(1428, ink, .3)}
    ${grainLayer(16, .18)}
  </g>`
}

export function experiments() {
  const paper = '#e8e5dc', ink = '#23251f', green = '#6a8068', clay = '#b07a55'
  const shapes = []
  const cells = [
    [0, 0, 'circle', ink], [1, 0, 'half', green], [2, 0, 'square', ink], [3, 0, 'arc', clay],
    [0, 1, 'arc', green], [1, 1, 'square', clay], [2, 1, 'circle', ink], [3, 1, 'half', ink],
    [0, 2, 'half', clay], [1, 2, 'circle', green], [2, 2, 'arc', ink], [3, 2, 'square', green],
    [0, 3, 'square', green], [1, 3, 'arc', ink], [2, 3, 'half', clay], [3, 3, 'circle', ink],
  ]
  cells.forEach(([cx, cy, type, col]) => {
    const x = 148 + cx * 226, y = 320 + cy * 210, s = 172
    const c = x + s / 2, m = y + s / 2
    if (type === 'circle') shapes.push(`<circle cx="${c}" cy="${m}" r="${s / 2}" fill="${col}" opacity=".92"/>`)
    if (type === 'half') shapes.push(`<path d="M${x} ${y + s} A ${s / 2} ${s / 2} 0 0 1 ${x + s} ${y + s} Z" fill="${col}" opacity=".92"/>`)
    if (type === 'arc') shapes.push(`<path d="M${x} ${y + s} A ${s} ${s} 0 0 1 ${x + s} ${y} " fill="none" stroke="${col}" stroke-width="18" opacity=".9"/>`)
    if (type === 'square') shapes.push(`<rect x="${x}" y="${y}" width="${s}" height="${s}" fill="none" stroke="${col}" stroke-width="10" opacity=".9"/>`)
  })
  return `<g>
    ${grain(21, .5)}
    <rect width="${W}" height="${H}" fill="${paper}"/>
    <g>${shapes.join('')}</g>
    <g stroke="${ink}" opacity=".55"><line x1="70" y1="142" x2="1130" y2="142"/></g>
    ${indexLabel('05 / LAB', 70, 122, ink, .66)}
    ${caption(1130, 122, 'WORK IN PROGRESS', ink, { op: .66, ls: 4, anchor: 'end', size: 22 })}
    <g transform="translate(70,1250)"><rect width="1060" height="1" fill="${ink}" opacity=".35"/></g>
    <text x="64" y="1402" font-family="serifItalic" font-size="124" fill="${ink}">Further</text>
    <text x="330" y="1402" font-family="serifItalic" font-size="124" fill="${green}">experiments</text>
    <g transform="translate(70,1430)">
      <text font-family="sansCond" font-size="24" letter-spacing="6" fill="${ink}" opacity=".6">WEBSITES · TOOLS · AI · A SPACE THAT KEEPS GROWING</text>
    </g>
    ${grainLayer(21, .16)}
  </g>`
}

export function drive() {
  const ink = '#161a19', amber = '#e0a54a', bone = '#ece6da'
  let path = ''
  const pts = []
  for (let i = 0; i <= 90; i++) {
    const t = i / 90
    const x = 120 + t * 960
    const y = 760 + Math.sin(t * Math.PI * 2.4) * 150 - Math.sin(t * Math.PI * 5.1) * 44
    pts.push(`${x.toFixed(1)} ${y.toFixed(1)}`)
  }
  path = `<polyline points="${pts.join(' ')}" fill="none" stroke="${amber}" stroke-width="3" stroke-dasharray="16 12" opacity=".95"/>`
  let speed = ''
  for (let i = 0; i < 14; i++) {
    speed += `<line x1="120" y1="${380 + i * 40}" x2="${210 + (i % 5) * 52}" y2="${380 + i * 40}" stroke="${bone}" opacity="${0.06 + (i % 4) * 0.035}" stroke-width="2"/>`
  }
  return `<g>
    ${grain(27, .5)}
    <rect width="${W}" height="${H}" fill="${ink}"/>
    <g stroke="${bone}" opacity=".08"><line x1="600" y1="0" x2="600" y2="1500"/><line x1="0" y1="760" x2="1200" y2="760"/></g>
    ${speed}
    ${path}
    <g transform="translate(600,760)">
      <circle r="250" fill="none" stroke="${bone}" stroke-opacity=".12" stroke-width="1"/>
      <circle r="185" fill="none" stroke="${bone}" stroke-opacity=".08" stroke-width="1"/>
      <circle r="96" fill="${amber}"/>
      <circle r="96" fill="none" stroke="${bone}" stroke-opacity=".4"/>
      <text y="18" text-anchor="middle" font-family="sans600" font-size="64" fill="${ink}">X</text>
    </g>
    <g transform="translate(70,1090)">
      <rect width="1060" height="1" fill="${bone}" opacity=".3"/>
      <text y="86" font-family="sans600" font-size="88" letter-spacing="-3" fill="${bone}">XANDY DRIVE</text>
      <text y="150" font-family="serifItalic" font-size="50" fill="${amber}">Your phone is the controller.</text>
      <text y="208" font-family="sans400" font-size="24" letter-spacing="1.6" fill="${bone}" opacity=".6">Two screens · WebRTC · no install</text>
    </g>
    <g stroke="${bone}" opacity=".3"><line x1="70" y1="142" x2="1130" y2="142"/></g>
    ${indexLabel('06 / EXPERIMENT', 70, 122, bone, .6)}
    ${caption(1130, 122, 'REAL-TIME WEB', bone, { op: .6, ls: 4, anchor: 'end', size: 22 })}
    ${ticker(1428, bone, .25)}
    ${grainLayer(27, .18)}
  </g>`
}

export function pine() {
  const paper = '#e9e5da', olive = '#5f6650', ink = '#26292a', clay = '#a9957c'
  let folds = ''
  for (let i = 0; i < 26; i++) {
    const x = 660 + i * 20
    folds += `<path d="M${x} 250 Q ${x - 60 + i * 2} ${700} ${x + 20} ${1180}" fill="none" stroke="${ink}" stroke-width="1" opacity="${0.06 + (i % 4) * 0.03}"/>`
  }
  return `<g>
    ${grain(31, .5)}
    <rect width="${W}" height="${H}" fill="${paper}"/>
    <rect x="720" y="0" width="480" height="${H}" fill="${clay}" opacity=".55"/>
    <g>${folds}</g>
    <path d="M690 250 Q 860 480 800 760 Q 750 1010 900 1240 L1120 1240 L1120 250 Z" fill="${olive}" opacity=".92"/>
    <path d="M690 250 Q 860 480 800 760 Q 750 1010 900 1240 L940 1240 Q 810 990 870 750 Q 925 490 760 250 Z" fill="${ink}" opacity=".2"/>
    <g stroke="${ink}" opacity=".55"><line x1="70" y1="142" x2="1130" y2="142"/></g>
    ${indexLabel('07 / CONCEPT', 70, 122, ink, .66)}
    ${caption(1130, 122, 'FASHION / COMMERCE', ink, { op: .66, ls: 4, anchor: 'end', size: 22 })}
    <text x="64" y="640" font-family="sans600" font-size="210" letter-spacing="-10" fill="${ink}">PINE</text>
    <text x="66" y="712" font-family="sansCond" font-size="30" letter-spacing="9" fill="${olive}">CLOTHINGS — STUDY</text>
    <text x="66" y="1360" font-family="serifItalic" font-size="72" fill="${ink}">Considered, quiet,</text>
    <text x="66" y="1442" font-family="serifItalic" font-size="72" fill="${ink}">everyday form.</text>
    <g transform="translate(70,1110)">
      <rect width="460" height="1" fill="${ink}" opacity=".4"/>
      <text y="44" font-family="sans400" font-size="24" letter-spacing="2" fill="${ink}" opacity=".62">A storefront concept — built as a study</text>
    </g>
    ${ticker(1468, ink, .25)}
    ${grainLayer(31, .16)}
  </g>`
}

export function roadster() {
  const fog = '#22262a', steel = '#c9cccd', red = '#c0442f', bone = '#e8e6df'
  let grid = ''
  for (let i = 0; i < 13; i++) grid += `<line x1="${i * 100}" y1="0" x2="${i * 100}" y2="1500" stroke="${bone}" stroke-opacity=".05"/>`
  for (let i = 0; i < 16; i++) grid += `<line x1="0" y1="${i * 100}" x2="1200" y2="${i * 100}" stroke="${bone}" stroke-opacity=".05"/>`
  // speed arcs
  let arcs = ''
  ;[210, 268, 326, 384, 442].forEach((r, i) => {
    const a0 = -215 + i * 3, a1 = 35 - i * 2
    const rad = (d) => d * Math.PI / 180
    const x0 = 600 + Math.cos(rad(a0)) * r, y0 = 640 + Math.sin(rad(a0)) * r
    const x1 = 600 + Math.cos(rad(a1)) * r, y1 = 640 + Math.sin(rad(a1)) * r
    arcs += `<path d="M${x0} ${y0} A ${r} ${r} 0 0 1 ${x1} ${y1}" fill="none" stroke="${i === 2 ? red : steel}" stroke-opacity="${i === 2 ? .85 : .28}" stroke-width="${i === 2 ? 2.5 : 1.2}"/>`
  })
  return `<g>
    ${grain(36, .5)}
    <rect width="${W}" height="${H}" fill="${fog}"/>
    ${grid}
    <g>${arcs}</g>
    <g transform="translate(600,640)">
      <circle r="168" fill="none" stroke="${bone}" stroke-opacity=".22"/>
      <circle r="150" fill="${fog}" stroke="${bone}" stroke-opacity=".12"/>
      <text y="-30" text-anchor="middle" font-family="sansCond" font-size="22" letter-spacing="6" fill="${red}">0 — 60</text>
      <text y="70" text-anchor="middle" font-family="sans600" font-size="118" letter-spacing="-6" fill="${bone}">1.1</text>
      <text y="112" text-anchor="middle" font-family="sans400" font-size="24" letter-spacing="4" fill="${bone}" opacity=".55">SECONDS</text>
    </g>
    <g stroke="${bone}" opacity=".3"><line x1="70" y1="142" x2="1130" y2="142"/></g>
    ${indexLabel('08 / CONCEPT', 70, 122, bone, .6)}
    ${caption(1130, 122, 'AUTOMOTIVE / SPEC', bone, { op: .6, ls: 4, anchor: 'end', size: 22 })}
    <text x="64" y="1250" font-family="sans600" font-size="92" letter-spacing="-4" fill="${bone}">ROADSTER</text>
    <text x="66" y="1322" font-family="sansCond" font-size="28" letter-spacing="8" fill="${steel}" opacity=".8">AN INDEPENDENT SPEC STUDY</text>
    <g transform="translate(70,1360)">
      <rect width="1060" height="1" fill="${bone}" opacity=".25"/>
      <text y="54" font-family="sans400" font-size="24" letter-spacing="2" fill="${bone}" opacity=".55">A fan-made concept, not affiliated with Tesla, Inc. Imagery is illustrative.</text>
    </g>
    ${ticker(1428, bone, .22)}
    ${grainLayer(36, .18)}
  </g>`
}

export function thissite() {
  const paper = '#ece8e1', ink = '#1b1d1b', green = '#5f7a66', ligne = '#b9a58a'
  return `<g>
    ${grain(41, .5)}
    <rect width="${W}" height="${H}" fill="${paper}"/>
    <g stroke="${ink}" opacity=".2">
      <rect x="70" y="190" width="1060" height="1060" fill="none"/>
      <line x1="70" y1="720" x2="1130" y2="720"/><line x1="600" y1="190" x2="600" y2="1250"/>
    </g>
    <g transform="translate(600,720)">
      <path d="M-150 -150 L150 150 M150 -150 L-150 150" stroke="${ink}" stroke-width="30" stroke-linecap="square"/>
      <path d="M-150 -150 L150 150 M150 -150 L-150 150" stroke="${green}" stroke-width="6" stroke-linecap="square" opacity=".9"/>
    </g>
    <circle cx="600" cy="720" r="330" fill="none" stroke="${ligne}" stroke-width="1" stroke-dasharray="2 8"/>
    <g stroke="${ink}" opacity=".55"><line x1="70" y1="142" x2="1130" y2="142"/></g>
    ${indexLabel('09 / THE SITE', 70, 122, ink, .66)}
    ${caption(1130, 122, 'OFFICIALXANDY.GITHUB.IO', ink, { op: .66, ls: 4, anchor: 'end', size: 22 })}
    <text x="64" y="1350" font-family="sans600" font-size="82" letter-spacing="-3" fill="${ink}">THIS WEBSITE</text>
    <text x="66" y="1412" font-family="sans400" font-size="25" letter-spacing="2" fill="${ink}" opacity=".55">Hand-built · React &amp; TypeScript · no template</text>
    ${grainLayer(41, .16)}
  </g>`
}

/* ---- editorial archive --------------------------------------------- */

export function emere() {
  const ink = '#131b19', bone = '#ece5d5', ember = '#c76b45', gold = '#c9a86a', moss = '#4d6455'
  let trees = ''
  for (let i = 0; i < 24; i++) {
    const x = 60 + i * 49
    const h = 210 + ((i * 37) % 190)
    trees += `<path d="M${x} ${1080} Q ${x + 8} ${1080 - h * .5} ${x + 4} ${1080 - h}" stroke="${ink}" stroke-opacity="${0.12 + (i % 3) * 0.05}" stroke-width="2" fill="none"/>`
    trees += `<path d="M${x + 4} ${1080 - h + 12} Q ${x - 22} ${1080 - h + 46} ${x + 4} ${1080 - h + 90} Q ${x + 30} ${1080 - h + 46} ${x + 4} ${1080 - h + 12} Z" fill="${ink}" opacity="${0.12 + (i % 4) * 0.04}"/>`
  }
  return `<g>
    ${grain(51, .5)}
    <rect width="${W}" height="${H}" fill="${ink}"/>
    <circle cx="600" cy="520" r="250" fill="${gold}" opacity=".18"/>
    <circle cx="600" cy="520" r="150" fill="${gold}" opacity=".9"/>
    <circle cx="600" cy="520" r="216" fill="none" stroke="${gold}" stroke-opacity=".35" stroke-dasharray="1 10"/>
    <g>${trees}</g>
    <path d="M0 1080 Q 300 1030 600 1062 Q 900 1094 1200 1050 L1200 1500 L0 1500 Z" fill="#0c1412"/>
    <g transform="translate(600,1100)">
      <circle cy="-160" r="30" fill="${bone}"/>
      <path d="M-56 0 Q -46 -128 0 -140 Q 46 -128 56 0 Z" fill="${bone}"/>
      <path d="M-56 0 Q -46 -128 0 -140 Q 46 -128 56 0 Z" fill="${moss}" opacity=".18"/>
      <path d="M-120 -40 Q -70 -96 -44 -150" stroke="${bone}" stroke-width="3" fill="none" opacity=".5"/>
      <path d="M120 -40 Q 70 -96 44 -150" stroke="${bone}" stroke-width="3" fill="none" opacity=".5"/>
    </g>
    <g stroke="${bone}" opacity=".3"><line x1="70" y1="142" x2="1130" y2="142"/></g>
    ${indexLabel('A / CHAPTER 03', 70, 122, bone, .6)}
    ${caption(1130, 122, 'EMERE · YORUBA', bone, { op: .6, ls: 4, anchor: 'end', size: 22 })}
    <text x="64" y="1338" font-family="serifItalic" font-size="120" fill="${bone}">Emere,</text>
    <text x="64" y="1442" font-family="serifItalic" font-size="120" fill="${ember}">child of two worlds.</text>
    ${grainLayer(51, .2)}
  </g>`
}

export function ozidi() {
  const sea = '#122024', bone = '#e9e2d1', gold = '#c9a86a', foam = '#8fa39b'
  let waves = ''
  for (let i = 0; i < 46; i++) {
    let d = `M-40 ${1040 + i * 9}`
    for (let k = 0; k <= 40; k++) {
      const x = -40 + k * 32
      d += ` Q ${x + 8} ${1040 + i * 9 - 5 - (i % 3)} ${x + 16} ${1040 + i * 9}`
    }
    waves += `<path d="${d}" fill="none" stroke="${bone}" stroke-opacity="${0.05 + (i % 5) * 0.028}" stroke-width="1.1"/>`
  }
  return `<g>
    ${grain(56, .5)}
    <rect width="${W}" height="${H}" fill="${sea}"/>
    <circle cx="600" cy="470" r="300" fill="${gold}" opacity=".14"/>
    <circle cx="600" cy="470" r="196" fill="none" stroke="${gold}" stroke-opacity=".4"/>
    <circle cx="600" cy="470" r="120" fill="${gold}"/>
    <g transform="translate(600,470)" stroke="${bone}" stroke-opacity=".55" fill="none">
      <circle r="256" stroke-dasharray="2 12"/><circle r="380" stroke-opacity=".2"/>
      ${[0, 60, 120, 180, 240, 300].map(a => `<line x1="0" y1="0" x2="${Math.cos(a * Math.PI / 180) * 380}" y2="${Math.sin(a * Math.PI / 180) * 380}" stroke-dasharray="3 9" stroke-opacity=".25"/>`).join('')}
    </g>
    ${waves}
    <path d="M0 1040 Q 300 1004 600 1030 Q 900 1056 1200 1020 L1200 1500 L0 1500 Z" fill="#0b1517"/>
    <g transform="translate(600,1040)" fill="${bone}">
      <ellipse rx="86" ry="12" opacity=".12"/>
      <path d="M-64 0 L64 0 L46 30 L-46 30 Z" fill="${gold}" opacity=".9"/>
      <path d="M0 0 L0 -330" stroke="${bone}" stroke-width="3" opacity=".55" fill="none"/>
      <path d="M0 -330 Q 90 -300 120 -230 Q 60 -246 0 -214 Z" fill="${bone}" opacity=".75"/>
      <path d="M0 -330 L0 -260" stroke="${bone}" stroke-width="2" opacity=".4"/>
    </g>
    <g stroke="${bone}" opacity=".3"><line x1="70" y1="142" x2="1130" y2="142"/></g>
    ${indexLabel('B / EPIC', 70, 122, bone, .6)}
    ${caption(1130, 122, 'OZIDI SAGA · IJAW', bone, { op: .6, ls: 4, anchor: 'end', size: 22 })}
    <text x="64" y="1328" font-family="serifItalic" font-size="118" fill="${bone}">The Ozidi</text>
    <text x="64" y="1432" font-family="serifItalic" font-size="118" fill="${gold}">Saga.</text>
    ${grainLayer(56, .2)}
  </g>`
}

export function sikan() {
  const night = '#201c17', bone = '#eee7d6', ochre = '#c08a4a', spot = '#8a6b3f', glow = '#3a2e1f'
  let spots = ''
  for (let i = 0; i < 90; i++) {
    const x = 60 + ((i * 137) % 1080), y = 220 + ((i * 271) % 900)
    const r = 3 + ((i * 53) % 16)
    const near = Math.hypot((x - 600) / 1.7, y - 780)
    if (near > 210) spots += `<circle cx="${x}" cy="${y}" r="${r}" fill="${spot}" opacity="${(0.28 + (i % 4) * 0.09).toFixed(2)}"/>`
  }
  return `<g>
    ${grain(61, .5)}
    <rect width="${W}" height="${H}" fill="${night}"/>
    <g>${spots}</g>
    <circle cx="600" cy="780" r="330" fill="${glow}" opacity=".85"/>
    <circle cx="600" cy="780" r="232" fill="none" stroke="${ochre}" stroke-opacity=".55"/>
    <circle cx="600" cy="780" r="150" fill="none" stroke="${ochre}" stroke-opacity=".35" stroke-dasharray="2 9"/>
    <path d="M470 780 A 130 130 0 0 1 730 780" fill="none" stroke="${bone}" stroke-width="3" stroke-opacity=".85"/>
    <line x1="470" y1="780" x2="730" y2="780" stroke="${bone}" stroke-width="3" stroke-opacity=".85"/>
    <g fill="${bone}" opacity=".9">
      <path d="M470 780 L470 742 L502 780 Z"/>
      <path d="M730 780 L730 742 L698 780 Z"/>
      <circle cx="588" cy="748" r="5"/><circle cx="612" cy="748" r="5"/>
      <circle cx="588" cy="812" r="5"/><circle cx="612" cy="812" r="5"/>
    </g>
    <g stroke="${bone}" stroke-opacity=".28" fill="none">
      <path d="M600 918 L600 1010"/><path d="M600 642 L600 552"/>
    </g>
    <g stroke="${bone}" opacity=".3"><line x1="70" y1="142" x2="1130" y2="142"/></g>
    ${indexLabel('C / LEGEND', 70, 122, bone, .6)}
    ${caption(1130, 122, 'SIKAN · EFIK', bone, { op: .6, ls: 4, anchor: 'end', size: 22 })}
    <text x="64" y="1330" font-family="serifItalic" font-size="112" fill="${bone}">Sikan and the</text>
    <text x="64" y="1436" font-family="serifItalic" font-size="112" fill="${ochre}">Leopard Voice.</text>
    ${grainLayer(61, .2)}
  </g>`
}

export function kintu() {
  const sky = '#dfd2c0', ink = '#2a2b26', green = '#5d7561', clay = '#c9a06f', bone = '#f0e8da'
  let clouds = ''
  for (let i = 0; i < 9; i++) {
    clouds += `<ellipse cx="${140 + ((i * 233) % 1000)}" cy="${300 + ((i * 157) % 380)}" rx="${180 + (i % 3) * 70}" ry="${34 + (i % 4) * 16}" fill="${ink}" opacity=".045"/>`
  }
  return `<g>
    ${grain(66, .5)}
    <rect width="${W}" height="${H}" fill="${sky}"/>
    <circle cx="600" cy="560" r="288" fill="${clay}" opacity=".55"/>
    <circle cx="600" cy="560" r="288" fill="none" stroke="${ink}" stroke-opacity=".22"/>
    ${clouds}
    <path d="M0 980 Q 240 850 480 950 Q 720 1050 960 900 Q 1090 830 1200 870 L1200 1500 L0 1500 Z" fill="${green}" opacity=".9"/>
    <path d="M0 1120 Q 320 1010 640 1120 Q 940 1220 1200 1080 L1200 1500 L0 1500 Z" fill="${ink}" opacity=".92"/>
    <g transform="translate(600,1000)" fill="${ink}">
      <circle cy="-140" r="26"/><path d="M-44 0 Q -36 -118 0 -128 Q 36 -118 44 0 Z"/>
    </g>
    <g stroke="${ink}" opacity=".3"><line x1="70" y1="142" x2="1130" y2="142"/></g>
    ${indexLabel('D / NEXT', 70, 122, ink, .6)}
    ${caption(1130, 122, 'KINTU · BUGANDA', ink, { op: .6, ls: 4, anchor: 'end', size: 22 })}
    <text x="64" y="1326" font-family="serifItalic" font-size="118" fill="${bone}">Kintu and</text>
    <text x="64" y="1434" font-family="serifItalic" font-size="118" fill="${clay}">Nambi.</text>
    ${grainLayer(66, .18)}
  </g>`
}

export function texture() {
  const paper = '#e9e4d9', ink = '#1f2420', green = '#6b8267'
  let lines = ''
  for (let i = 0; i < 34; i++) {
    let d = `M80 ${240 + i * 34}`
    for (let k = 0; k < 40; k++) {
      const x = 80 + k * 26
      d += ` Q ${x + 6} ${240 + i * 34 - 24 - Math.sin(k * .4 + i * .3) * 16} ${x + 13} ${240 + i * 34}`
    }
    lines += `<path d="${d}" fill="none" stroke="${ink}" stroke-opacity="${0.06 + (i % 5) * 0.025}" stroke-width="1"/>`
  }
  return `<g>
    ${grain(71, .5)}
    <rect width="${W}" height="${H}" fill="${paper}"/>
    ${lines}
    <g transform="translate(600,760)">
      <circle r="230" fill="${green}" opacity=".92"/>
      <circle r="230" fill="none" stroke="${paper}" stroke-opacity=".4"/>
      <circle r="160" fill="${paper}" opacity=".2"/>
      <circle r="96" fill="${ink}"/>
      <path d="M-330 0 L-260 0 M260 0 L330 0 M0 -330 L0 -260 M0 260 L0 330" stroke="${ink}" stroke-width="1.5" opacity=".5"/>
    </g>
    <g stroke="${ink}" opacity=".5"><line x1="70" y1="142" x2="1130" y2="142"/></g>
    ${indexLabel('E / STUDY', 70, 122, ink, .62)}
    ${caption(1130, 122, 'GENERATIVE TEXTURE', ink, { op: .62, ls: 4, anchor: 'end', size: 22 })}
    <text x="64" y="1330" font-family="serifItalic" font-size="112" fill="${ink}">Studies in</text>
    <text x="64" y="1438" font-family="serifItalic" font-size="112" fill="${green}">form and signal.</text>
    ${grainLayer(71, .16)}
  </g>`
}

export function voice() {
  const ink = '#1a1c1c', bone = '#e9e6de', rust = '#a8553a'
  let bars = ''
  for (let i = 0; i < 78; i++) {
    const x = 78 + i * 13.4
    const h = 26 + Math.abs(Math.sin(i * .31) * 250 + Math.sin(i * .93 + 2) * 90 + Math.sin(i * 2.1) * 26)
    const mid = 740
    bars += `<rect x="${x}" y="${mid - h / 2}" width="5" height="${h}" fill="${bone}" opacity="${(0.2 + h / 460).toFixed(2)}"/>`
  }
  return `<g>
    ${grain(76, .5)}
    <rect width="${W}" height="${H}" fill="${ink}"/>
    <circle cx="600" cy="740" r="380" fill="none" stroke="${bone}" stroke-opacity=".08"/>
    <circle cx="600" cy="740" r="280" fill="none" stroke="${bone}" stroke-opacity=".06"/>
    ${bars}
    <line x1="70" y1="740" x2="1130" y2="740" stroke="${rust}" stroke-width="1" opacity=".8"/>
    <g stroke="${bone}" opacity=".3"><line x1="70" y1="142" x2="1130" y2="142"/></g>
    ${indexLabel('F / SOUND', 70, 122, bone, .58)}
    ${caption(1130, 122, 'VOICE &amp; NARRATION', bone, { op: .58, ls: 4, anchor: 'end', size: 22 })}
    <text x="64" y="1264" font-family="serifItalic" font-size="118" fill="${bone}">A voice,</text>
    <text x="64" y="1372" font-family="serifItalic" font-size="118" fill="${rust}">carried.</text>
    <text x="66" y="1432" font-family="sans400" font-size="24" letter-spacing="2" fill="${bone}" opacity=".55">Narration studies for folklore episodes</text>
    ${grainLayer(76, .2)}
  </g>`
}

/* ---- og card -------------------------------------------------------- */

export function og() {
  const paper = '#e9e5ee', ink = '#1c1e1d', green = '#5f7a66'
  return `<g>
    ${grain(81, .5)}
    <rect width="1200" height="630" fill="${paper}"/>
    <g stroke="${ink}" opacity=".18"><line x1="80" y1="120" x2="1120" y2="120"/></g>
    <text x="80" y="96" font-family="sansCond" font-size="24" letter-spacing="7" fill="${ink}" opacity=".65">INDEPENDENT DIGITAL STUDIO · NIGERIA</text>
    <text x="80" y="330" font-family="sans600" font-size="132" letter-spacing="-6" fill="${ink}">OFFICIAL</text>
    <text x="80" y="470" font-family="serifItalic" font-size="168" letter-spacing="-2" fill="${green}">Xandy.</text>
    <text x="82" y="548" font-family="sans400" font-size="26" letter-spacing="1" fill="${ink}" opacity=".72">Creating, building and exploring beyond the ordinary.</text>
    <g transform="translate(960,315)">
      <circle r="150" fill="${ink}"/>
      <path d="M-62 -62 L62 62 M62 -62 L-62 62" stroke="${paper}" stroke-width="20" stroke-linecap="square"/>
      <circle r="196" fill="none" stroke="${green}" stroke-width="1.4" stroke-dasharray="3 9"/>
    </g>
    <text x="80" y="596" font-family="sansCond" font-size="21" letter-spacing="6" fill="${ink}" opacity=".5">FRANCIS CHINONSO IKEDINOBI · OFFICIALXANDY.GITHUB.IO</text>
    ${grainLayer(81, .16)}
  </g>`
}

export const ARTWORKS = {
  unical, xandycore, zand, xandy404, experiments, drive, pine, roadster, thissite,
  emere, ozidi, sikan, kintu, texture, voice, og,
}

export function svgDoc(inner, w = W, h = H) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <style>${FONT_CSS}</style>${inner}</svg>`
}
