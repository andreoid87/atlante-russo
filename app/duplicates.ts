import type {Notebook,MapData,Card} from './seed';
import {cardLayout} from './card-layout';
import {WORLD} from './canvas-domain';
type Rect={x:number;y:number;width:number;height:number};
const rect=(n:Card):Rect=>({x:n.x,y:n.y,...cardLayout(n)});
const overlaps=(a:Rect,b:Rect)=>a.x<b.x+b.width+16&&a.x+a.width+16>b.x&&a.y<b.y+b.height+16&&a.y+a.height+16>b.y;
function freePosition(map:MapData,box:Rect,container:Rect={x:0,y:0,...WORLD},ignoredSection?:string):{x:number;y:number}|undefined{
 const obstacles:Rect[]=[...map.nodes.map(rect),...(map.sections??[]).filter(s=>s.id!==ignoredSection)];
 const fits=(x:number,y:number)=>x>=container.x&&y>=container.y&&x+box.width<=container.x+container.width&&y+box.height<=container.y+container.height&&obstacles.every(o=>!overlaps({...box,x,y},o));
 const candidates=[[box.x+box.width+32,box.y],[box.x,box.y+box.height+32],[box.x-box.width-32,box.y],[box.x,box.y-box.height-32]];
 for(const [x,y] of candidates)if(fits(x,y))return {x,y};
 for(let y=container.y;y+box.height<=container.y+container.height;y+=32)for(let x=container.x;x+box.width<=container.x+container.width;x+=32)if(fits(x,y))return {x,y};
 return undefined;
}
function copyName(name:string,names:string[]){
 const base=name.replace(/\s+\(copia(?: \d+)?\)$/i,'').trim(),used=new Set(names.map(n=>n.toLocaleLowerCase('it')));
 for(let i=1;;i++){const suffix=i===1?' (copia)':` (copia ${i})`,candidate=base.slice(0,120-suffix.length)+suffix;if(!used.has(candidate.toLocaleLowerCase('it')))return candidate}
}
function requireId(id:string,ids:string[]){if(!id||ids.includes(id))throw Error('Questo ID è già presente. La copia non è stata creata.');}
export function duplicateCard(map:MapData,sourceId:string,newId=crypto.randomUUID()){
 const source=map.nodes.find(n=>n.id===sourceId);if(!source)throw Error('Carta non trovata.');requireId(newId,map.nodes.map(n=>n.id));if(map.nodes.length>=999)throw Error('Numero massimo di carte raggiunto.');
 const box=rect(source),section=map.sections?.find(s=>s.id===source.sectionId);
 let position=section?freePosition(map,box,{x:section.x+12,y:section.y+44,width:section.width-24,height:section.height-56},section.id):undefined;
 const inside=!!position;if(!position)position=freePosition(map,box);if(!position)throw Error('Spazio insufficiente per la copia. Libera una zona della lavagna.');
 const copy:Card={...structuredClone(source),id:newId,...position};if(!inside)delete copy.sectionId;
 map.nodes.push(copy);return copy;
}
export function duplicateSection(map:MapData,sourceId:string,newId=crypto.randomUUID()){
 const source=map.sections?.find(s=>s.id===sourceId);if(!source)throw Error('Sezione non trovata.');requireId(newId,(map.sections??[]).map(s=>s.id));if((map.sections?.length??0)>=100)throw Error('Numero massimo di sezioni raggiunto.');
 const members=map.nodes.filter(n=>n.sectionId===sourceId),memberIds=new Set(members.map(n=>n.id)),edges=map.edges.filter(e=>memberIds.has(e.from)&&memberIds.has(e.to));
 if(map.nodes.length+members.length>999||map.edges.length+edges.length>3000)throw Error('Questa copia supera il limite della mappa.');
 const x=Math.min(source.x,...members.map(n=>n.x)),y=Math.min(source.y,...members.map(n=>n.y));
 const box={x,y,width:Math.max(source.x+source.width,...members.map(n=>n.x+cardLayout(n).width))-x,height:Math.max(source.y+source.height,...members.map(n=>n.y+cardLayout(n).height))-y};
 const position=freePosition(map,box);if(!position)throw Error('Spazio insufficiente per la sezione duplicata. Libera una zona della lavagna.');
 const dx=position.x-x,dy=position.y-y,ids=new Map(members.map(n=>[n.id,crypto.randomUUID()]));
 const section={...structuredClone(source),id:newId,title:copyName(source.title,(map.sections??[]).map(s=>s.title)),x:source.x+dx,y:source.y+dy};
 const nodes=members.map(n=>({...structuredClone(n),id:ids.get(n.id)!,sectionId:newId,x:n.x+dx,y:n.y+dy}));
 (map.sections??=[]).push(section);map.nodes.push(...nodes);map.edges.push(...edges.map(e=>({...structuredClone(e),id:crypto.randomUUID(),from:ids.get(e.from)!,to:ids.get(e.to)!})));
 return {section,nodes};
}
export function duplicateMap(book:Notebook,sourceId:string,newId=crypto.randomUUID()){
 const source=book.maps.find(m=>m.id===sourceId);if(!source)throw Error('Mappa non trovata.');requireId(newId,book.maps.map(m=>m.id));if(book.maps.length>=99)throw Error('Numero massimo di mappe raggiunto.');
 const copy=structuredClone(source),nodes=new Map(source.nodes.map(n=>[n.id,crypto.randomUUID()])),sections=new Map((source.sections??[]).map(s=>[s.id,crypto.randomUUID()]));
 copy.id=newId;copy.title=copyName(source.title,book.maps.map(m=>m.title));copy.topic=copy.title;copy.kind='topic';
 copy.sections=(copy.sections??[]).map(s=>({...s,id:sections.get(s.id)!}));
 copy.nodes=copy.nodes.map(n=>{const next={...n,id:nodes.get(n.id)!};if(n.sectionId){const sectionId=sections.get(n.sectionId);if(sectionId)next.sectionId=sectionId;else delete next.sectionId}if(n.targetMapId===sourceId)next.targetMapId=newId;return next});
 copy.edges=copy.edges.map(e=>({...e,id:crypto.randomUUID(),from:nodes.get(e.from)!,to:nodes.get(e.to)!}));
 book.maps.push(copy);return copy;
}
