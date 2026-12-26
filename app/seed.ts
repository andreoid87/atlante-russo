export type Example={ru:string;it:string};
export type Card={id:string;x:number;y:number;title:string;body:string;color:string;tag?:string;translation?:string;hint?:string;size?:'small'|'medium'|'large';russian?:string;examples?:Example[];topic?:string;lessons?:string[];origin?:{mapId:string;nodeId:string};targetMapId?:string;sectionId?:string};
export type Edge={id:string;from:string;to:string;label?:string};
export type Section={id:string;title:string;x:number;y:number;width:number;height:number};
export type MapData={id:string;title:string;subtitle:string;nodes:Card[];edges:Edge[];kind?:'topic'|'index'|'corrections'|'inbox'|'archive';topic?:string;lessons?:string[];sections?:Section[]};
export type CrossLink={id:string;fromMap:string;from:string;toMap:string;to:string;label:string};
export type Lexeme={id:string;lemma:string;translation:string;partOfSpeech:string;gender:string;forms:{form:string;label:string}[];examples:Example[];pronunciation:string;topics:string[];lessons:string[];tags:string[];status:'new'|'review'|'learned';notes:string;createdAt:string;updatedAt:string;color?:string};
export type TrashItem={id:string;mapId:string;node:Card;edges:Edge[];crossLinks:CrossLink[];deletedAt:string};
export type TrashedMap={id:string;map:MapData;crossLinks:CrossLink[];deletedAt:string};
export type Notebook={maps:MapData[];version?:number;workspaceRevision?:number;canvasRevision?:number;cardRevision?:number;tagCatalog?:string[];lexicon?:Lexeme[];crossLinks?:CrossLink[];pendingCrossLinks?:CrossLink[];pendingEdges?:{mapId:string;edge:Edge}[];trash?:TrashItem[];mapTrash?:TrashedMap[];migration?:{version:number;completedAt:string;originalMaps:number;originalNodes:number}};
const n=(id:string,x:number,y:number,title:string,body:string,color='blue'):Card=>({id,x,y,title,body,color});
export const seed:Notebook={maps:[{id:'lesson1',title:'Lezione 1',subtitle:'La casa dei possessivi',nodes:[
n('root',520,70,'Чей? · Di chi?','Il possessivo concorda con la cosa posseduta, non con chi possiede.','yellow'),
n('m',70,270,'мой','Maschile singolare\nмой дом · la mia casa\nRicorda: й → maschile'),
n('f',390,270,'моя','Femminile singolare\nмоя книга · il mio libro\nRicorda: я → femminile'),
n('n',710,270,'моё','Neutro singolare\nмоё окно · la mia finestra\nRicorda: ё → neutro'),
n('p',1030,270,'мои','Plurale (tutti i generi)\nмои книги · i miei libri\nRicorda: и → plurale'),
n('yes',160,540,'У меня есть','Ho / possiedo\nУ меня есть брат. · Ho un fratello.\nLa cosa posseduta è al nominativo.','green'),
n('no',540,540,'У меня нет','Non ho\nУ меня нет книги. · Non ho un libro.\nDopo нет → genitivo.','green'),
n('want',920,540,'Ты хочешь…?','Vuoi…? · хотеть = volere\nТы хочешь воду или чай?\nVuoi acqua o tè?','green'),
n('gen',350,830,'Genitivo · assenza','книга → книги (singolare)\nУ меня нет книги.\nкниги può anche essere nominativo plurale: conta il contesto.'),
n('acc',800,830,'Accusativo · oggetto','вода → воду\nчай → чай (maschile inanimato)\nТы хочешь воду?'),
n('err',50,1070,'Dal tuo test','это мои дом → Это мой дом.\nу миниа ест → У меня есть.\nнет книга → нет книги\nхочеш → хочешь (con ь)','red'),
n('memory',610,1070,'Un posto per ricordare','In alto: possessivi. Al centro: frasi.\nIn basso: casi e correzioni.\nSposta le carte in luoghi che ti aiutano a ricordare.','yellow')],edges:[['root','m'],['root','f'],['root','n'],['root','p'],['no','gen'],['want','acc'],['f','gen']].map(([from,to],i)=>({id:'e'+i,from,to}))},
{id:'general',title:'Mappa generale',subtitle:'Il russo, un luogo alla volta',nodes:[n('g1',450,100,'Il mio russo','Una mappa libera che cresce con le lezioni.','yellow'),n('g2',100,370,'01 · Possessivi','мой · моя · моё · мои\nConcordanza con il nome'),n('g3',450,370,'Frasi per parlare','У меня есть · У меня нет\nТы хочешь…?','green'),n('g4',800,370,'I casi','Nominativo: cosa c’è\nGenitivo: dopo нет\nAccusativo: oggetto diretto'),n('g5',450,670,'La prossima tappa','Aggiungi qui i nuovi concetti.\nQuesta mappa è indipendente dalle lezioni.','yellow')],edges:[['g1','g2'],['g1','g3'],['g1','g4'],['g3','g5']].map(([from,to],i)=>({id:'g'+i,from,to}))}]};
