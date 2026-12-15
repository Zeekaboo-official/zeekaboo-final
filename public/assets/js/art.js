/* Zeekaboo sticker-style toy illustrations */
(function(){
const C = {pink:'#F7457A',gold:'#FFB81C',teal:'#22BDB5',ink:'#2A1650',sky:'#5AB4F0',mint:'#7CCB8F',lav:'#9B7BE0'};
const TINT = {pink:'#FFD3E0',gold:'#FFE6A3',teal:'#C2EEEA',ink:'#E2D8F7',sky:'#CDE6FB',mint:'#D0EFD6',lav:'#E2D8F7'};
const DARK = {pink:'#D62D60',gold:'#E39A00',teal:'#149A93',ink:'#1A0C36',sky:'#2F86CF',mint:'#4FA765',lav:'#7254C4'};
const art = (t,c) => {
  const k=C[c]||C.pink, kd=DARK[c]||DARK.pink, d=C.ink, w='#fff', pl='#FFB3C8';
  const eyes=(x1,x2,y,r=7)=>`<circle cx="${x1}" cy="${y}" r="${r}" fill="${d}"/><circle cx="${x2}" cy="${y}" r="${r}" fill="${d}"/><circle cx="${x1+2.5}" cy="${y-2.5}" r="${r*.38}" fill="${w}"/><circle cx="${x2+2.5}" cy="${y-2.5}" r="${r*.38}" fill="${w}"/>`;
  const smile=(x,y,s=10)=>`<path d="M${x-s} ${y} q${s} ${s*.9} ${s*2} 0" fill="none" stroke="${d}" stroke-width="4.5" stroke-linecap="round"/>`;
  const cheeks=(x1,x2,y,r=7)=>`<circle cx="${x1}" cy="${y}" r="${r}" fill="${pl}" opacity=".85"/><circle cx="${x2}" cy="${y}" r="${r}" fill="${pl}" opacity=".85"/>`;
  const shine=(x,y,rx=10,ry=6,rot=-30)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${w}" opacity=".55" transform="rotate(${rot} ${x} ${y})"/>`;
  const A = {
    bear:{b:`<circle cx="60" cy="56" r="22" fill="${k}"/><circle cx="140" cy="56" r="22" fill="${k}"/><ellipse cx="100" cy="152" rx="54" ry="38" fill="${k}"/><circle cx="100" cy="96" r="50" fill="${k}"/>`,
      x:`<circle cx="60" cy="56" r="10" fill="${pl}"/><circle cx="140" cy="56" r="10" fill="${pl}"/><ellipse cx="100" cy="158" rx="26" ry="20" fill="${w}" opacity=".45"/><ellipse cx="100" cy="114" rx="22" ry="17" fill="${w}"/><ellipse cx="100" cy="107" rx="8" ry="6" fill="${d}"/>${smile(100,116,7)}${eyes(80,120,90)}${cheeks(68,132,110)}${shine(76,66)}`},
    bunny:{b:`<ellipse cx="78" cy="48" rx="16" ry="40" fill="${k}"/><ellipse cx="122" cy="48" rx="16" ry="40" fill="${k}"/><ellipse cx="100" cy="152" rx="50" ry="36" fill="${k}"/><circle cx="100" cy="104" r="46" fill="${k}"/>`,
      x:`<ellipse cx="78" cy="50" rx="7" ry="27" fill="${pl}"/><ellipse cx="122" cy="50" rx="7" ry="27" fill="${pl}"/>${eyes(82,118,98)}<path d="M94 112 q6 6 12 0 q-6-5-12 0z" fill="${C.pink}"/>${smile(100,120,6)}${cheeks(70,130,116)}${shine(80,78)}`},
    rattle:{b:`<rect x="91" y="104" width="18" height="70" rx="9" fill="${kd}"/><circle cx="100" cy="178" r="15" fill="${C.teal}"/><circle cx="100" cy="70" r="48" fill="${k}"/>`,
      x:`<circle cx="100" cy="70" r="34" fill="${w}" opacity=".35"/>${eyes(84,116,64,6)}${smile(100,82,9)}${cheeks(74,126,80,6)}${shine(76,42)}<circle cx="100" cy="178" r="6" fill="${w}" opacity=".6"/>`},
    blocks:{b:`<rect x="24" y="104" width="70" height="70" rx="12" fill="${C.pink}"/><rect x="106" y="104" width="70" height="70" rx="12" fill="${C.gold}"/><rect x="65" y="30" width="70" height="70" rx="12" fill="${C.teal}"/>`,
      x:`<rect x="32" y="110" width="26" height="8" rx="4" fill="${w}" opacity=".5"/><rect x="114" y="110" width="26" height="8" rx="4" fill="${w}" opacity=".5"/><rect x="73" y="36" width="26" height="8" rx="4" fill="${w}" opacity=".5"/><text x="59" y="155" font-family="Quicksand,sans-serif" font-weight="700" font-size="44" fill="${w}" text-anchor="middle">A</text><text x="141" y="155" font-family="Quicksand,sans-serif" font-weight="700" font-size="44" fill="${d}" text-anchor="middle">B</text><text x="100" y="81" font-family="Quicksand,sans-serif" font-weight="700" font-size="44" fill="${w}" text-anchor="middle">C</text>`},
    car:{b:`<path d="M24 124 q0-24 24-24 h22 l22-30 h44 l24 30 h10 q26 0 26 24 v20 H24z" fill="${k}"/><circle cx="64" cy="146" r="21" fill="${d}"/><circle cx="144" cy="146" r="21" fill="${d}"/>`,
      x:`<path d="M98 78 h32 l18 22 h-50z" fill="${w}"/>${eyes(114,134,90,5)}<rect x="30" y="118" width="164" height="8" fill="${kd}" opacity=".5"/><circle cx="64" cy="146" r="8" fill="${w}"/><circle cx="144" cy="146" r="8" fill="${w}"/><rect x="168" y="106" width="14" height="10" rx="4" fill="${C.gold}"/>${shine(58,108,12,5,-10)}`},
    robot:{b:`<rect x="95" y="18" width="10" height="26" rx="5" fill="${d}"/><circle cx="100" cy="16" r="10" fill="${C.pink}"/><rect x="34" y="116" width="22" height="44" rx="11" fill="${k}"/><rect x="144" y="116" width="22" height="44" rx="11" fill="${k}"/><rect x="60" y="110" width="80" height="62" rx="16" fill="${C.ink}"/><rect x="52" y="38" width="96" height="70" rx="20" fill="${k}"/>`,
      x:`<rect x="64" y="52" width="72" height="42" rx="14" fill="${w}"/>${eyes(84,116,72,8)}<rect x="88" y="84" width="24" height="5" rx="2.5" fill="${d}"/><circle cx="100" cy="140" r="11" fill="${C.gold}"/><circle cx="78" cy="128" r="4" fill="${C.pink}"/><circle cx="122" cy="128" r="4" fill="${C.teal}"/>${shine(66,46,10,5,-20)}`},
    pot:{b:`<rect x="10" y="98" width="34" height="16" rx="8" fill="${d}"/><rect x="156" y="98" width="34" height="16" rx="8" fill="${d}"/><rect x="36" y="84" width="128" height="80" rx="24" fill="${k}"/><rect x="88" y="54" width="24" height="20" rx="10" fill="${d}"/><rect x="28" y="70" width="144" height="20" rx="10" fill="${kd}"/>`,
      x:`${eyes(84,116,118,7)}${smile(100,134,9)}${cheeks(64,136,132,7)}${shine(56,104,12,6,-20)}<path d="M80 46 q-8-10 0-20 M100 42 q-8-10 0-20 M120 46 q-8-10 0-20" fill="none" stroke="${C.teal}" stroke-width="4" stroke-linecap="round" opacity=".8"/>`},
    kit:{b:`<rect x="72" y="42" width="56" height="40" rx="14" fill="${d}"/><rect x="30" y="66" width="140" height="102" rx="20" fill="${k}"/>`,
      x:`<rect x="84" y="54" width="32" height="20" rx="8" fill="${C.lav}" opacity=".5"/><rect x="90" y="90" width="20" height="56" rx="4" fill="${w}"/><rect x="72" y="108" width="56" height="20" rx="4" fill="${w}"/><rect x="30" y="80" width="140" height="8" fill="${kd}" opacity=".5"/>${shine(48,96,10,6,-30)}`},
    puzzle:{b:`<path d="M38 58 h40 a16 16 0 1 1 28 0 h40 v40 a16 16 0 1 0 0 28 v42 H38z" fill="${k}"/>`,
      x:`${eyes(76,112,104,7)}${smile(94,124,10)}${cheeks(60,128,120,6)}${shine(56,74,12,6,-30)}`},
    dice:{b:`<rect x="30" y="42" width="84" height="84" rx="18" fill="${k}" transform="rotate(-10 72 84)"/><rect x="94" y="84" width="78" height="78" rx="18" fill="${C.teal}" transform="rotate(12 133 123)"/>`,
      x:`<g fill="${w}"><circle cx="56" cy="68" r="8"/><circle cx="74" cy="86" r="8"/><circle cx="92" cy="104" r="8"/><circle cx="118" cy="108" r="8"/><circle cx="150" cy="116" r="8"/><circle cx="124" cy="140" r="8"/><circle cx="146" cy="146" r="8"/></g>`},
    duck:{b:`<path d="M154 82 l32 6 -32 14z" fill="${C.pink}"/><ellipse cx="96" cy="134" rx="66" ry="40" fill="${k}"/><circle cx="128" cy="78" r="34" fill="${k}"/>`,
      x:`<path d="M58 124 q24 26 54 4 q-18-18-54-4z" fill="${kd}" opacity=".45"/>${eyes(124,146,70,6)}${cheeks(114,152,90,6)}${shine(110,58,10,6,-30)}<path d="M20 182 q15-10 30 0 t30 0 t30 0 t30 0 t30 0" fill="none" stroke="${C.teal}" stroke-width="5" stroke-linecap="round"/>`},
    train:{b:`<rect x="24" y="44" width="18" height="40" rx="7" fill="${d}"/><rect x="16" y="88" width="80" height="54" rx="12" fill="${k}"/><rect x="44" y="58" width="44" height="36" rx="8" fill="${k}"/><rect x="104" y="92" width="80" height="50" rx="12" fill="${C.pink}"/><circle cx="38" cy="150" r="13" fill="${d}"/><circle cx="76" cy="150" r="13" fill="${d}"/><circle cx="124" cy="150" r="13" fill="${d}"/><circle cx="164" cy="150" r="13" fill="${d}"/>`,
      x:`<rect x="52" y="66" width="28" height="20" rx="5" fill="${w}"/>${eyes(30,58,112,5)}${smile(44,124,7)}<rect x="116" y="102" width="22" height="18" rx="4" fill="${w}" opacity=".8"/><rect x="150" y="102" width="22" height="18" rx="4" fill="${w}" opacity=".8"/><circle cx="34" cy="34" r="9" fill="${w}"/><circle cx="48" cy="22" r="7" fill="${w}" opacity=".8"/><circle cx="60" cy="14" r="5" fill="${w}" opacity=".6"/>`},
    scooter:{b:`<rect x="124" y="36" width="14" height="112" rx="7" fill="${k}" transform="rotate(-8 131 92)"/><rect x="104" y="26" width="56" height="16" rx="8" fill="${C.pink}"/><rect x="36" y="134" width="116" height="18" rx="9" fill="${d}"/><circle cx="52" cy="162" r="17" fill="${k}"/><circle cx="148" cy="162" r="17" fill="${k}"/>`,
      x:`<circle cx="52" cy="162" r="6" fill="${w}"/><circle cx="148" cy="162" r="6" fill="${w}"/><rect x="50" y="139" width="80" height="5" rx="2.5" fill="${C.gold}"/>${shine(126,60,4,10,-8)}`},
    ball:{b:`<circle cx="100" cy="100" r="68" fill="${k}"/>`,
      x:`<path d="M34 86 q66 30 132 0" fill="none" stroke="${w}" stroke-width="13"/><path d="M38 128 q62 26 124 0" fill="none" stroke="${C.gold}" stroke-width="13"/>${shine(70,58,16,9,-35)}`},
    gift:{b:`<ellipse cx="78" cy="52" rx="24" ry="16" fill="${C.gold}" transform="rotate(-20 78 52)"/><ellipse cx="122" cy="52" rx="24" ry="16" fill="${C.gold}" transform="rotate(20 122 52)"/><rect x="40" y="92" width="120" height="84" rx="14" fill="${k}"/><rect x="30" y="64" width="140" height="34" rx="10" fill="${kd}"/>`,
      x:`<rect x="90" y="64" width="20" height="112" fill="${C.gold}"/><circle cx="100" cy="64" r="12" fill="${C.gold}"/>${eyes(70,130,128,7)}${smile(100,146,9)}${cheeks(58,142,144,6)}${shine(54,108,10,6,-30)}`},
    crayons:{b:`<g transform="rotate(-8 100 110)"><path d="M38 70 l13-28 13 28z" fill="${C.pink}"/><rect x="38" y="70" width="26" height="96" rx="5" fill="${C.pink}"/><path d="M72 60 l13-28 13 28z" fill="${C.gold}"/><rect x="72" y="60" width="26" height="106" rx="5" fill="${C.gold}"/><path d="M106 70 l13-28 13 28z" fill="${C.teal}"/><rect x="106" y="70" width="26" height="96" rx="5" fill="${C.teal}"/><path d="M140 80 l13-28 13 28z" fill="${C.lav}"/><rect x="140" y="80" width="26" height="86" rx="5" fill="${C.lav}"/></g>`,
      x:`<g transform="rotate(-8 100 110)" fill="${w}" opacity=".7"><rect x="38" y="118" width="26" height="12"/><rect x="72" y="118" width="26" height="12"/><rect x="106" y="118" width="26" height="12"/><rect x="140" y="118" width="26" height="12"/></g>`}
  };
  const a = A[t]; if (!a) return '';
  return `<svg viewBox="0 0 200 200" width="100%" height="100%" aria-hidden="true"><ellipse cx="104" cy="188" rx="66" ry="8" fill="${d}" opacity=".1"/><g class="zsh" transform="translate(5 7)">${a.b}</g><g class="zol">${a.b}</g>${a.x}</svg>`;
};


const onC = c => ['gold','mint','sky'].includes(c) ? C.ink : '#fff';
const ARTS = ['bear','bunny','rattle','blocks','car','robot','pot','kit','puzzle','dice','duck','train','scooter','ball','gift','crayons'];
const COLORS = ['pink','gold','teal','sky','mint','lav'];
window.ZK = {C, TINT, DARK, art, onC, ARTS, COLORS};
})();
