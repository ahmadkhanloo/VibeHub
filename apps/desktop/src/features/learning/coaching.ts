// The labels form a short diagram. The last field is observable evidence of learning.
type Lesson = readonly [title:string, steps:readonly string[], explanation:string, exercise:string, evidence:string];

export function getCoaching(msg:(key:string)=>string):Record<string,Lesson>{return {
 'runtime-lab': [msg('Lab_27'), [msg('Lab_28'), msg('Lab_29'), msg('Lab_30'), msg('Lab_31')], msg('Lab_32'), msg('Lab_33'), msg('Lab_34')],
 'storage-lab': [msg('Lab_35'), [msg('Lab_36'), msg('Lab_37'), msg('Lab_38'), msg('Lab_39')], msg('Lab_40'), msg('Lab_41'), msg('Lab_42')],
 'vibe-intro': [
  msg('coaching_1'), [msg('coaching_2'),msg('coaching_3'),msg('coaching_4'),msg('coaching_5')],
  msg('coaching_6'),
  msg('coaching_7'),
  msg('coaching_8')
 ],
 'agent-model-basics': [
  msg('coaching_9'),[msg('coaching_10'),msg('coaching_11'),msg('coaching_12'),msg('coaching_13')],
  msg('coaching_14'),
  msg('coaching_15'),
  msg('coaching_16')
 ],
 'files-and-projects': [
  msg('coaching_17'),[msg('coaching_18'),msg('coaching_19'),msg('coaching_20'),msg('coaching_21')],
  msg('coaching_22'),
  msg('coaching_23'),
  msg('coaching_24')
 ],
 'desktop-agent-basics': [
  msg('coaching_25'),[msg('coaching_26'),msg('coaching_27'),msg('coaching_28'),msg('coaching_29')],
  msg('coaching_30'),
  msg('coaching_31'),
  msg('coaching_32')
 ],
 'cards-session-1': [
  msg('coaching_33'),[msg('coaching_34'),msg('coaching_35'),msg('coaching_36'),msg('coaching_37')],
  msg('coaching_38'),
  msg('coaching_39'),
  msg('coaching_40')
 ],
 'first-project': [
  msg('coaching_41'),[msg('coaching_42'),msg('coaching_43'),msg('coaching_44'),msg('coaching_45')],
  msg('coaching_46'),
  msg('coaching_47'),
  msg('coaching_48')
 ],
 'design-basics': [
  msg('coaching_49'),[msg('coaching_50'),msg('coaching_51'),msg('coaching_52'),msg('coaching_53')],
  msg('coaching_54'),
  msg('coaching_55'),
  msg('coaching_56')
 ],
 'cards-session-2': [
  msg('coaching_57'),[msg('coaching_58'),msg('coaching_59'),msg('coaching_60'),msg('coaching_61')],
  msg('coaching_62'),
  msg('coaching_63'),
  msg('coaching_64')
 ],
 'cli-basics': [
  msg('coaching_65'),[msg('coaching_66'),msg('coaching_67'),msg('coaching_68'),msg('coaching_69')],
  msg('coaching_70'),
  msg('coaching_71'),
  msg('coaching_72')
 ],
 'git-first-commit': [
  msg('coaching_73'),[msg('coaching_74'),msg('coaching_75'),msg('coaching_76'),msg('coaching_77')],
  msg('coaching_78'),
  msg('coaching_79'),
  msg('coaching_80')
 ],
 'cards-session-3': [
  msg('coaching_81'),[msg('coaching_82'),msg('coaching_83'),msg('coaching_84'),msg('coaching_85')],
  msg('coaching_86'),
  msg('coaching_87'),
  msg('coaching_88')
 ],
 'programming-basics': [
  msg('coaching_89'),[msg('coaching_90'),msg('coaching_91'),msg('coaching_92'),msg('coaching_93')],
  msg('coaching_94'),
  msg('coaching_95'),
  msg('coaching_96')
 ],
 'testing-basics': [
  msg('coaching_97'),[msg('coaching_98'),msg('coaching_99'),msg('coaching_100'),msg('coaching_101')],
  msg('coaching_102'),
  msg('coaching_103'),
  msg('coaching_104')
 ],
 'cards-session-4': [
  msg('coaching_105'),[msg('coaching_106'),msg('coaching_107'),msg('coaching_108'),msg('coaching_109')],
  msg('coaching_110'),
  msg('coaching_111'),
  msg('coaching_112')
 ],
 'python-project-layout': [
  msg('coaching_113'),[msg('coaching_114'),msg('coaching_115'),msg('coaching_116'),msg('coaching_117')],
  msg('coaching_118'),
  msg('coaching_119'),
  msg('coaching_120')
 ],
 'clean-code': [
  msg('coaching_121'),[msg('coaching_122'),msg('coaching_123'),msg('coaching_124'),msg('coaching_125')],
  msg('coaching_126'),
  msg('coaching_127'),
  msg('coaching_128')
 ],
 'git-agent-github': [
  msg('coaching_129'),[msg('coaching_130'),msg('coaching_131'),msg('coaching_132'),msg('coaching_133')],
  msg('coaching_134'),
  msg('coaching_135'),
  msg('coaching_136')
 ],
 'cards-session-5': [
  msg('coaching_137'),[msg('coaching_138'),msg('coaching_139'),msg('coaching_140')],
  msg('coaching_141'),
  msg('coaching_142'),
  msg('coaching_143')
 ],
 'skill-basics': [
  msg('coaching_144'),[msg('coaching_145'),msg('coaching_146'),msg('coaching_147')],
  msg('coaching_148'),
  msg('coaching_149'),
  msg('coaching_150')
 ],
 'external-model-api': [
  msg('coaching_151'),[msg('coaching_152'),msg('coaching_153'),msg('coaching_154'),msg('coaching_155')],
  msg('coaching_156'),
  msg('coaching_157'),
  msg('coaching_158')
 ],
 'config-deploy': [
  msg('coaching_159'),[msg('coaching_160'),msg('coaching_161'),msg('coaching_162'),msg('coaching_163')],
  msg('coaching_164'),
  msg('coaching_165'),
  msg('coaching_166')
 ],
 'release-basics': [
  msg('coaching_167'),[msg('coaching_168'),msg('coaching_169'),msg('coaching_170'),msg('coaching_171')],
  msg('coaching_172'),
  msg('coaching_173'),
  msg('coaching_174')
 ],
 'cards-session-6': [
  msg('coaching_175'),[msg('coaching_176'),msg('coaching_177'),msg('coaching_178'),msg('coaching_179')],
  msg('coaching_180'),
  msg('coaching_181'),
  msg('coaching_182')
 ]
};
}
