import assert from 'node:assert/strict';
import {build} from 'esbuild';
async function load(entry){const r=await build({entryPoints:[entry],bundle:true,write:false,format:'esm',platform:'node'});return import('data:text/javascript;base64,'+Buffer.from(r.outputFiles[0].text).toString('base64'))}
const d=await load('app/duplicates.ts'),{validNotebook}=await load('app/notebook-domain.ts');
const map={id:'original',title:'Possessivi',topic:'Possessivi',subtitle:'',kind:'topic',sections:[{id:'singolare',title:'Singolare',x:40,y:40,width:600,height:400}],nodes:[{id:'a',title:'мой',russian:'мой',body:'Nota personale',translation:'mio',color:'blue',x:70,y:100,sectionId:'singolare',examples:[{ru:'мой дом',it:'la mia casa'}]},{id:'b',title:'моя',body:'Femminile',color:'blue',x:350,y:100,sectionId:'singolare'},{id:'external',title:'мои',body:'Plurale',color:'blue',x:1000,y:100}],edges:[{id:'inner',from:'a',to:'b',label:'Singolare'},{id:'outer',from:'b',to:'external',label:'Altre forme'}]};
const book={version:2,workspaceRevision:2,canvasRevision:1,maps:[map],mapTrash:[],lexicon:[],trash:[],crossLinks:[]};
const original=structuredClone(map),card=d.duplicateCard(map,'a','a-copy');
assert.equal(card.title,'мой');assert.equal(card.sectionId,'singolare');assert.notDeepEqual({x:card.x,y:card.y},{x:original.nodes[0].x,y:original.nodes[0].y});assert.deepEqual(map.nodes[0],original.nodes[0]);assert.equal(map.edges.length,original.edges.length);
card.examples[0].it='Independent';assert.equal(map.nodes[0].examples[0].it,'la mia casa','Card content is deeply independent');
// The section contains original members plus the newly copied card.
const prior=structuredClone(map),result=d.duplicateSection(map,'singolare','section-copy');
assert.equal(result.nodes.length,3);assert.equal(result.section.title,'Singolare (copia)');assert.ok(result.nodes.every(n=>n.sectionId==='section-copy'&&!prior.nodes.some(p=>p.id===n.id)));
const a=result.nodes.find(n=>n.title==='мой'&&n.examples[0].it==='la mia casa'),b=result.nodes.find(n=>n.title==='моя');
assert.equal(a.x-result.section.x,prior.nodes[0].x-prior.sections[0].x);assert.equal(a.y-result.section.y,prior.nodes[0].y-prior.sections[0].y);
const copiedEdges=map.edges.slice(prior.edges.length);assert.equal(copiedEdges.length,1);assert.equal(copiedEdges[0].from,a.id);assert.equal(copiedEdges[0].to,b.id);assert.ok(!copiedEdges.some(e=>e.to==='external'));
assert.deepEqual(map.nodes.slice(0,prior.nodes.length),prior.nodes);assert.deepEqual(map.sections[0],prior.sections[0]);assert.ok(validNotebook(book));
const beforeWhole=structuredClone(map),whole=d.duplicateMap(book,map.id,'map-copy');
assert.equal(whole.title,'Possessivi (copia)');assert.equal(whole.topic,whole.title);assert.equal(whole.nodes.length,beforeWhole.nodes.length);assert.equal(whole.edges.length,beforeWhole.edges.length);assert.equal(whole.sections.length,beforeWhole.sections.length);
assert.ok(whole.nodes.every(n=>!map.nodes.some(s=>s.id===n.id)));assert.ok(whole.sections.every(n=>!map.sections.some(s=>s.id===n.id)));assert.ok(whole.edges.every(e=>whole.nodes.some(n=>n.id===e.from)&&whole.nodes.some(n=>n.id===e.to)));
for(let i=0;i<whole.nodes.length;i++){assert.equal(whole.nodes[i].x,map.nodes[i].x);assert.equal(whole.nodes[i].y,map.nodes[i].y);if(whole.nodes[i].sectionId)assert.ok(whole.sections.some(s=>s.id===whole.nodes[i].sectionId))}
whole.nodes[0].examples[0].it='Only in map copy';assert.deepEqual(map,beforeWhole);assert.ok(validNotebook(book));
const two=d.duplicateMap(book,map.id,'map-copy-2');assert.equal(two.title,'Possessivi (copia 2)');
assert.throws(()=>d.duplicateMap(book,map.id,'map-copy'),/ID/);assert.throws(()=>d.duplicateSection(map,'singolare','section-copy'),/ID/);assert.throws(()=>d.duplicateCard(map,'a','a-copy'),/ID/);
const full={id:'full',title:'Piena',subtitle:'',sections:[{id:'huge',title:'Tutta la lavagna',x:0,y:0,width:3000,height:2500}],nodes:[],edges:[]};
const noRoom=structuredClone(full);assert.throws(()=>d.duplicateSection(full,'huge','huge-copy'),/Spazio insufficiente/);assert.deepEqual(full,noRoom,'Failure does not modify the original');
const small={id:'small',title:'Piccola',subtitle:'',sections:[{id:'small-section',title:'Piccola',x:0,y:0,width:260,height:240}],nodes:[{...structuredClone(original.nodes[0]),x:16,y:60,sectionId:'small-section'}],edges:[]};
const outside=d.duplicateCard(small,'a','outside-copy');assert.equal(outside.sectionId,undefined,'A full section is not resized or mutated to make room');assert.equal(small.sections[0].width,260);
console.log('PASS: independent card, section and map copies; new IDs; internal links and grouping remapped; original content and positions untouched; unique names; retry protection; space limits and full-section fallback.');
