import {createContext,useContext,useMemo} from 'react';
import {type CoursePack} from '@core';
import {bundled} from './courseStore';

type Language='fa'|'en'|'zh';
export function courseText(pack:CoursePack,lang:Language){
  return {pack,lang,msg:(key:string)=>pack.messages[key]![lang]};
}
export type CourseText=ReturnType<typeof courseText>;
export const CourseContext=createContext<CourseText|null>(null);
export function useCourseText(){
  const text=useContext(CourseContext);
  const lang=document.documentElement.lang;
  return useMemo(()=>text??courseText(bundled,lang.startsWith('fa')?'fa':lang.startsWith('zh')?'zh':'en'),[text,lang]);
}
