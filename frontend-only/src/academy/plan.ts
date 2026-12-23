import {keyOf,questions,type Progress} from './engine';

export const experienceLevels=['newCoder','someCode','knowPHP'] as const;
export const goals=['readCode','buildCode'] as const;
export const dailyMinutes=[5,10,15] as const;
export type Plan={
  experience:typeof experienceLevels[number];
  goal:typeof goals[number];
  minutes:typeof dailyMinutes[number];
  focus:'output'|'strings'|'apply'|null;
};
export type PlanSetting=Plan|'skipped'|null;
export const initialPlan:Plan={experience:'newCoder',goal:'readCode',minutes:5,focus:null};

export function readPlan(raw:string|null):PlanSetting{
  if(raw===null)return null;
  const value=JSON.parse(raw);
  if(value==='skipped')return value;
  if(!value||!experienceLevels.includes(value.experience)||!goals.includes(value.goal)||
    !dailyMinutes.includes(value.minutes)||![null,'output','strings','apply'].includes(value.focus))
    throw Error('Invalid study plan');
  return value;
}

// A diagnostic suggests practice only. It never writes lesson evidence.
export function recommendation(plan:Plan){
  if(plan.focus==='output')return 'outputTip';
  if(plan.focus==='strings')return 'stringsTip';
  if(plan.goal==='buildCode')return plan.experience==='newCoder'&&plan.focus!=='apply'?'draftTip':'applyTip';
  if(plan.focus==='apply'||plan.experience==='knowPHP')return 'predictTip';
  return plan.experience==='newCoder'?'traceTip':'predictTip';
}

// Allow about two minutes per exercise including the walkthrough.
export const dailyTarget=(plan:Plan)=>Math.floor(plan.minutes/2);
export function dailyPractice(plan:Plan,progress:Progress,now:number){
  const midnight=new Date(now);
  midnight.setHours(0,0,0,0);
  const start=midnight.getTime();
  const solved=questions.filter(q=>progress[keyOf(q)]?.events?.some(
    event=>event.correct&&event.at>=start&&event.at<=now
  )).length;
  return {solved,target:dailyTarget(plan)};
}
