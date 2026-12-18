// 간단한 그림(SVG 문자열). 2단계용 임시 그림이며, 화풍 작업 때 교체한다.
export const INK = '#3B2314';

export const FILLING_COLOR = { red: '#7A2E2E', cream: '#F6C453', pizza: '#E0533F' };
export const KIND_NAME = { red: '팥', cream: '슈크림', pizza: '피자' };

export function fish(color, { w = 64, h = 40, filling = null, smoke = false } = {}) {
  return `<svg viewBox="0 0 64 40" width="${w}" height="${h}" aria-hidden="true">
<path d="M5 20C9 6 33 3 46 14L59 6 57 20 59 34 46 26C33 37 9 34 5 20Z" fill="${color}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
<circle cx="15" cy="17" r="2.6" fill="${INK}"/>
${filling ? `<circle cx="30" cy="20" r="7" fill="${filling}" stroke="${INK}" stroke-width="2"/>` : '<path d="M24 14q4 6 0 12M31 13q4 7 0 14" stroke="#3B2314" stroke-width="2" fill="none" opacity=".45"/>'}
${smoke ? '<path d="M22 4q-6-6 0-10M34 4q-6-6 0-10" stroke="#ccc" stroke-width="3" fill="none" transform="translate(0 6)"/>' : ''}
</svg>`;
}

// 붕어빵 종류별 구운 색. 슈크림은 조금 더 노랗게, 피자는 붉게.
export const BAKED = { red: '#E9A23B', cream: '#F2BE4B', pizza: '#E58A3A' };

export function bag(size = 34) {
  return `<svg viewBox="0 0 40 48" width="${size}" height="${size * 1.2}" aria-hidden="true"><path d="M6 10h28l-2 34H8z" fill="#E8C690" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M6 10l4-6h20l4 6" fill="#D4AE72" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/></svg>`;
}

export function plate(size = 40) {
  return `<svg viewBox="0 0 48 32" width="${size}" height="${size * 0.67}" aria-hidden="true"><ellipse cx="24" cy="16" rx="21" ry="11" fill="#fff" stroke="${INK}" stroke-width="3"/><ellipse cx="24" cy="16" rx="12" ry="5" fill="none" stroke="#9FB7D6" stroke-width="2"/></svg>`;
}

const HATS = [
  { hat: '#9A6136', coat: '#4F7FC4', scarf: '#E0533F', ears: 'bear' },
  { hat: '#F28CB0', coat: '#7FB069', scarf: '#FFC933', ears: 'cat' },
  { hat: '#5B6CC4', coat: '#C46A4F', scarf: '#F3E4CF', ears: 'none' },
  { hat: '#E0533F', coat: '#6B4F8F', scarf: '#9FD3E8', ears: 'bear' },
  { hat: '#FFFFFF', coat: '#3E8C7A', scarf: '#E0533F', ears: 'rabbit' },
];

export function customer(variant, mood) {
  const v = HATS[variant % HATS.length];
  const ears = {
    bear: `<circle cx="56" cy="40" r="22" fill="${v.hat}" stroke="${INK}" stroke-width="4"/><circle cx="184" cy="40" r="22" fill="${v.hat}" stroke="${INK}" stroke-width="4"/>`,
    cat: `<path d="M44 70 50 10 96 40zM196 70 190 10 144 40z" fill="${v.hat}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`,
    rabbit: `<ellipse cx="88" cy="10" rx="14" ry="34" fill="${v.hat}" stroke="${INK}" stroke-width="4"/><ellipse cx="152" cy="10" rx="14" ry="34" fill="${v.hat}" stroke="${INK}" stroke-width="4"/>`,
    none: `<circle cx="120" cy="18" r="16" fill="${v.scarf}" stroke="${INK}" stroke-width="4"/>`,
  }[v.ears];
  const face = {
    happy: `<ellipse cx="92" cy="118" rx="12" ry="16" fill="${INK}"/><ellipse cx="148" cy="118" rx="12" ry="16" fill="${INK}"/><circle cx="96" cy="111" r="5" fill="#fff"/><circle cx="152" cy="111" r="5" fill="#fff"/><path d="M108 146q12 12 24 0" stroke="${INK}" stroke-width="4" fill="none" stroke-linecap="round"/>`,
    nervous: `<ellipse cx="92" cy="120" rx="11" ry="14" fill="${INK}"/><ellipse cx="148" cy="120" rx="11" ry="14" fill="${INK}"/><circle cx="95" cy="114" r="4" fill="#fff"/><circle cx="151" cy="114" r="4" fill="#fff"/><path d="M110 152h20" stroke="${INK}" stroke-width="4" stroke-linecap="round"/><path d="M190 96q6 10 0 16q-6-6 0-16" fill="#9FD3E8" stroke="${INK}" stroke-width="2"/>`,
    angry: `<path d="M76 98l28 10M164 98l-28 10" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><ellipse cx="92" cy="124" rx="10" ry="12" fill="${INK}"/><ellipse cx="148" cy="124" rx="10" ry="12" fill="${INK}"/><path d="M106 156q14-10 28 0" stroke="${INK}" stroke-width="4" fill="none" stroke-linecap="round"/>`,
  }[mood];
  return `<svg viewBox="0 0 240 250" width="200" height="208" aria-hidden="true">
<rect x="40" y="168" width="160" height="110" rx="46" fill="${v.coat}" stroke="${INK}" stroke-width="4"/>
<path d="M58 172q62 34 124 0v28q-62 30-124 0z" fill="${v.scarf}" stroke="${INK}" stroke-width="4"/>
<circle cx="120" cy="104" r="74" fill="#FFE1C9" stroke="${INK}" stroke-width="4"/>
${ears}
<path d="M46 92q6-70 74-70t74 70q-74-18-148 0z" fill="${v.hat}" stroke="${INK}" stroke-width="4"/>
<ellipse cx="74" cy="142" rx="12" ry="7" fill="#FF9C8C"/><ellipse cx="166" cy="142" rx="12" ry="7" fill="#FF9C8C"/>
${face}
</svg>`;
}

export function smallHead(variant) {
  const v = HATS[variant % HATS.length];
  return `<svg viewBox="0 0 80 90" width="56" height="63" aria-hidden="true"><rect x="14" y="58" width="52" height="40" rx="16" fill="${v.coat}" stroke="${INK}" stroke-width="3"/><circle cx="40" cy="38" r="26" fill="#FFE1C9" stroke="${INK}" stroke-width="3"/><path d="M14 34q2-26 26-26t26 26q-26-7-52 0z" fill="${v.hat}" stroke="${INK}" stroke-width="3"/><circle cx="32" cy="42" r="3.5" fill="${INK}"/><circle cx="48" cy="42" r="3.5" fill="${INK}"/></svg>`;
}

export function icon(name) {
  const s = `stroke="${INK}" stroke-width="3" stroke-linejoin="round"`;
  return {
    tub: `<svg viewBox="0 0 64 48" width="52" height="39" aria-hidden="true"><ellipse cx="32" cy="14" rx="26" ry="8" fill="#FFF2CC" ${s}/><path d="M6 14q2 28 26 28t26-28" fill="#fff" ${s}/></svg>`,
    kettle: `<svg viewBox="0 0 64 52" width="54" height="44" aria-hidden="true"><path d="M14 18h30l4 28H10z" fill="#C7D3DF" ${s}/><path d="M44 24l14-10" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><path d="M18 18q11-14 22 0" fill="none" ${s}/></svg>`,
    red: `<svg viewBox="0 0 64 48" width="52" height="39" aria-hidden="true"><ellipse cx="32" cy="14" rx="26" ry="8" fill="${FILLING_COLOR.red}" ${s}/><path d="M6 14q2 28 26 28t26-28" fill="#fff" ${s}/></svg>`,
    cream: `<svg viewBox="0 0 64 48" width="52" height="39" aria-hidden="true"><ellipse cx="32" cy="14" rx="26" ry="8" fill="${FILLING_COLOR.cream}" ${s}/><path d="M6 14q2 28 26 28t26-28" fill="#fff" ${s}/></svg>`,
    brush: `<svg viewBox="0 0 48 48" width="42" height="42" aria-hidden="true"><path d="M10 40 30 18" stroke="#B8864B" stroke-width="6" stroke-linecap="round"/><path d="M28 10h14v14l-8 4-10-10z" fill="#F7D24A" ${s}/></svg>`,
    hook: `<svg viewBox="0 0 48 48" width="42" height="42" aria-hidden="true"><path d="M24 4v28q0 10-10 10t-8-8" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/></svg>`,
    gas: `<svg viewBox="0 0 48 48" width="42" height="42" aria-hidden="true"><path d="M24 6q14 14 8 28q-4 8-8 8t-8-8q-6-14 8-28z" fill="#F06A3A" ${s}/><path d="M24 24q6 6 2 12q-2 2-4 0q-4-6 2-12z" fill="#FFD23F"/></svg>`,
  }[name];
}
