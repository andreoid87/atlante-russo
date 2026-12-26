import {type Notebook,type Lexeme,type Edge} from './seed';
import {upgradeCanvas} from './canvas-domain';
import {upgradeCards,registerTag,simplifyLexeme} from './simple-content';
export const MAX_NOTEBOOK=1800000;
export const normalize=(s:string)=>s.normalize('NFC').replace(/\u0301/g,'').toLocaleLowerCase('ru').trim().replace(/\s+/g,' ');
const unique=<T,>(a:T[])=>[...new Set(a)];
// Explicit user-requested restart, applied once. Server storage snapshots the previous revision.
export function refreshIndex(book:Notebook){return book}
export function migrateNotebook(input:Notebook):Notebook{
 if(input.version&&input.version>2)throw Error('Aggiorna l’app per aprire questo quaderno.');
 if(input.workspaceRevision===2)return upgradeCards(upgradeCanvas(input));
 const words=[
  ['мой','mio / mia · maschile','мой дом','la mia casa','Si usa con un nome maschile singolare, come дом.'],
  ['моя','mio / mia · femminile','моя книга','il mio libro','Si usa con un nome femminile singolare, come книга.'],
  ['моё','mio / mia · neutro','моё окно','la mia finestra','Si usa con un nome neutro singolare, come окно.'],
  ['мои','miei / mie · plurale','мои книги','i miei libri','Si usa al plurale, per tutti i generi.'],
 ];
 return upgradeCards(upgradeCanvas({version:2,workspaceRevision:2,maps:[{id:'basi',title:'Basi',subtitle:'Possessivi',kind:'topic',topic:'Basi',nodes:words.map(([title,translation,ru,it,body],i)=>({id:'base-'+i,title,russian:title,translation,body:body+' Il possessivo concorda con la cosa posseduta.',examples:[{ru,it}],color:'blue',x:60+(i%2)*300,y:60+Math.floor(i/2)*200})),edges:[]},{id:'correzioni',title:'Correzioni',subtitle:'',kind:'corrections',nodes:[],edges:[]}],lexicon:[],crossLinks:[],trash:[]}));
}

export function saveLexeme(book:Notebook,patch:Partial<Lexeme>&{lemma:string;translation:string}){
 if(!patch.lemma.trim())throw Error('Scrivi la parola.');
 const entries=book.lexicon??(book.lexicon=[]);const key=normalize(patch.lemma);
 const byId=patch.id?entries.find(e=>e.id===patch.id):undefined;
 if(patch.id&&!byId)throw Error('Voce lessicale non trovata.');
 const same=entries.find(e=>normalize(e.lemma)===key&&e.id!==patch.id);
 const formOwner=entries.find(e=>e.id!==patch.id&&e.forms.some(f=>normalize(f.form)===key)&&normalize(e.lemma)!==key);
 if(formOwner)throw Error(`“${patch.lemma}” è già una forma di “${formOwner.lemma}” (${formOwner.id}). Modifica quel lemma.`);
 if(byId&&same)throw Error('Esiste già questo lemma. Unisci i contenuti alla voce esistente.');
 const now=new Date().toISOString();let entry=byId??same;
 if(entry){
  if(byId)Object.assign(entry,patch,{id:entry.id,updatedAt:now});
  else {entry.forms=dedup([...entry.forms,...(patch.forms??[])],f=>normalize(f.form)+'|'+normalize(f.label));entry.examples=dedup([...entry.examples,...(patch.examples??[])],e=>normalize(e.ru)+'|'+e.it);for(const k of ['topics','lessons','tags'] as const)entry[k]=unique([...entry[k],...(patch[k]??[])]);if(patch.translation.trim()&&patch.translation!==entry.translation&&!entry.translation.split(' / ').includes(patch.translation))entry.translation+=' / '+patch.translation;if(patch.notes&&!entry.notes.includes(patch.notes))entry.notes=[entry.notes,patch.notes].filter(Boolean).join('\n\n');for(const k of ['partOfSpeech','gender','pronunciation'] as const)if(!entry[k]&&patch[k])entry[k]=patch[k]!;entry.updatedAt=now}
 }else {entry={id:'lex-'+crypto.randomUUID(),lemma:patch.lemma.trim(),translation:patch.translation.trim(),partOfSpeech:patch.partOfSpeech??'',gender:patch.gender??'',forms:patch.forms??[],examples:patch.examples??[],pronunciation:patch.pronunciation??'',topics:patch.topics??[],lessons:patch.lessons??[],tags:patch.tags??[],status:patch.status??'new',notes:patch.notes??'',createdAt:now,updatedAt:now};entries.push(entry)}
 if(patch.color)entry.color=patch.color;entry.tags=entry.tags.map(t=>registerTag(book,t));if(patch.examples||patch.forms)simplifyLexeme(entry);
 entry.forms=dedup(entry.forms,f=>normalize(f.form)+'|'+normalize(f.label));entry.topics=unique(entry.topics);entry.lessons=unique(entry.lessons);entry.tags=unique(entry.tags);return entry;
}
const dedup=<T,>(entries:T[],key:(v:T)=>string)=>[...new Map(entries.map(e=>[key(e),e])).values()];

export function transferNodes(book:Notebook,sourceId:string,targetId:string,ids:string[]){
 if(sourceId===targetId)throw Error('Scegli una mappa di destinazione diversa.');
 const source=book.maps.find(m=>m.id===sourceId),target=book.maps.find(m=>m.id===targetId);if(!source||!target)throw Error('Mappa non trovata.');
 if(source.kind==='archive'||target.kind==='archive')throw Error('L’archivio originale è conservato in sola lettura.');
 if(source.kind==='index'||target.kind==='index')throw Error('La mappa generale è un indice: trasferisci le carte fra argomenti o Correzioni.');
 const wanted=new Set(ids),nodes=source.nodes.filter(n=>wanted.has(n.id));if(nodes.length!==wanted.size)throw Error('Una carta non è stata trovata.');
 if(nodes.some(n=>target.nodes.some(t=>t.id===n.id)))throw Error('La destinazione contiene già una carta con questo ID.');
 const remaining:Edge[]=[];
 for(const e of source.edges){const a=wanted.has(e.from),b=wanted.has(e.to);if(a&&b)target.edges.push(e);else if(a||b)(book.crossLinks??=[]).push({id:crypto.randomUUID(),fromMap:a?targetId:sourceId,from:e.from,toMap:b?targetId:sourceId,to:e.to,label:e.label||'Collegamento originale'});else remaining.push(e)}
 source.edges=remaining;source.nodes=source.nodes.filter(n=>!wanted.has(n.id));for(const node of nodes)delete node.sectionId;target.nodes.push(...nodes);
 for(const e of book.crossLinks??[]){if(e.fromMap===sourceId&&wanted.has(e.from))e.fromMap=targetId;if(e.toMap===sourceId&&wanted.has(e.to))e.toMap=targetId}
 for(const e of [...(book.crossLinks??[])])if(e.fromMap===e.toMap){const m=book.maps.find(m=>m.id===e.fromMap)!;if(!m.edges.some(x=>x.from===e.from&&x.to===e.to))m.edges.push({id:e.id,from:e.from,to:e.to,label:e.label});book.crossLinks=book.crossLinks!.filter(x=>x.id!==e.id)}
 return book;
}
export function trashNodes(book:Notebook,mapId:string,ids:string[]){
 const map=book.maps.find(m=>m.id===mapId);if(!map)throw Error('Mappa non trovata.');if(map.kind==='archive')throw Error('Archivio originale in sola lettura.');if(map.kind==='index')throw Error('L’indice è generato dagli argomenti: modifica le mappe, non i riferimenti.');
 const wanted=new Set(ids);if(map.nodes.filter(n=>wanted.has(n.id)).length!==wanted.size)throw Error('Carta non trovata.');
 for(const node of map.nodes.filter(n=>wanted.has(n.id)))(book.trash??=[]).push({id:crypto.randomUUID(),mapId,node:structuredClone(node),edges:structuredClone(map.edges.filter(e=>e.from===node.id||e.to===node.id)),crossLinks:structuredClone((book.crossLinks??[]).filter(e=>e.fromMap===mapId&&e.from===node.id||e.toMap===mapId&&e.to===node.id)),deletedAt:new Date().toISOString()});
 map.nodes=map.nodes.filter(n=>!wanted.has(n.id));map.edges=map.edges.filter(e=>!wanted.has(e.from)&&!wanted.has(e.to));book.crossLinks=book.crossLinks?.filter(e=>!(e.fromMap===mapId&&wanted.has(e.from))&&!(e.toMap===mapId&&wanted.has(e.to)));return book;
}
export function restoreNode(book:Notebook,trashId:string){
 const item=book.trash?.find(t=>t.id===trashId);if(!item)throw Error('Carta nel cestino non trovata.');const map=book.maps.find(m=>m.id===item.mapId);if(!map||map.nodes.some(n=>n.id===item.node.id))throw Error('Ripristina prima la mappa oppure verifica gli ID.');if(item.node.sectionId&&!map.sections?.some(s=>s.id===item.node.sectionId))delete item.node.sectionId;map.nodes.push(item.node);
 for(const e of item.edges)if(!book.pendingEdges?.some(x=>x.mapId===map.id&&x.edge.id===e.id))(book.pendingEdges??=[]).push({mapId:map.id,edge:e});
 for(const pending of book.pendingEdges??[]){const target=book.maps.find(m=>m.id===pending.mapId),e=pending.edge;if(target&&!target.edges.some(x=>x.id===e.id)&&target.nodes.some(n=>n.id===e.from)&&target.nodes.some(n=>n.id===e.to))target.edges.push(e)}
 book.pendingEdges=book.pendingEdges?.filter(p=>!book.maps.find(m=>m.id===p.mapId)?.edges.some(e=>e.id===p.edge.id));
 for(const e of item.crossLinks)if(!book.pendingCrossLinks?.some(x=>x.id===e.id))(book.pendingCrossLinks??=[]).push(e);
 for(const e of book.pendingCrossLinks??[])if(!book.crossLinks?.some(x=>x.id===e.id)&&book.maps.some(m=>m.id===e.fromMap&&m.nodes.some(n=>n.id===e.from))&&book.maps.some(m=>m.id===e.toMap&&m.nodes.some(n=>n.id===e.to)))(book.crossLinks??=[]).push(e);
 book.pendingCrossLinks=book.pendingCrossLinks?.filter(e=>!book.crossLinks?.some(x=>x.id===e.id));
 book.trash=book.trash!.filter(t=>t.id!==trashId);return book;
}
export function searchLexicon(book:Notebook,filters:{query?:string;status?:string;partOfSpeech?:string;gender?:string;topic?:string;lesson?:string;tag?:string;sort?:string}){
 const q=normalize(filters.query??'');const entries=(book.lexicon??[]).filter(e=>(!q||normalize([e.lemma,e.translation,...e.forms.map(f=>f.form)].join(' ')).includes(q))&&(!filters.status||e.status===filters.status)&&(!filters.partOfSpeech||e.partOfSpeech===filters.partOfSpeech)&&(!filters.gender||e.gender===filters.gender)&&(!filters.topic||e.topics.includes(filters.topic))&&(!filters.lesson||e.lessons.includes(filters.lesson))&&(!filters.tag||e.tags.includes(filters.tag)));
 return entries.sort((a,b)=>filters.sort==='updated'?b.updatedAt.localeCompare(a.updatedAt):filters.sort==='status'?a.status.localeCompare(b.status)||a.lemma.localeCompare(b.lemma,'ru'):a.lemma.localeCompare(b.lemma,'ru'));
}
export function validNotebook(value:any):value is Notebook{
 if(!value||!Array.isArray(value.maps)||value.maps.length>300)return false;
 if(value.version!==undefined&&value.version!==2)return false;
 if(value.version===2&&(!Array.isArray(value.lexicon)||!Array.isArray(value.crossLinks)||!Array.isArray(value.trash)))return false;
 const mapIds=new Set();for(const m of value.maps){if(!m||typeof m.id!=='string'||mapIds.has(m.id)||typeof m.title!=='string'||typeof m.subtitle!=='string'||!Array.isArray(m.nodes)||!Array.isArray(m.edges))return false;mapIds.add(m.id);const sections=new Set();if(m.sections!==undefined){if(!Array.isArray(m.sections)||m.sections.length>100)return false;for(const s of m.sections){if(!s||typeof s.id!=='string'||sections.has(s.id)||typeof s.title!=='string'||!s.title.trim()||s.title.length>120||![s.x,s.y,s.width,s.height].every(Number.isFinite)||s.x<0||s.y<0||s.width<160||s.height<100||s.x+s.width>3000||s.y+s.height>2500)return false;sections.add(s.id)}}const ids=new Set();for(const n of m.nodes){if(typeof n.id!=='string'||ids.has(n.id)||!Number.isFinite(n.x)||!Number.isFinite(n.y)||typeof n.title!=='string'||typeof n.body!=='string'||!['blue','green','yellow','red'].includes(n.color))return false;ids.add(n.id);for(const k of ['translation','hint','russian','topic','targetMapId','tag'])if(n[k]!==undefined&&typeof n[k]!=='string')return false;if(n.sectionId!==undefined&&!sections.has(n.sectionId))return false;if(n.size!==undefined&&!['small','medium','large'].includes(n.size))return false;if(n.examples!==undefined&&(!Array.isArray(n.examples)||n.examples.some((e:any)=>typeof e.ru!=='string'||typeof e.it!=='string')))return false}if(m.edges.some((e:any)=>typeof e.id!=='string'||!ids.has(e.from)||!ids.has(e.to)||(e.label!==undefined&&typeof e.label!=='string')))return false}
 if(value.lexicon!==undefined){if(!Array.isArray(value.lexicon))return false;const ids=new Set(),lemmas=new Set();for(const e of value.lexicon){if(!e||typeof e.id!=='string'||ids.has(e.id)||typeof e.lemma!=='string'||!e.lemma.trim()||lemmas.has(normalize(e.lemma))||typeof e.translation!=='string'||!['new','review','learned'].includes(e.status))return false;ids.add(e.id);lemmas.add(normalize(e.lemma));for(const k of ['partOfSpeech','gender','pronunciation','notes','createdAt','updatedAt'])if(typeof e[k]!=='string')return false;for(const k of ['topics','lessons','tags'])if(!Array.isArray(e[k])||e[k].some((v:any)=>typeof v!=='string'))return false;if(!Array.isArray(e.forms)||e.forms.some((f:any)=>typeof f.form!=='string'||typeof f.label!=='string')||!Array.isArray(e.examples)||e.examples.some((v:any)=>typeof v.ru!=='string'||typeof v.it!=='string'))return false}}
 if(value.crossLinks!==undefined&&(!Array.isArray(value.crossLinks)||value.crossLinks.some((e:any)=>typeof e.id!=='string'||typeof e.label!=='string'||!value.maps.some((m:any)=>m.id===e.fromMap&&m.nodes.some((n:any)=>n.id===e.from))||!value.maps.some((m:any)=>m.id===e.toMap&&m.nodes.some((n:any)=>n.id===e.to)))))return false;
 if(value.tagCatalog!==undefined&&(!Array.isArray(value.tagCatalog)||value.tagCatalog.some((t:any)=>typeof t!=='string'||t.length>60)))return false;
 if(value.trash!==undefined&&(!Array.isArray(value.trash)||value.trash.some((t:any)=>typeof t.id!=='string'||typeof t.mapId!=='string'||!t.node||!Array.isArray(t.edges)||!Array.isArray(t.crossLinks))))return false;
 if(value.mapTrash!==undefined&&(!Array.isArray(value.mapTrash)||value.mapTrash.some((t:any)=>!t||typeof t.id!=='string'||typeof t.deletedAt!=='string'||!Array.isArray(t.crossLinks)||!validNotebook({version:2,maps:[t.map],lexicon:[],trash:[],crossLinks:[]}))))return false;
 return true;
}
