import {icon} from './icons.js'
export const colors=['#008869','#675cd8','#e87b31','#1972c4','#c4587c','#886343','#397e96','#7b9232','#a646b3']
const stops=[[534,86],[138,123],[455,293],[113,294],[610,225],[327,72],[239,245],[594,338],[58,207]]
const origin=[324,188]
const lines=[
 'M324 188L363 174 392 200 456 176 440 133 541 100 534 86',
 'M324 188L308 146 270 158 250 103 149 139 138 123',
 'M324 188L343 237 398 217 424 246 448 239 466 284 455 293'
]
function streets(){
 let result=''
 for(let y=-5;y<11;y++)for(let x=-5;x<14;x++){
 const n=Math.abs(x*3+y*11)%7
 const w=67,h=45,X=x*74,Y=y*51
 const park=n===2&&x%2===0
 result+='<g transform="translate('+X+' '+Y+')"><rect width="67" height="45" fill="'+(park?'#c4dfb7':'#eae8de')+'" rx="4"/>'
 if(!park)for(let i=0;i<4;i++)for(let j=0;j<2;j++){
 const width=9+(n+i*3+j)%6
 result+='<rect x="'+(3+i*16)+'" y="'+(3+j*21)+'" width="'+width+'" height="'+(12+(n+i)%7)+'" fill="#dfdfd3" rx="1"/>'
 }
 result+='</g>'
 }
 return result
}
const city=streets()
const road='M-20 335L156 270 246 232 324 188 350 115 441 84 568 43 728 -12 M-10 111L132 169 292 119 420 250 500 300 724 338 M32 -22L111 98 179 242 235 420 M-20 201L146 149 254 109 415 53 585 -6 M276 -22L343 168 390 216 458 408 M-40 380L213 295 343 237 556 166 700 118'
const river='M700 -20C571 34 605 120 523 152S493 252 550 281S595 361 497 420'
let zoom=1
export function renderMap(rows){
 const el=document.querySelector('#map')
 const path=(d,c,w)=>'<path d="'+d+'" stroke="'+c+'" stroke-width="'+w+'" fill="none" stroke-linejoin="round" stroke-linecap="round"/>'
 const pins=rows.map(r=>{
  const [x,y]=stops[r.i],c=r.count?colors[r.i]:'#81908d'
  const d=lines[r.i]||'M324 188L'+((324+x)/2)+' '+(y>188?235:146)+' '+x+' '+y
  return {x,y,route:r.count?path(d,'#fff',8)+path(d,c,4.5):'',pin:`<g transform="translate(${x} ${y})" filter="url(#shade)"><circle r="16" fill="${c}" stroke="white" stroke-width="3"/><text y="5" text-anchor="middle" fill="white" font-weight="800" font-size="14">${r.i+1}</text><rect x="-41" y="-50" width="82" height="27" rx="8" fill="white"/><text y="-32" text-anchor="middle" font-weight="800" fill="#20352f" font-size="13">${r.count} meals</text></g>`}
 })
 el.innerHTML=`<svg aria-hidden=true id=city viewBox="0 0 680 375" preserveAspectRatio="xMidYMid meet"><defs><filter id="shade" x="-50%" y="-100%" width="200%" height="300%"><feDropShadow dx="0" dy="2" stdDeviation="3" flood-opacity=".21"/></filter></defs>
 <rect x="-300" y="-200" width="1300" height="900" fill="#fdfdf7"/><g transform="rotate(-19 320 160)">${city}</g>
 <path fill="#bfdcb3" d="M-30 12L64 -12 101 69 31 96 -18 79Z M187 334L282 302 317 402 208 415Z M348 25L432 -9 456 42 365 73Z M620 131L720 98 719 199 657 224Z"/>
 ${path(road,'#dcdace',13)+path(road,'#fffefa',10)+path(river,'#aed2b5',48)+path(river,'#9bd5ec',38)+path('M425 207L605 145 M455 111L663 46 M459 294L685 333','#fffefa',10)}
 <g font-size="12" letter-spacing="2" fill="#77847f" font-weight="700"><text x="183" y="51">NORTH END</text><text x="43" y="210">WEST PARK</text><text x="268" y="330">MIDTOWN</text><text x="549" y="266">RIVERSIDE</text></g>
 ${pins.map(p=>p.route).join('')}${pins.map(p=>p.pin).join('')}
 <g transform="translate(${origin})" filter="url(#shade)"><circle r="26" fill="#173731" stroke="#fff" stroke-width="3"/><g transform="translate(-12 -12) scale(1.333)" color="white">${icon('hotel')}</g><rect x="-36" y="33" width="72" height="25" rx="7" fill="#173731"/><text text-anchor="middle" fill="#fff" y="50" font-size="13" font-weight="700">Pickup</text></g></svg>
 <div class=zoom><button aria-label="Zoom in">${icon('plus')}</button><button aria-label="Zoom out">${icon('minus')}</button></div>`
 const update=()=>el.querySelector('#city').style.transform='scale('+zoom+')'
 el.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{zoom=Math.max(1,Math.min(2,zoom+(i?-.25:.25)));update()})
 update()
}
