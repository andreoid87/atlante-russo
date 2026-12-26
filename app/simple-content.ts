import type {Notebook,Card,Lexeme} from './seed';
export const palette={blue:'Azzurro',green:'Verde',yellow:'Giallo',red:'Rosa'};
const key=(s:string)=>s.toLocaleLowerCase('it').replace(/[\s·—–−|→:;.,!?]+/g,' ').trim();
export function mergeNote(parts:string[],visible:string[]=[]){
 const seen=new Set(visible.filter(Boolean).map(key));const lines:string[]=[];
 for(const part of parts)for(const raw of part.split('\n')){const line=raw.trim(),k=key(line);if(!k||seen.has(k))continue;seen.add(k);lines.push(line)}return lines.join('\n');
}
export function simplifyCard(card:Card){
 const visible=[card.title,card.translation??'',card.title+' — '+(card.translation??'')];
 card.body=mergeNote([card.body??'',card.hint??'',...(card.examples??[]).map(e=>e.ru+' — '+e.it),card.russian&&card.russian!==card.title?card.russian:''],visible);
 delete card.hint;delete card.examples;delete card.russian;delete card.topic;delete card.lessons;delete card.origin;
 return card;
}
export function simplifyLexeme(entry:Lexeme){
 entry.notes=mergeNote([entry.notes??'',...entry.examples.map(e=>e.ru+' — '+e.it),...entry.forms.map(f=>f.form+' — '+f.label)],[entry.lemma,entry.translation,entry.lemma+' — '+entry.translation]);
 entry.examples=[];entry.pronunciation='';return entry;
}
export function registerTag(book:Notebook,value:string){
 const clean=value.trim().replace(/\s+/g,' ').slice(0,60);if(!clean)return '';
 const catalog=book.tagCatalog??(book.tagCatalog=[]),old=catalog.find(t=>key(t)===key(clean));if(old)return old;catalog.push(clean);return clean;
}
export function upgradeCards(input:Notebook){
 const book=structuredClone(input);if(book.cardRevision===1)return book;
 for(const map of book.maps)for(const n of map.nodes){simplifyCard(n);if(n.tag)n.tag=registerTag(book,n.tag)}
 for(const t of book.trash??[])simplifyCard(t.node);
 for(const t of book.mapTrash??[])for(const n of t.map.nodes)simplifyCard(n);
 for(const e of book.lexicon??[]){simplifyLexeme(e);e.tags=e.tags.map(t=>registerTag(book,t))}
 book.tagCatalog??=[];book.cardRevision=1;return book;
}
