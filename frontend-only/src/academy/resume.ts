import {finished,grade,keyOf,lessons,type Lesson,type Progress,type Question} from './engine';

export type Answer = {
  question:string;
  attempts:number;
  input:string;
  hints:number;
  event?:string;
};
export type Bookmark = {lesson:string} & ({line:number}|Answer);
export const lessonKey=(l:Lesson)=>l.id+'.v'+l.version;
export const resumeKey=(owner:string)=>owner+'.resume.v1';

export function startAnswer(q:Question,p:Progress,now:number):Answer {
  const prev=p[keyOf(q)];
  return {question:keyOf(q),attempts:prev?.attempts??0,input:'',
    hints:prev?.due>now?Math.min(prev.hints??0,q.hints.length):0};
}

function validInput(q:Question,input:string){
  if(typeof input!=='string'||input.length>128)return false;
  if(!input)return true;
  if(q.kind==='choice')return q.choices.some(c=>c.value===input);
  if(q.kind==='order'){
    const lines=input.split(',');
    return new Set(lines).size===lines.length && lines.every(s=>q.order.some(i=>String(i)===s));
  }
  return !/[\r\n]/.test(input);
}

// Keep obsolete versions on disk. Never reinterpret their indices in a new lesson.
export function readBookmarks(raw:string|null):Bookmark[]{
  if(raw===null)return [];
  const list=JSON.parse(raw);
  if(!Array.isArray(list))throw Error('Invalid bookmarks');
  for(const b of list){
    if(!b||typeof b.lesson!=='string')throw Error('Invalid lesson');
    const lesson=lessons.find(l=>lessonKey(l)===b.lesson);
    if('line' in b){
      if('question' in b||!Number.isSafeInteger(b.line)||b.line<0||(lesson&&!lesson.steps[b.line]))
        throw Error('Invalid walkthrough');
    }else{
      const q=lesson?.exercises.find(q=>keyOf(q)===b.question);
      if(typeof b.question!=='string'||typeof b.input!=='string'||
        !Number.isSafeInteger(b.attempts)||b.attempts<0||!Number.isSafeInteger(b.hints)||b.hints<0||
        (b.event!==undefined&&typeof b.event!=='string')||
        (q&&(!validInput(q,b.input)||b.hints>q.hints.length)))throw Error('Invalid answer');
    }
  }
  return list;
}

// Progress is authoritative even if the process stopped between grading and autosave.
export function restore(b:Bookmark,p:Progress){
  const lesson=lessons.find(l=>lessonKey(l)===b.lesson);
  if(!lesson||lesson.requires.some(id=>!finished(lessons.find(l=>l.id===id)!,p)))return null;
  if('line' in b)return {lesson,index:-1,bookmark:b};
  const index=lesson.exercises.findIndex(q=>keyOf(q)===b.question);
  const evidence=p[b.question];
  if(index<0||b.attempts!==(evidence?.attempts??0)||
    lesson.exercises.slice(0,index).some(q=>!p[keyOf(q)]?.completed))return null;
  if(b.event!==undefined){
    const events=evidence?.events;
    const last=events?.[events.length-1];
    if(!last||last.id!==b.event||last.correct!==grade(lesson.exercises[index],b.input))return null;
  }
  return {lesson,index,bookmark:b};
}

// Replace only the snapshot this editor opened. Divergent edits in other tabs
// remain accessible from the outline. Identical snapshots share one entry.
export function revise(list:Bookmark[],before:Bookmark|null,after:Bookmark|null,p:Progress){
  const replaced=JSON.stringify(before),saved=JSON.stringify(after);
  const keep=list.filter(b=>{
    if('question' in b && p[b.question]?.attempts>b.attempts)return false;
    const value=JSON.stringify(b);
    return value!==replaced&&value!==saved;
  });
  if(!after||('question' in after&&p[after.question]?.attempts>after.attempts))return keep;
  return [after,...keep];
}
