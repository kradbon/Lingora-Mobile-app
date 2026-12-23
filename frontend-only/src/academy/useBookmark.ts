import {useEffect,useRef,useState} from 'react';
import {Platform} from 'react-native';
import {UNSTABLE_usePreventRemove as usePreventRemove,useNavigation} from '@react-navigation/native';
import type {Bookmark} from './resume';
import {useAcademy} from './state';

export function useBookmark(initial:Bookmark|null){
  const {writeBookmark}=useAcademy();
  const navigation=useNavigation();
  const stored=useRef(initial);
  const latest=useRef(initial);
  const pending=useRef<Promise<void>|null>(null);
  const [status,setStatus]=useState<'saved'|'saving'|'failed'>('saved');
  const [leave,allowExit]=useState(false);

  // Start immediately. If the user types faster than storage, persist only the
  // most recent edit after each in-flight write.
  async function drain(){
    setStatus('saving');
    try{
      while(stored.current!==latest.current){
        const value=latest.current;
        await writeBookmark(stored.current,value);
        stored.current=value;
      }
      setStatus('saved');
    }catch{setStatus('failed')}
  }
  function save(next:Bookmark|null){
    latest.current=next;
    if(!pending.current)pending.current=drain().finally(()=>{pending.current=null});
  }
  usePreventRemove(!leave&&status!=='saved',async({data})=>{
    await pending.current;
    if(stored.current===latest.current)navigation.dispatch(data.action);
  });
  useEffect(()=>{
    if(leave)navigation.goBack();
  },[leave,navigation]);
  useEffect(()=>{
    if(Platform.OS!=='web'||status==='saved'||leave)return;
    const warn=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue=true};
    window.addEventListener('beforeunload',warn);
    return ()=>window.removeEventListener('beforeunload',warn);
  },[status,leave]);
  return {save,status,retry:()=>save(latest.current),discard:()=>allowExit(true)};
}
