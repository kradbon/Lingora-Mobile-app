import React from 'react';
import Svg,{Path,Circle,G} from 'react-native-svg';

// Folded L and a cursor. The same paths drive launcher assets.
import markPaths from './mark.json';
export function Mark({size=36}:{size?:number}){
  return <Svg width={size} height={size} viewBox="0 0 40 40"><Path fill="#603FDC" d="M11 0H29Q40 0 40 11V29Q40 40 29 40H11Q0 40 0 29V11Q0 0 11 0"/>{markPaths.map(([fill,d])=><Path key={fill} fill={fill} d={d}/>)}</Svg>
}

export function StackArt({size}:{size:number}){
  return <Svg width={size} height={size} viewBox="0 0 168 168" accessible={false}>
    <G stroke="#B2AAFF" opacity=".55" strokeWidth="1" fill="none">
      <Path d="M5 78L83 34 162 78 84 123Z M5 106L83 62 162 106 84 151Z M84 14V158" strokeDasharray="3 5"/>
      <Circle cx="84" cy="85" r="76" strokeDasharray="2 7"/>
    </G>
    {[46,24,2].map((y,i)=><G key={i} transform={'translate(0 '+y+')'}>
      <Path fill={['#2B207F','#4333B1','#937DF9'][i]} d="M22 64v8q0 4 4 6l53 30q5 3 10 0l53-30q4-2 4-6v-8Z"/>
      <Path fill={['#5244D8','#8874F8','#E3DFFF'][i]} d="M26 59l53-30q5-3 10 0l53 30q8 5 0 10l-53 30q-5 3-10 0L26 69q-8-5 0-10"/>
      <Path stroke="#FFF" strokeWidth="1.4" fill="none" opacity=".65" d="M24 68l55 31q5 3 10 0l55-31"/>
    </G>)}
    <Path d="M70 54L50 65l20 11m28-22 20 11-20 11M91 47 77 83" stroke="#5033BC" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
    <Path d="M128 9q0 15 14 16-14 1-14 16-2-15-15-16 13-1 15-16M25 100q0 10 10 11-10 1-10 11-1-10-10-11 9-1 10-11" fill="#71F5EF"/>
    <Circle cx="39" cy="33" r="4" fill="#FFF"/><Circle cx="140" cy="124" r="3" fill="#FFF"/>
  </Svg>
}
