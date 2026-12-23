import raw from './course.json';
import type {Language} from '../i18n/types';

export type Copy = Record<Language,string>;
type Base = {
  id:string; version:number; code:string; answer:string; prompt:Copy; hints:Copy[]; why:Copy;
};
export type Question = Base & (
  | {kind:'choice';choices:{value:string;feedback?:Copy}[]}
  | {kind:'order';order:number[]}
  | {kind:'predict'|'transfer';choices?:never}
);
export type Lesson = {
  id:string; version:number; minutes:number; requires:string[]; title:Copy; goal:Copy;
  recall:Copy; concept:Copy; summary:Copy; references:string[];
  steps:{line:string;memory:string;output:string;note:Copy}[];
  exercises:Question[];
};
export const lessons = raw as Lesson[];
export const questions = lessons.flatMap(lesson=>lesson.exercises);
export type Evidence = {
  // Owner and content version are the parent storage key and question key.
  events?:ReadonlyArray<{id:string;at:number;correct:boolean;assisted:boolean}>;
  attempts:number; completed:boolean; independent:boolean; level:number; due:number;
  missed:number; assisted:boolean; retained:number; hints?:number;
};
export type Progress = Record<string,Evidence>;
export const keyOf = (q:Question)=>q.id+'.v'+q.version;
export const day = 86400000;
const intervals = [1,3,7,14,30];
const retryDelay = 10 * 60 * 1000;
// Reveal a hint only after saving it. Reading help is not an answer attempt.
export function reveal(prev:Evidence|undefined, hints:number, now:number):Evidence {
  const pending = prev && now < prev.due;
  return {
    attempts:prev?.attempts??0, completed:!!prev?.completed, independent:!!prev?.independent,
    missed:prev?.missed??0, retained:prev?.retained??0,
    assisted:true, hints:Math.max(hints,pending ? prev.hints??0 : 0), level:0,
    due:pending ? Math.min(prev.due, now+retryDelay) : now+retryDelay,
  };
}
// Delays are elapsed time in UTC. Early repetitions never push a review back.
// Order exercises submit a sequence of line numbers. The PHP stays in the fixture.
export function grade(q: Question, input:string) {
  if(q.kind==='order')return input===q.order.map((_,i)=>i+1).join(',');
  return input === q.answer;
}
export function record(prev:Evidence|undefined,correct:boolean,hinted:boolean,now:number):Evidence {
  const due = Boolean(prev && now>=prev.due);
  const clean = correct && !hinted && (!prev?.assisted || due);
  const delayed = Boolean(clean && due && prev?.completed && prev.level>0);
  const level = !clean ? 0 : delayed ? Math.min(intervals.length,prev!.level+1) : prev && !due ? prev.level : 1;
  const next = now + (level===0 ? retryDelay : intervals[level-1]*day);
  return {
    attempts:(prev?.attempts??0)+1,
    completed:!!prev?.completed||correct,
    independent:!!prev?.independent || (clean && (!prev || due)),
    missed:(prev?.missed??0)+Number(!correct),
    assisted:!correct, retained:(prev?.retained??0)+Number(delayed),
    level, due:prev && !due ? Math.min(prev.due,next) : next,
  };
}
export function dueQuestions(p:Progress,now:number) {
  return questions.filter(q=>p[keyOf(q)]?.due<=now).sort((a,b)=>p[keyOf(a)].due-p[keyOf(b)].due);
}
export function finished(l:Lesson,p:Progress) {return l.exercises.every(q=>p[keyOf(q)]?.completed);}
export function decode(raw:string|null):Progress {
  if(raw===null)return {};
  const data=JSON.parse(raw);
  if(!data || typeof data!=='object'||Array.isArray(data))throw Error('Invalid progress');
  for(const e of Object.values(data) as Evidence[]) {
    if(!e || ![e.attempts,e.level,e.due,e.missed,e.retained].every(n=>Number.isSafeInteger(n)&&n>=0)
      || (e.hints!==undefined && (!Number.isSafeInteger(e.hints)||e.hints<0))
      || e.level>intervals.length || e.due>8640000000000000 || ![e.completed,e.independent,e.assisted].every(b=>typeof b==='boolean'))
      throw Error('Invalid evidence');
    if(e.events!==undefined && (!Array.isArray(e.events)||e.events.length>e.attempts||
       e.events.some(v=>!v||typeof v.id!=='string'||!Number.isSafeInteger(v.at)||v.at<0||
       typeof v.correct!=='boolean'||typeof v.assisted!=='boolean')||
       new Set(e.events.map(v=>v.id)).size!==e.events.length))throw Error('Invalid attempt history');
  }
  return data;
}
