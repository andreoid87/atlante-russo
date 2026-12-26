import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
const load=async path=>import('data:text/javascript;base64,'+Buffer.from(ts.transpileModule(fs.readFileSync(path,'utf8'),{compilerOptions:{module:ts.ModuleKind.ES2022}}).outputText).toString('base64'));
const {learningContent}=await load('app/learning.ts');
for(const title of ['Consonante','-ь','-я','мой','Una regola mia']){const card={id:'x',x:70,y:80,title,body:'Nota libera',color:'blue'};assert.deepEqual(learningContent(card),{prompt:title,translation:'',hint:''});assert.equal(card.body,'Nota libera')}
assert.equal(learningContent({title:'мой',translation:'mio',body:''}).translation,'mio');
console.log('PASS: free mnemonic titles and letters, optional text, no inferred category, translation or pedagogical hint.');
