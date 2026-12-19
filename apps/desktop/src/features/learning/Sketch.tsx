import {useRef} from 'react'
import {MessageSquare,FileCode,CheckCheck,Brain,Folder,FolderOpen,FileText,MousePointer2,Monitor,TriangleAlert,SquareTerminal,GitCommitHorizontal,GitBranch,GitMerge,Calculator,TestTube2,ListChecks,Package,KeyRound,Globe,HardDrive,Server,Archive,Clipboard,Eye,Clock,Table2,ChartColumn,Users,BookOpen,SquareCheck,Lock,Wallet,Plus,Download,Code2,Search} from 'lucide-react'
import {useMemo} from 'react';
import {useCourseText,type CourseText} from './CourseText';

function createSketch({msg,lang,pack}:CourseText){
const sketches=[
[msg('Sketch_1'),msg('Sketch_2'),msg('Sketch_3'),msg('Sketch_4'),MessageSquare,Plus,SquareCheck,msg('Sketch_5')],
[msg('Sketch_6'),msg('Sketch_7'),msg('Sketch_8'),msg('Sketch_9'),Brain,Lock,FileCode,msg('Sketch_10')],
[msg('Sketch_11'),'Documents','first-vibe','notes.txt',Folder,FolderOpen,FileText,msg('Sketch_12')],
[msg('Sketch_13'),msg('Sketch_14'),msg('Sketch_15'),msg('Sketch_16'),FolderOpen,Search,CheckCheck,msg('Sketch_17')],
[msg('Sketch_18'),msg('Sketch_19'),msg('Sketch_20'),msg('Sketch_21'),Eye,MousePointer2,Wallet,msg('Sketch_22')],
[msg('Sketch_23'),msg('Sketch_24'),msg('Sketch_25'),msg('Sketch_26'),FileText,MousePointer2,ListChecks,msg('Sketch_27')],
[msg('Sketch_28'),msg('Sketch_29'),msg('Sketch_30'),msg('Sketch_31'),Wallet,TriangleAlert,CheckCheck,msg('Sketch_32')],
[msg('Sketch_33'),msg('Sketch_34'),msg('Sketch_35'),msg('Sketch_36'),Lock,MousePointer2,SquareCheck,msg('Sketch_37')],
[msg('Sketch_38'),'Get-Location','Get-ChildItem',msg('Sketch_39'),FolderOpen,ListChecks,SquareTerminal,msg('Sketch_40')],
[msg('Sketch_41'),msg('Sketch_42'),'git add','git commit',FileCode,Clipboard,GitCommitHorizontal,msg('Sketch_43')],
[msg('Sketch_44'),msg('Sketch_45'),msg('Sketch_46'),msg('Sketch_47'),Clock,Table2,Download,msg('Sketch_48')],
[msg('Sketch_49'),msg('Sketch_50'),msg('Sketch_51'),msg('Sketch_52'),Wallet,Calculator,CheckCheck,msg('Sketch_53')],
[msg('Sketch_54'),msg('Sketch_55'),msg('Sketch_56'),msg('Sketch_57'),TestTube2,Calculator,TriangleAlert,msg('Sketch_58')],
[msg('Sketch_59'),msg('Sketch_60'),msg('Sketch_61'),msg('Sketch_62'),Eye,MousePointer2,Wallet,msg('Sketch_63')],
[msg('Sketch_64'),'test_budget.py','import','budget.py',ListChecks,Code2,FileCode,msg('Sketch_65')],
[msg('Sketch_66'),msg('Sketch_67'),msg('Sketch_68'),msg('Sketch_69'),ListChecks,FileCode,CheckCheck,msg('Sketch_70')],
[msg('Sketch_71'),msg('Sketch_72'),msg('Sketch_73'),msg('Sketch_74'),GitBranch,GitCommitHorizontal,GitMerge,msg('Sketch_75')],
[msg('Sketch_76'),msg('Sketch_77'),msg('Sketch_78'),msg('Sketch_79'),Table2,CheckCheck,ChartColumn,msg('Sketch_80')],
[msg('Sketch_81'),msg('Sketch_82'),'SKILL.md',msg('Sketch_83'),MessageSquare,BookOpen,TestTube2,msg('Sketch_84')],
[msg('Sketch_85'),msg('Sketch_86'),msg('Sketch_87'),msg('Sketch_88'),Monitor,KeyRound,Server,msg('Sketch_89')],
[msg('Sketch_90'),msg('Sketch_91'),'127.0.0.1',msg('Sketch_92'),Globe,HardDrive,Server,msg('Sketch_93')],
[msg('Sketch_94'),msg('Sketch_95'),msg('Sketch_96'),msg('Sketch_97'),GitCommitHorizontal,Archive,FolderOpen,msg('Sketch_98')],
[msg('Sketch_99'),msg('Sketch_100'),msg('Sketch_101'),msg('Sketch_102'),Package,Users,ChartColumn,msg('Sketch_103')]
] as const
function Sketch({index}:{index:number}){
 const ref=useRef<HTMLDialogElement>(null)
 const row=sketches[index];if(!row)return null
 const [title,a,b,c,A,B,C,caption]=row
 const drawing=<span className="sketch-art"><strong>{title}</strong><span className="sketch-panels">{[A,B,C].map((Icon,j)=><span key={j}><svg viewBox="0 0 170 92" aria-hidden="true"><rect x="14" y="5" width="142" height="82" rx="14" fill={['#dbe8ff','#fcebd3','#cceee4'][j]}/><circle cx="85" cy="46" r="32" fill="#ffffffc9"/><Icon x="65" y="26" width="40" height="40" strokeWidth="1.7" color={['#355eb3','#98511d','#096d5d'][j]}/></svg><b dir="auto">{[a,b,c][j]}</b></span>)}</span></span>
 return <figure className="sketch"><button aria-label={msg('Sketch_104')+title} onClick={()=>ref.current?.showModal()}>{drawing}</button><figcaption>{caption}</figcaption><dialog ref={ref} onClick={()=>ref.current?.close()}>{drawing}<button>{msg('Sketch_105')}</button></dialog></figure>
}
return {Sketch};
}
function useLocalized(){const text=useCourseText();return useMemo(()=>createSketch(text),[text])}
export function Sketch(props:Parameters<ReturnType<typeof createSketch>["Sketch"]>[0]){const View=useLocalized().Sketch;return <View {...props}/>}
