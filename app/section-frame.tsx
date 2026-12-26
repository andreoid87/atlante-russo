'use client';
import {useState} from 'react';
import type {Section} from './seed';
import {DuplicateButton} from './duplicate-button';
export function SectionFrame({section,autoRename,onRename,onDelete,onDuplicate,onStart,onMove,onEnd,onNudge}:{section:Section;autoRename:boolean;onRename:(title:string)=>void;onDelete:()=>void;onDuplicate:()=>void;onStart:(e:React.PointerEvent,mode:'move'|'resize')=>void;onMove:(e:React.PointerEvent)=>void;onEnd:()=>void;onNudge:(mode:'move'|'resize',dx:number,dy:number)=>void}){
 const [editing,setEditing]=useState(autoRename);
 const keys=(e:React.KeyboardEvent,mode:'move'|'resize')=>{if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();onNudge(mode,e.key==='ArrowLeft'?-10:e.key==='ArrowRight'?10:0,e.key==='ArrowUp'?-10:e.key==='ArrowDown'?10:0)};
 return <section className="section-frame" aria-label={'Sezione '+section.title} style={{left:section.x,top:section.y,width:section.width,height:section.height}}>
 <div className="section-heading"><button className="section-grab" aria-label={'Sposta la sezione '+section.title} title="Trascina per spostare la sezione e le sue carte" onPointerDown={e=>onStart(e,'move')} onPointerMove={onMove} onPointerUp={onEnd} onPointerCancel={onEnd} onKeyDown={e=>keys(e,'move')}>⠿</button>
 {editing?<input autoFocus defaultValue={section.title} aria-label="Nome della sezione" maxLength={120} onBlur={e=>{onRename(e.currentTarget.value.trim()||section.title);setEditing(false)}} onKeyDown={e=>{e.stopPropagation();if(e.key==='Enter'){e.preventDefault();e.currentTarget.blur()}if(e.key==='Escape'){e.currentTarget.value=section.title;e.currentTarget.blur()}}}/>:<button className="section-title" title="Rinomina sezione" onClick={()=>setEditing(true)}>{section.title}</button>}
 <DuplicateButton label={'Duplica la sezione '+section.title} onClick={onDuplicate}/><button className="delete-direct" aria-label={'Elimina la sezione '+section.title+' mantenendo le carte'} title="Elimina sezione; le carte restano" onClick={onDelete}>×</button></div>
 <button className="section-resize" aria-label={'Ridimensiona la sezione '+section.title} title="Trascina per ridimensionare; puoi anche usare le frecce" onPointerDown={e=>onStart(e,'resize')} onPointerMove={onMove} onPointerUp={onEnd} onPointerCancel={onEnd} onKeyDown={e=>keys(e,'resize')}>⌟</button>
 </section>;
}
