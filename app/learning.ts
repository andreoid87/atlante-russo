import type {Card} from './seed';
export function learningContent(card:Card){return {prompt:card.title,translation:card.translation??'',hint:''}}
