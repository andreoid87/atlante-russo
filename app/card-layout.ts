import type {Card} from './seed';
export const cardSizes={small:{width:208,label:'Piccola'},medium:{width:280,label:'Media · orizzontale'},large:{width:320,label:'Grande'}} as const;
export type CardSize=keyof typeof cardSizes;

export function cardLayout(card:Card){
 const prompt=card.title.split(' · ')[0].trim();
 const rule=/^(Чей\?|Genitivo|Accusativo|I casi|Il mio russo)/i.test(prompt);
 const automatic:CardSize=rule||prompt.length>45?'large':!/[\s]/.test(prompt)&&prompt.length<=14?'small':'medium';
 const size=card.size&&card.size in cardSizes?card.size:automatic;
 // First-render fallback. The board uses actual measured bounds after layout.
 const base=cardSizes[size];
 const titleLines=prompt.length>(size==='small'?14:size==='medium'?22:25)?2:1;
 const height=24+titleLines*(size==='small'?27:size==='large'?32:29)+20+8+(card.translation?36:0);
 return {size,width:base.width,height};
}

export function edgePath(a:Card,b:Card,bounds?:Record<string,{width:number;height:number}>){
 const source=bounds?.[a.id]??cardLayout(a),target=bounds?.[b.id]??cardLayout(b);
 const ax=a.x+source.width/2,ay=a.y+source.height,bx=b.x+target.width/2,by=b.y;
 return `M${ax},${ay} C${ax},${ay+40} ${bx},${by-50} ${bx},${by}`;
}
