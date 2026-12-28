import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import sharp from 'sharp'
import opentype from 'opentype.js'

const font = opentype.parse(readFileSync('node_modules/@fontsource/noto-sans-kr/files/noto-sans-kr-korean-700-normal.woff').buffer)
const scenes = [
  ['방금 봤어?', 'Did you see that?', '별이 떨어졌어!', 'A star fell!', '#353472','#ef8895'],
  ['어디로 갔지?', 'Where did it go?', '저기 반짝여!', 'Over there!', '#124662','#55c4bf'],
  ['찾았다!', 'Found it!', '집에 같이 가자.', "Let's go home.", '#754476','#ffad73']
]
const pages = {}
mkdirSync('public/demo', { recursive:true })
for (const [i, [a,b,c,d,sky,glow]] of scenes.entries()) {
  const id = String(i+1)
  const bubbles = pages[id] = [
    {id:'a',source:a,target:b,x:70,y:90,width:400,height:130},
    {id:'b',source:c,target:d,x:316,y:970,width:420,height:130}
  ]
  const balloons = bubbles.map(({source,x,y,width},j) => {
    if ([...source].some(ch => !font.charToGlyphIndex(ch))) throw Error(source)
    const text = font.getPath(source,(width-font.getAdvanceWidth(source,42))/2,80,42)
    return `<g transform="translate(${x} ${y})">
      <rect x="-28" y="-32" width="${width+56}" height="194" rx="74" fill="white" stroke="#191535" stroke-width="8"/>
      <path d="${j?'M115 -27L64 -104L176 -27':'M170 157L205 236L230 157'}" fill="white" stroke="#191535" stroke-width="8"/>
      <path d="M100 ${j?-27:157}h150" stroke="white" stroke-width="12"/>
      ${text.toSVG({flipY:false})}</g>`
  }).join('')
  const stars = Array.from({length:90},(_,n)=>`<circle cx="${n*137%800}" cy="${n*n*47%910}" r="${n%4+1}" fill="#fff3b0"/>`).join('')
  const city = Array.from({length:18},(_,n)=>`<g transform="translate(${n*46} ${840-n*91%163})"><rect width="49" height="600" fill="#29204c"/><path stroke="#ffcc83" stroke-dasharray="12 17" stroke-width="9" d="M14 20v150M32 32v85"/></g>`).join('')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1200">
    <defs>
      <linearGradient id="sky" x2="0" y2="1"><stop stop-color="${sky}"/><stop offset=".75" stop-color="${glow}"/></linearGradient>
      <radialGradient id="halo"><stop stop-color="#fff6ac"/><stop offset="1" stop-color="#ffdc66" stop-opacity="0"/></radialGradient>
    </defs>
    <rect width="800" height="1200" fill="url(#sky)"/>${stars}
    <path fill="#ffeac2" d="M680 63a89 89 0 1 0 55 149Q600 212 680 63"/>
    ${city}
    <g transform="translate(${[300,490,364][i]} 675) rotate(${[-9,12,0][i]}) scale(${i===1?-1:1} 1)" stroke="#191535" stroke-linejoin="round" stroke-width="11" fill="#fff1d8">
      <path d="M-119 102Q-199 289 -135 478H127Q173 274 101 95Z"/>
      <path fill="#f04d51" d="M-92 106Q-265 72 -423 164L-340 185L-390 234Q-191 160 -92 190Z"/>
      <path d="M-190 -81L-155 -240L-36 -148Q24 -165 83 -147L193 -228L204 -52C279 171 -275 213 -190 -81Z"/>
      <path fill="#ff9b83" stroke="none" d="M-152 -108L-137 -183L-85 -138ZM125 -127L168 -172L171 -96Z"/>
      <path stroke="#ffa047" stroke-width="24" d="M-34 -142l10 50M3 -149l9 52M42 -144l7 47"/>
      <g fill="#191535"><ellipse cx="-46" cy="-25" rx="15" ry="28"/><ellipse cx="118" cy="-25" rx="15" ry="28"/></g>
      <path fill="none" stroke-linecap="round" d="M14 12q14 23 29 0q15 23 29 0M-125 2l-105 -17M-121 27l-99 17M174 0l78 -24M172 26l77 8"/>
      <path stroke="#ff9182" stroke-width="18" d="M-96 14h38M116 14h34"/>
      <path fill="#f04d51" d="M-133 86Q-5 144 143 87L155 146Q-15 219 -147 147Z"/>
      <path d="M85 245q117 -159 142 -85t-111 147"/>
    </g>
    <g transform="translate(${[589,165,552][i]} ${[386,548,758][i]})">
      <circle r="200" fill="url(#halo)"/>
      <path d="M0 -82L23 -26L81 -15L37 22L50 79L0 47L-50 79L-37 22L-81 -15L-23 -26Z" fill="#ffda4a" stroke="#fffad2" stroke-width="10"/>
    </g>${balloons}</svg>`
  await sharp(Buffer.from(svg)).png().toFile(`public/demo/${id}.png`)
}
writeFileSync('src/features/analyze-page/api/pages.json', JSON.stringify(pages,null,2)+'\n')
