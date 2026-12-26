import type {Notebook,MapData,Section,CrossLink} from './seed';
import {cardLayout} from './card-layout';
export const WORLD={width:3000,height:2500};
const clamp=(v:number,min:number,max:number)=>Math.max(min,Math.min(max,v));
export function upgradeCanvas(input:Notebook):Notebook{
 const book=structuredClone(input);if(book.canvasRevision===1)return book;
 for(const map of book.maps){map.sections??=[];map.topic=map.title}
 book.mapTrash??=[];book.canvasRevision=1;return book;
}
export function renameMap(map:MapData,title:string){if(!title.trim())throw Error('Scrivi un nome per la mappa.');if(title.trim().length>120)throw Error('Nome troppo lungo.');map.title=title.trim();map.topic=map.title;return map}
function getSection(map:MapData,id:string){const section=map.sections?.find(s=>s.id===id);if(!section)throw Error('Sezione non trovata.');return section}
export function saveSection(map:MapData,patch:Partial<Section>&{id:string}){
 let section=map.sections?.find(s=>s.id===patch.id);
 if(!section){if(!patch.title?.trim())throw Error('Scrivi il titolo della nuova sezione.');if((map.sections?.length??0)>=100)throw Error('Numero massimo di sezioni raggiunto.');section={id:patch.id,title:patch.title.trim(),x:patch.x??60,y:patch.y??60,width:patch.width??600,height:patch.height??320};
  checkSection(section);(map.sections??=[]).push(section);
  // Creating a frame around existing cards groups them without changing their positions.
  for(const card of map.nodes){const b=cardLayout(card);if(!card.sectionId&&card.x>=section.x+12&&card.y>=section.y+42&&card.x+b.width<=section.x+section.width-12&&card.y+b.height<=section.y+section.height-12)card.sectionId=section.id}
 }else{
  if(patch.title!==undefined){if(!patch.title.trim()||patch.title.trim().length>120)throw Error('Titolo della sezione non valido.');section.title=patch.title.trim()}
  if(patch.x!==undefined||patch.y!==undefined)moveSection(map,section.id,patch.x??section.x,patch.y??section.y);
  if(patch.width!==undefined||patch.height!==undefined)resizeSection(map,section.id,patch.width??section.width,patch.height??section.height);
 }
 return section;
}
function checkSection(s:Section){if(!s.id||!s.title.trim()||s.title.length>120||![s.x,s.y,s.width,s.height].every(Number.isFinite)||s.x<0||s.y<0||s.width<160||s.height<100||s.x+s.width>WORLD.width||s.y+s.height>WORLD.height)throw Error('Dimensioni o posizione della sezione non valide.')}
export function moveSection(map:MapData,id:string,x:number,y:number){
 if(!Number.isFinite(x)||!Number.isFinite(y))throw Error('Posizione non valida.');const s=getSection(map,id),members=map.nodes.filter(n=>n.sectionId===id);
 const minX=Math.min(s.x,...members.map(n=>n.x)),minY=Math.min(s.y,...members.map(n=>n.y));
 const maxX=Math.max(s.x+s.width,...members.map(n=>n.x+cardLayout(n).width)),maxY=Math.max(s.y+s.height,...members.map(n=>n.y+cardLayout(n).height));
 const dx=clamp(x-s.x,-minX,WORLD.width-maxX),dy=clamp(y-s.y,-minY,WORLD.height-maxY);
 s.x+=dx;s.y+=dy;for(const n of members){n.x+=dx;n.y+=dy}return s;
}
export function resizeSection(map:MapData,id:string,width:number,height:number){
 if(!Number.isFinite(width)||!Number.isFinite(height))throw Error('Dimensioni non valide.');const s=getSection(map,id),members=map.nodes.filter(n=>n.sectionId===id);
 const minWidth=Math.max(160,...members.map(n=>n.x+cardLayout(n).width-s.x+16)),minHeight=Math.max(100,...members.map(n=>n.y+cardLayout(n).height-s.y+16));
 s.width=clamp(width,minWidth,WORLD.width-s.x);s.height=clamp(height,minHeight,WORLD.height-s.y);return s;
}
export function assignCardSection(map:MapData,id:string,bounds?:{width:number;height:number}){
 const n=map.nodes.find(n=>n.id===id);if(!n)throw Error('Carta non trovata.');const b=bounds??cardLayout(n);
 const section=[...(map.sections??[])].reverse().find(s=>n.x+b.width/2>=s.x&&n.x+b.width/2<=s.x+s.width&&n.y+b.height/2>=s.y+40&&n.y+b.height/2<=s.y+s.height);
 if(!section||section.x+b.width+12>WORLD.width||section.y+b.height+44>WORLD.height){delete n.sectionId;return}
 n.sectionId=section.id;n.x=clamp(n.x,section.x+12,WORLD.width-b.width);n.y=clamp(n.y,section.y+44,WORLD.height-b.height);
 section.width=Math.min(WORLD.width-section.x,Math.max(section.width,n.x+b.width-section.x+12));section.height=Math.min(WORLD.height-section.y,Math.max(section.height,n.y+b.height-section.y+12));
}
export function putCardInSection(map:MapData,cardId:string,sectionId:string){
 const n=map.nodes.find(n=>n.id===cardId);if(!n)throw Error('Carta non trovata.');if(!sectionId){delete n.sectionId;return}
 const section=getSection(map,sectionId),b=cardLayout(n);if(section.x+b.width+24>WORLD.width)throw Error('Sposta la sezione verso sinistra per fare spazio alla carta.');
 let position:{x:number;y:number}|undefined;
 for(let y=section.y+48;y+b.height+12<=WORLD.height;y+=b.height+20){for(let x=section.x+16;x+b.width+12<=Math.max(section.x+section.width,section.x+b.width+32)&&x+b.width+12<=WORLD.width;x+=b.width+20){if(map.nodes.every(a=>a.id===cardId||x+b.width+8<=a.x||x>=a.x+cardLayout(a).width+8||y+b.height+8<=a.y||y>=a.y+cardLayout(a).height+8)){position={x,y};break}}if(position)break}
 if(!position)throw Error('Spazio esaurito: sposta o amplia la sezione.');
 Object.assign(n,position,{sectionId});section.width=Math.min(WORLD.width-section.x,Math.max(section.width,n.x+b.width-section.x+16));section.height=Math.min(WORLD.height-section.y,Math.max(section.height,n.y+b.height-section.y+16));return n;
}
export function removeSection(map:MapData,id:string){getSection(map,id);map.sections=map.sections!.filter(s=>s.id!==id);for(const n of map.nodes)if(n.sectionId===id)delete n.sectionId;return map}
export function trashMap(book:Notebook,id:string){
 const map=book.maps.find(m=>m.id===id);if(!map)throw Error('Mappa non trovata.');
 const links=(book.crossLinks??[]).filter(l=>l.fromMap===id||l.toMap===id);
 (book.mapTrash??=[]).push({id:crypto.randomUUID(),map:structuredClone(map),crossLinks:structuredClone(links),deletedAt:new Date().toISOString()});
 book.maps=book.maps.filter(m=>m.id!==id);book.crossLinks=(book.crossLinks??[]).filter(l=>l.fromMap!==id&&l.toMap!==id);return book;
}
export function restoreMap(book:Notebook,id:string){
 const item=book.mapTrash?.find(t=>t.id===id);if(!item)throw Error('Mappa nel cestino non trovata.');if(book.maps.some(m=>m.id===item.map.id))throw Error('Esiste già una mappa con questo ID.');
 book.maps.push(structuredClone(item.map));book.mapTrash=book.mapTrash!.filter(t=>t.id!==id);recoverLinks(book,item.crossLinks);return book;
}
function recoverLinks(book:Notebook,links:CrossLink[]){
 for(const e of links)if(!book.pendingCrossLinks?.some(x=>x.id===e.id))(book.pendingCrossLinks??=[]).push(structuredClone(e));
 for(const e of book.pendingCrossLinks??[])if(!book.crossLinks?.some(x=>x.id===e.id)&&book.maps.some(m=>m.id===e.fromMap&&m.nodes.some(n=>n.id===e.from))&&book.maps.some(m=>m.id===e.toMap&&m.nodes.some(n=>n.id===e.to)))(book.crossLinks??=[]).push(e);
 book.pendingCrossLinks=book.pendingCrossLinks?.filter(e=>!book.crossLinks?.some(x=>x.id===e.id));
}
