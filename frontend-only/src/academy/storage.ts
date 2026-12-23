import {Platform} from 'react-native';

// Native screens share a JS runtime. In Chrome the lock is shared across tabs.
const queue = new Map<string,Promise<unknown>>();
export async function serialize<T>(key:string, write:()=>Promise<T>):Promise<T> {
  if (Platform.OS==='web' && navigator.locks) return navigator.locks.request(key,write);
  const previous=queue.get(key)??Promise.resolve();
  const pending=previous.then(write,write);
  queue.set(key,pending);
  try { return await pending; }
  finally { if(queue.get(key)===pending)queue.delete(key); }
}

export class StaleExercise extends Error {}
