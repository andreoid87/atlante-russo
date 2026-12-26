'use client';
import {useEffect,useRef,useState} from 'react';
import {chooseRussianVoice,russianText,speechError} from './speech';

export function useRussianSpeech(){
 const [supported,setSupported]=useState<boolean|null>(null),[voiceName,setVoiceName]=useState(''),[message,setMessage]=useState(''),[speaking,setSpeaking]=useState<string|null>(null),[slow,setSlow]=useState(false);
 const current=useRef<SpeechSynthesisUtterance|null>(null),engine=useRef<SpeechSynthesis|null>(null);
 useEffect(()=>{
  if(!('speechSynthesis' in window)||!('SpeechSynthesisUtterance' in window)){setSupported(false);return}
  const synth=window.speechSynthesis;engine.current=synth;setSupported(true);
  const refresh=()=>setVoiceName(chooseRussianVoice(synth.getVoices())?.name||'');
  const leave=()=>{current.current=null;synth.cancel();setSpeaking(null)};
  refresh();synth.addEventListener('voiceschanged',refresh);window.addEventListener('pagehide',leave);
  return()=>{current.current=null;synth.cancel();synth.removeEventListener('voiceschanged',refresh);window.removeEventListener('pagehide',leave);engine.current=null};
 },[]);
 function stop(){current.current=null;engine.current?.cancel();setSpeaking(null)}
 function speak(raw:string,key:string,rate=slow ? 0.75 : 1){
  const synth=engine.current;
  if(!synth){setMessage('Sintesi vocale non disponibile in questo browser. Prova un altro browser.');return}
  const text=russianText(raw);if(!text)return;
  const voice=chooseRussianVoice(synth.getVoices());
  if(!voice){setMessage('Nessuna voce russa disponibile al momento. Aggiungi una voce russa nelle impostazioni vocali del dispositivo e ricarica la pagina.');return}
  // Cancel the previous utterance instead of building a queue on repeated taps.
  stop();setMessage('');setVoiceName(voice.name);
  const utterance=new SpeechSynthesisUtterance(text);current.current=utterance;
  utterance.voice=voice;utterance.lang=voice.lang;utterance.rate=rate;utterance.pitch=1;utterance.volume=1;
  const finish=()=>{if(current.current===utterance){current.current=null;setSpeaking(null)}};
  utterance.onend=finish;
  utterance.onerror=e=>{if(current.current!==utterance)return;finish();if(e.error!=='canceled'&&e.error!=='interrupted')setMessage(speechError(e.error))};
  setSpeaking(key);
  try{synth.speak(utterance)}catch{finish();setMessage(speechError('unknown'))}
 }
 return {supported,voiceName,message,speaking,slow,setSlow,speak,stop,clearMessage:()=>setMessage('')};
}
