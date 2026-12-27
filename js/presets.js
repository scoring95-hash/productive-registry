// 5 Universal Smart Onboarding Presets (1-click setup, editable anytime without data loss)

import { uid, todayKey, addDays } from './constants.js';

export const PRESET_LIST = [
  {
    id: 'jee-boards',
    name: 'JEE / Competitive + Class 12 Boards',
    shortName: 'JEE + Boards',
    badge: 'Full Preset',
    icon: 'bolt',
    color: '#0f6a56',
    tagline: 'PCM + English + PE, PW lecture cap (max 2/day), same-day DPP gate, 80/20 Class 11 bridge, 3-phase roadmap & 14-day Test-Lock.',
  },
  {
    id: 'boards-only',
    name: 'Boards Only (Class 10 or 11–12)',
    shortName: 'Boards Only',
    badge: 'School Exams',
    icon: 'book',
    color: '#2856a3',
    tagline: 'Streamlined for board exams: NCERT chapter tracker, sample papers, answer-writing checks, revision queue & exam countdowns.',
  },
  {
    id: 'junior-student',
    name: 'Junior Student (Class 5–9)',
    shortName: 'Junior (5–9)',
    badge: 'Friendly & Light',
    icon: 'star',
    color: '#c77d19',
    tagline: 'Low-pressure homework checklist, school subjects, daily reading & practice blocks, and cheerful streak badges.',
  },
  {
    id: 'discipline-lifestyle',
    name: 'Pure Discipline & Lifestyle',
    shortName: 'Lifestyle',
    badge: 'Non-Student',
    icon: 'compass',
    color: '#147a87',
    tagline: 'Zero school or exam jargon. Daily routine blocks, skill practice, podcasts & books with takeaway actions, gym & MVD streak protection.',
  },
  {
    id: 'blank',
    name: 'Blank / Build From Scratch',
    shortName: 'Blank',
    badge: 'Minimal',
    icon: 'sliders',
    color: '#4f5a57',
    tagline: 'Starts completely empty so you toggle on only the exact modules, blocks, and custom labels you want.',
  },
];

function makeEmptyDailyLog() {
  return {
    energy: null, // 'high' | 'normal' | 'low' | null
    mvdActive: false,
    mvdCompleted: false,
    blockMinutes: {}, // { blockId: number }
    tasksDone: {}, // { taskId: boolean }
    habitDone: {}, // { habitId: boolean }
    guardrail: {
      consumed: 0,
      produced: 0,
      consumedMinutes: 0,
      producedMinutes: 0,
      entries: [], // { id, type: 'consume'|'produce', title, minutes, category, takeawayDone, takeawayNote, ts }
    },
    capMinutes: {}, // { budgetId: number }
    notes: '',
  };
}

export function buildPresetConfig(presetId) {
  const today = todayKey();

  if (presetId === 'jee-boards') {
    return {
      presetId: 'jee-boards',
      modules: {
        blocks: true,
        trackers: true,
        guardrail: true,
        logs: true,
        recall: true,
        budget: true,
        insights: true,
      },
      labels: {
        today: 'Today',
        trackers: 'Syllabus',
        logs: 'Tests & Errors',
        recall: 'Recall',
        insights: 'Insights',
        customize: 'Customize',
        blockSection: 'Daily 3-Block Routine',
        trackerUnit: 'Chapter',
        primaryGroup: 'Class 12 (80%)',
        secondaryGroup: 'Class 11 Bridge (20%)',
        trackerStatuses: ['Not Started', 'In Progress', 'Needs Practice', 'Done'],
        habitSection: 'Daily Non-Negotiables',
        logTitle: 'Test Log',
        mistakeTitle: 'Error Log',
        consumeLabel: 'PW Lecture',
        produceLabel: 'Same-Day DPP',
        ratioHint: 'Max 2 PW lectures/day · 1 Same-Day DPP per lecture',
        mvdLabel: '2 hrs focused minimum (1 DPP + 15m Recall + brief review)',
        roadmapTitle: '3-Phase Year Roadmap',
      },
      features: {
        showBridgeSplit: true,
        showRoadmap: true,
        showTestLock: true,
        showExamCountdowns: true,
        showSamplePapers: false,
        showTakeawayCheckbox: false,
        friendlyBadges: false,
        energyCheckIn: true,
        autoRollover: true,
      },
      rules: {
        mvdMinutes: 120,
        weeklyResetDay: 0, // Sunday
        recallIntervals: [1, 3, 7, 21],
        guardrailMaxDailyConsume: 2,
        guardrailUnit: 'count', // 'count' | 'minutes'
        guardrailRatio: 1, // 1 DPP per 1 lecture
        guardrailStrictCap: true,
        guardrailActionMinutes: 45,
        testLockCycleDays: 14,
        testLockNextDate: addDays(today, 10),
        defaultPomodoroWork: 50,
        defaultPomodoroBreak: 10,
      },
      blocks: [
        { id: 'blk_jee_1', name: 'Block 1 · Core Lectures & Notes', targetMin: 180, color: '#0f6a56', icon: 'play', startTime: '08:30', mvdEssential: false },
        { id: 'blk_jee_2', name: 'Block 2 · Active Solving (DPP + PYQs)', targetMin: 180, color: '#2856a3', icon: 'bolt', startTime: '12:00', mvdEssential: true },
        { id: 'blk_jee_3', name: 'Block 3 · Boards + Bridge / Recall', targetMin: 90, color: '#c77d19', icon: 'brain', startTime: '19:30', mvdEssential: true },
      ],
      categories: [
        { id: 'sub_phy', name: 'Physics', color: '#0f6a56', icon: 'bolt', group: 'Core PCM' },
        { id: 'sub_chem', name: 'Chemistry', color: '#147a87', icon: 'leaf', group: 'Core PCM' },
        { id: 'sub_math', name: 'Mathematics', color: '#2856a3', icon: 'target', group: 'Core PCM' },
        { id: 'sub_eng', name: 'English', color: '#7a4557', icon: 'book', group: 'Boards' },
        { id: 'sub_pe', name: 'Physical Education', color: '#5f7430', icon: 'dumbbell', group: 'Boards' },
      ],
      trackerItems: [
        // Pre-loaded Class 11 Bridge — DONE
        { id: 'tr_b_mole', categoryId: 'sub_chem', title: 'Mole Concept', tier: 'secondary', status: 'Done', progress: 100, notes: 'Class 11 Bridge foundation complete.', practiceMin: 180, updatedAt: today },
        { id: 'tr_b_bond', categoryId: 'sub_chem', title: 'Chemical Bonding', tier: 'secondary', status: 'Done', progress: 100, notes: 'VSEPR & MOT revised.', practiceMin: 210, updatedAt: today },
        { id: 'tr_b_vec', categoryId: 'sub_phy', title: 'Vectors', tier: 'secondary', status: 'Done', progress: 100, notes: 'Dot & cross product solid.', practiceMin: 120, updatedAt: today },
        { id: 'tr_b_bcalc', categoryId: 'sub_math', title: 'Basic Calculus', tier: 'secondary', status: 'Done', progress: 100, notes: 'Kinematics & differentiation ready.', practiceMin: 150, updatedAt: today },
        { id: 'tr_b_balg', categoryId: 'sub_math', title: 'Basic Algebra', tier: 'secondary', status: 'Done', progress: 100, notes: 'Quadratics & logs done.', practiceMin: 150, updatedAt: today },
        // Pre-loaded Class 11 Bridge — PENDING
        { id: 'tr_b_goc', categoryId: 'sub_chem', title: 'GOC (General Organic Chemistry)', tier: 'secondary', status: 'Not Started', progress: 0, notes: 'High priority before Class 12 Organic.', practiceMin: 0, updatedAt: today },
        { id: 'tr_b_iso', categoryId: 'sub_chem', title: 'Isomerism', tier: 'secondary', status: 'Not Started', progress: 0, notes: 'Schedule after GOC.', practiceMin: 0, updatedAt: today },
        { id: 'tr_b_hyd', categoryId: 'sub_chem', title: 'Hydrocarbons', tier: 'secondary', status: 'Not Started', progress: 0, notes: 'Bridge into Haloalkanes.', practiceMin: 0, updatedAt: today },
        { id: 'tr_b_nlm', categoryId: 'sub_phy', title: "NLM (Newton's Laws of Motion)", tier: 'secondary', status: 'Not Started', progress: 0, notes: 'FBD + friction drills.', practiceMin: 0, updatedAt: today },
        { id: 'tr_b_wep', categoryId: 'sub_phy', title: 'WEP (Work, Energy & Power)', tier: 'secondary', status: 'Not Started', progress: 0, notes: 'Conservation & collisions.', practiceMin: 0, updatedAt: today },
        { id: 'tr_b_lim', categoryId: 'sub_math', title: 'Limits & Derivatives', tier: 'secondary', status: 'Not Started', progress: 0, notes: 'Unlocks Continuity & AOD.', practiceMin: 0, updatedAt: today },
        // Pre-loaded Class 11 Bridge — NEEDS PRACTICE
        { id: 'tr_b_trig', categoryId: 'sub_math', title: 'Trigonometry', tier: 'secondary', status: 'Needs Practice', progress: 55, notes: 'Mixed identity & equation drills needed.', practiceMin: 90, updatedAt: today },
        { id: 'tr_b_func', categoryId: 'sub_math', title: 'Functions', tier: 'secondary', status: 'Needs Practice', progress: 60, notes: 'Domain/range & inverse graphs.', practiceMin: 95, updatedAt: today },
        // Starter Class 12 Core (80% focus)
        { id: 'tr_12_elec', categoryId: 'sub_phy', title: 'Electrostatics', tier: 'primary', status: 'In Progress', progress: 45, notes: 'Gauss law NCERT + PYQs.', practiceMin: 160, updatedAt: today },
        { id: 'tr_12_sol', categoryId: 'sub_chem', title: 'Solutions', tier: 'primary', status: 'In Progress', progress: 50, notes: 'Colligative properties numericals.', practiceMin: 120, updatedAt: today },
        { id: 'tr_12_mat', categoryId: 'sub_math', title: 'Matrices & Determinants', tier: 'primary', status: 'In Progress', progress: 40, notes: 'Board proofs + JEE system problems.', practiceMin: 110, updatedAt: today },
        { id: 'tr_12_eng1', categoryId: 'sub_eng', title: 'Flamingo — Core Prose & Poetry', tier: 'primary', status: 'Not Started', progress: 0, notes: 'Weekly Sunday board slot.', practiceMin: 0, updatedAt: today },
        { id: 'tr_12_pe1', categoryId: 'sub_pe', title: 'Planning & Management of Sports', tier: 'primary', status: 'Not Started', progress: 0, notes: 'Short note cards for Boards.', practiceMin: 0, updatedAt: today },
      ],
      roadmap: [
        { id: 'ph_1', title: 'Phase 1 · Syllabus + Class 11 Bridge (80/20)', window: 'Apr – Sep', goal: 'Complete Class 12 core while closing GOC, NLM, WEP, Limits & Trig drills.', status: 'active', progress: 35 },
        { id: 'ph_2', title: 'Phase 2 · Full Revision + PYQs & Pre-Boards', window: 'Oct – Dec', goal: '5-year JEE Main PYQs, NCERT line-by-line review, and 14-day Test-Lock sprints.', status: 'upcoming', progress: 0 },
        { id: 'ph_3', title: 'Phase 3 · Mock Sprint & Final Boards Polish', window: 'Jan – Mar', goal: 'Full-length timed mocks, error-log zeroing, English & PE answer writing.', status: 'upcoming', progress: 0 },
      ],
      habits: [
        { id: 'hab_gym', name: 'Gym Training (4–6 PM)', icon: 'dumbbell', color: '#5f7430', slot: '16:00', mvdEssential: false },
        { id: 'hab_sleep', name: 'Sleep 8–9 Hours', icon: 'moon', color: '#3e5466', slot: '22:45', mvdEssential: true },
        { id: 'hab_dpp', name: 'Clear Same-Day DPP Gate', icon: 'check', color: '#0f6a56', slot: '19:00', mvdEssential: true },
        { id: 'hab_tech', name: 'Stay Within Tech/AI Cap', icon: 'smartphone', color: '#b84c35', slot: '21:30', mvdEssential: false },
      ],
      budget: [
        { id: 'bud_sleep', name: 'Sleep', weekdayHours: 8.5, weekendHours: 9, color: '#3e5466', icon: 'moon', isCapped: false },
        { id: 'bud_study', name: 'Focused Blocks (PW + DPP)', weekdayHours: 7.5, weekendHours: 8.5, color: '#0f6a56', icon: 'bolt', isCapped: false },
        { id: 'bud_school', name: 'School / Boards', weekdayHours: 3.5, weekendHours: 1, color: '#2856a3', icon: 'book', isCapped: false },
        { id: 'bud_gym', name: 'Gym (4–6 PM)', weekdayHours: 2, weekendHours: 2, color: '#5f7430', icon: 'dumbbell', isCapped: false },
        { id: 'bud_tech', name: 'Tech / AI Cap', weekdayHours: 1, weekendHours: 1.5, color: '#b84c35', icon: 'smartphone', isCapped: true },
        { id: 'bud_life', name: 'Meals & Reset', weekdayHours: 1.5, weekendHours: 2, color: '#c77d19', icon: 'coffee', isCapped: false },
      ],
      tasks: [
        { id: uid('tsk'), title: 'Watch PW Physics lecture & write concise notes', blockId: 'blk_jee_1', categoryId: 'sub_phy', dueDate: today, done: false, doneDate: null, mvd: false, deferredToReset: false },
        { id: uid('tsk'), title: 'Finish Same-Day DPP (no skipped Qs)', blockId: 'blk_jee_2', categoryId: 'sub_phy', dueDate: today, done: false, doneDate: null, mvd: true, deferredToReset: false },
        { id: uid('tsk'), title: '25-min Class 11 bridge drill: Trigonometry identities', blockId: 'blk_jee_3', categoryId: 'sub_math', dueDate: today, done: false, doneDate: null, mvd: true, deferredToReset: false },
      ],
      recallCards: [
        { id: 'rc_1', prompt: 'Hybridization & bond angle quick check (Chemical Bonding)', answer: 'sp³ 109.5°, sp² 120°, sp 180° — subtract ~2.5° per lone pair.', categoryId: 'sub_chem', nextDue: today, stage: 0, reviews: 0, lastResult: null },
        { id: 'rc_2', prompt: 'Dot vs Cross product geometric meaning (Vectors)', answer: 'a·b = ab cosθ (projection); |a×b| = ab sinθ (parallelogram area).', categoryId: 'sub_phy', nextDue: today, stage: 1, reviews: 1, lastResult: 'good' },
        { id: 'rc_3', prompt: 'Trigo compound identities: sin(2θ) & cos(2θ)', answer: 'sin2θ = 2sinθcosθ; cos2θ = cos²θ−sin²θ = 2cos²θ−1 = 1−2sin²θ.', categoryId: 'sub_math', nextDue: addDays(today, 2), stage: 1, reviews: 1, lastResult: 'shaky' },
      ],
      logs: [
        { id: 'lg_1', type: 'test', date: addDays(today, -4), title: 'Fortnightly Mock #1 (Electrostatics + Solutions)', score: 174, total: 300, accuracy: 78, categoryId: 'sub_phy', errorTag: 'Time Pressure', note: 'Spent too long on 3 lengthy Maths integrals; review skipped chemistry NCERT statements.' },
      ],
      examCountdowns: [
        { id: 'ex_1', title: 'JEE Main Session 1', date: addDays(today, 30), color: '#0f6a56' },
        { id: 'ex_2', title: 'Class 12 Boards', date: addDays(today, 55), color: '#2856a3' },
      ],
      samplePapers: [],
      mistakeTags: ['Concept Gap', 'Silly Mistake', 'Calculation', 'Time Pressure', 'Misread Question'],
      logCategories: ['Podcast', 'Lecture', 'PYQ Set', 'Board Writing', 'Book'],
      dailyLogs: {},
    };
  }

  if (presetId === 'boards-only') {
    return {
      presetId: 'boards-only',
      modules: {
        blocks: true,
        trackers: true,
        guardrail: true,
        logs: true,
        recall: true,
        budget: true,
        insights: true,
      },
      labels: {
        today: 'Today',
        trackers: 'NCERT & Papers',
        logs: 'Answer Log',
        recall: 'Revision',
        insights: 'Insights',
        customize: 'Customize',
        blockSection: 'Daily Study Blocks',
        trackerUnit: 'Chapter',
        primaryGroup: 'Core Chapters',
        secondaryGroup: 'Extra Practice',
        trackerStatuses: ['Not Started', 'Reading', 'Practiced', 'Revised'],
        habitSection: 'Daily Habits',
        logTitle: 'Paper & Answer Log',
        mistakeTitle: 'Review Points',
        consumeLabel: 'Class / Reading',
        produceLabel: 'Written Practice',
        ratioHint: 'Follow every chapter reading with written board-style answers',
        mvdLabel: '60 min minimum (1 written answer set + 10m revision)',
        roadmapTitle: 'Board Prep Milestones',
      },
      features: {
        showBridgeSplit: false,
        showRoadmap: false,
        showTestLock: false,
        showExamCountdowns: true,
        showSamplePapers: true,
        showTakeawayCheckbox: false,
        friendlyBadges: false,
        energyCheckIn: true,
        autoRollover: true,
      },
      rules: {
        mvdMinutes: 60,
        weeklyResetDay: 0,
        recallIntervals: [1, 3, 7, 21],
        guardrailMaxDailyConsume: 3,
        guardrailUnit: 'count',
        guardrailRatio: 1,
        guardrailStrictCap: false,
        guardrailActionMinutes: 30,
        testLockCycleDays: 14,
        testLockNextDate: '',
        defaultPomodoroWork: 40,
        defaultPomodoroBreak: 10,
      },
      blocks: [
        { id: 'blk_bd_1', name: 'Block 1 · NCERT Reading & Notes', targetMin: 90, color: '#2856a3', icon: 'book', startTime: '16:30', mvdEssential: false },
        { id: 'blk_bd_2', name: 'Block 2 · Sample Paper / Answer Writing', targetMin: 90, color: '#0f6a56', icon: 'edit', startTime: '18:30', mvdEssential: true },
        { id: 'blk_bd_3', name: 'Block 3 · Quick Revision & Formulas', targetMin: 45, color: '#c77d19', icon: 'brain', startTime: '21:00', mvdEssential: true },
      ],
      categories: [
        { id: 'bd_math', name: 'Mathematics', color: '#2856a3', icon: 'target', group: 'Board' },
        { id: 'bd_sci', name: 'Science / Physics', color: '#0f6a56', icon: 'bolt', group: 'Board' },
        { id: 'bd_sst', name: 'Social Science / Chem', color: '#147a87', icon: 'globe', group: 'Board' },
        { id: 'bd_eng', name: 'English', color: '#7a4557', icon: 'book', group: 'Language' },
        { id: 'bd_lang', name: 'Second Language', color: '#5f7430', icon: 'edit', group: 'Language' },
      ],
      trackerItems: [
        { id: 'bd_tr_1', categoryId: 'bd_math', title: 'NCERT Ch 1 — Real Numbers / Relations', tier: 'primary', status: 'Revised', progress: 100, notes: 'All in-text & exercise Qs solved.', practiceMin: 120, updatedAt: today },
        { id: 'bd_tr_2', categoryId: 'bd_sci', title: 'NCERT Ch 2 — Light / Electrostatics', tier: 'primary', status: 'Practiced', progress: 75, notes: 'Practice ray/circuit diagrams cleanly.', practiceMin: 90, updatedAt: today },
        { id: 'bd_tr_3', categoryId: 'bd_sst', title: 'NCERT Ch 3 — Key Notes & Long Answers', tier: 'primary', status: 'Reading', progress: 40, notes: 'Underline dates and structured headings.', practiceMin: 45, updatedAt: today },
        { id: 'bd_tr_4', categoryId: 'bd_eng', title: 'Reading Comprehension & Formal Letter', tier: 'primary', status: 'Not Started', progress: 0, notes: 'Focus on crisp formatting.', practiceMin: 0, updatedAt: today },
      ],
      roadmap: [],
      habits: [
        { id: 'bh_write', name: 'Timed Answer Writing (20m)', icon: 'edit', color: '#0f6a56', slot: '18:30', mvdEssential: true },
        { id: 'bh_sleep', name: 'Sleep 8 Hours', icon: 'moon', color: '#3e5466', slot: '22:30', mvdEssential: true },
        { id: 'bh_walk', name: 'Evening Break / Exercise', icon: 'leaf', color: '#5f7430', slot: '17:45', mvdEssential: false },
      ],
      budget: [
        { id: 'bb_sleep', name: 'Sleep', weekdayHours: 8, weekendHours: 9, color: '#3e5466', icon: 'moon', isCapped: false },
        { id: 'bb_school', name: 'School', weekdayHours: 6.5, weekendHours: 0, color: '#2856a3', icon: 'book', isCapped: false },
        { id: 'bb_study', name: 'Self-Study & Writing', weekdayHours: 4, weekendHours: 6.5, color: '#0f6a56', icon: 'edit', isCapped: false },
        { id: 'bb_play', name: 'Sports / Exercise', weekdayHours: 1.5, weekendHours: 2.5, color: '#5f7430', icon: 'dumbbell', isCapped: false },
        { id: 'bb_screen', name: 'Screen / Social Cap', weekdayHours: 1, weekendHours: 1.5, color: '#b84c35', icon: 'smartphone', isCapped: true },
        { id: 'bb_rest', name: 'Meals & Family', weekdayHours: 3, weekendHours: 4.5, color: '#c77d19', icon: 'coffee', isCapped: false },
      ],
      tasks: [
        { id: uid('tsk'), title: 'Read 1 NCERT section & list 5 key terms', blockId: 'blk_bd_1', categoryId: 'bd_sci', dueDate: today, done: false, doneDate: null, mvd: false, deferredToReset: false },
        { id: uid('tsk'), title: 'Write 3 long answers in neat board format', blockId: 'blk_bd_2', categoryId: 'bd_sst', dueDate: today, done: false, doneDate: null, mvd: true, deferredToReset: false },
        { id: uid('tsk'), title: 'Check 10-min formula revision cards', blockId: 'blk_bd_3', categoryId: 'bd_math', dueDate: today, done: false, doneDate: null, mvd: true, deferredToReset: false },
      ],
      recallCards: [
        { id: 'bd_rc_1', prompt: 'Key marking scheme habit for 5-mark Board answers', answer: 'Start with a definition, list 3–4 bulleted headings, underline keywords, and add a labeled diagram if relevant.', categoryId: 'bd_sci', nextDue: today, stage: 0, reviews: 0, lastResult: null },
      ],
      logs: [],
      examCountdowns: [
        { id: 'ex_bd_1', title: 'Pre-Board Exams', date: addDays(today, 22), color: '#2856a3' },
        { id: 'ex_bd_2', title: 'Final Board Exams', date: addDays(today, 58), color: '#0f6a56' },
      ],
      samplePapers: [
        { id: 'sp_1', subjectId: 'bd_math', title: 'Official Sample Paper #1', score: 68, total: 80, status: 'Checked', date: addDays(today, -3), notes: 'Neat step marking improved presentation.' },
        { id: 'sp_2', subjectId: 'bd_sci', title: 'Official Sample Paper #1', score: 0, total: 80, status: 'Planned', date: addDays(today, 4), notes: 'Attempt with 3-hour timer.' },
      ],
      mistakeTags: ['Presentation', 'Missing Step', 'Diagram', 'Time Limit', 'Careless Error'],
      logCategories: ['NCERT Reading', 'Sample Paper', 'Notes', 'Revision'],
      dailyLogs: {},
    };
  }

  if (presetId === 'junior-student') {
    return {
      presetId: 'junior-student',
      modules: {
        blocks: true,
        trackers: true,
        guardrail: true,
        logs: false,
        recall: false,
        budget: true,
        insights: false,
      },
      labels: {
        today: 'Today',
        trackers: 'Homework',
        logs: 'Progress',
        recall: 'Memory Cards',
        insights: 'Stars',
        customize: 'Customize',
        blockSection: 'My Daily Blocks',
        trackerUnit: 'Task',
        primaryGroup: 'School Subjects',
        secondaryGroup: 'Extra Fun',
        trackerStatuses: ['To Do', 'Working On It', 'Almost Done', 'Done!'],
        habitSection: 'Daily Wins',
        logTitle: 'Quiz Log',
        mistakeTitle: 'Things to Retry',
        consumeLabel: 'School Class',
        produceLabel: 'Homework Done',
        ratioHint: 'Finish homework right after class to keep evenings free!',
        mvdLabel: '30 min light day (1 homework + 10m reading)',
        roadmapTitle: 'Monthly Goals',
      },
      features: {
        showBridgeSplit: false,
        showRoadmap: false,
        showTestLock: false,
        showExamCountdowns: false,
        showSamplePapers: false,
        showTakeawayCheckbox: false,
        friendlyBadges: true,
        energyCheckIn: true,
        autoRollover: true,
      },
      rules: {
        mvdMinutes: 30,
        weeklyResetDay: 0,
        recallIntervals: [1, 3, 7],
        guardrailMaxDailyConsume: 5,
        guardrailUnit: 'count',
        guardrailRatio: 1,
        guardrailStrictCap: false,
        guardrailActionMinutes: 20,
        testLockCycleDays: 14,
        testLockNextDate: '',
        defaultPomodoroWork: 20,
        defaultPomodoroBreak: 5,
      },
      blocks: [
        { id: 'blk_jr_1', name: 'Homework Time', targetMin: 45, color: '#2856a3', icon: 'edit', startTime: '16:30', mvdEssential: true },
        { id: 'blk_jr_2', name: 'Reading & Fun Practice', targetMin: 30, color: '#c77d19', icon: 'book', startTime: '17:30', mvdEssential: true },
      ],
      categories: [
        { id: 'jr_math', name: 'Maths', color: '#2856a3', icon: 'target', group: 'School' },
        { id: 'jr_sci', name: 'Science', color: '#0f6a56', icon: 'sparkles', group: 'School' },
        { id: 'jr_eng', name: 'English & Reading', color: '#c77d19', icon: 'book', group: 'School' },
        { id: 'jr_sst', name: 'Social Studies', color: '#147a87', icon: 'globe', group: 'School' },
        { id: 'jr_fun', name: 'Art / Coding / Hobby', color: '#5f7430', icon: 'star', group: 'Fun' },
      ],
      trackerItems: [
        { id: 'jr_tr_1', categoryId: 'jr_math', title: 'Maths worksheet — Fractions / Algebra', tier: 'primary', status: 'To Do', progress: 0, notes: 'Show neat working!', practiceMin: 0, updatedAt: today },
        { id: 'jr_tr_2', categoryId: 'jr_eng', title: 'Read 15 pages of my storybook', tier: 'primary', status: 'Working On It', progress: 50, notes: 'Pick 1 cool new word.', practiceMin: 15, updatedAt: today },
        { id: 'jr_tr_3', categoryId: 'jr_sci', title: 'Draw & label Science diagram', tier: 'primary', status: 'To Do', progress: 0, notes: '', practiceMin: 0, updatedAt: today },
        { id: 'jr_tr_4', categoryId: 'jr_fun', title: 'Practice hobby or puzzle (15m)', tier: 'secondary', status: 'Done!', progress: 100, notes: 'Great job!', practiceMin: 20, updatedAt: today },
      ],
      roadmap: [],
      habits: [
        { id: 'jh_read', name: 'Read 10–15 minutes', icon: 'book', color: '#c77d19', slot: '17:30', mvdEssential: true },
        { id: 'jh_bag', name: 'Pack school bag at night', icon: 'check', color: '#0f6a56', slot: '20:30', mvdEssential: false },
        { id: 'jh_play', name: 'Outdoor play / sports', icon: 'sun', color: '#5f7430', slot: '18:00', mvdEssential: false },
      ],
      budget: [
        { id: 'jb_sleep', name: 'Sleep', weekdayHours: 9.5, weekendHours: 10, color: '#3e5466', icon: 'moon', isCapped: false },
        { id: 'jb_school', name: 'School', weekdayHours: 6, weekendHours: 0, color: '#2856a3', icon: 'book', isCapped: false },
        { id: 'jb_hw', name: 'Homework & Reading', weekdayHours: 1.5, weekendHours: 1.5, color: '#c77d19', icon: 'edit', isCapped: false },
        { id: 'jb_play', name: 'Play & Sports', weekdayHours: 2.5, weekendHours: 5, color: '#5f7430', icon: 'sun', isCapped: false },
        { id: 'jb_screen', name: 'Screen Time Cap', weekdayHours: 1, weekendHours: 2, color: '#b84c35', icon: 'smartphone', isCapped: true },
        { id: 'jb_family', name: 'Meals & Family', weekdayHours: 3.5, weekendHours: 5.5, color: '#147a87', icon: 'coffee', isCapped: false },
      ],
      tasks: [
        { id: uid('tsk'), title: 'Finish today’s Maths homework', blockId: 'blk_jr_1', categoryId: 'jr_math', dueDate: today, done: false, doneDate: null, mvd: true, deferredToReset: false },
        { id: uid('tsk'), title: 'Read 10 pages & share 1 fun fact', blockId: 'blk_jr_2', categoryId: 'jr_eng', dueDate: today, done: false, doneDate: null, mvd: true, deferredToReset: false },
      ],
      recallCards: [],
      logs: [],
      examCountdowns: [],
      samplePapers: [],
      mistakeTags: ['Try Again', 'Ask Teacher', 'Double Check'],
      logCategories: ['Reading', 'Homework', 'Hobby'],
      dailyLogs: {},
    };
  }

  if (presetId === 'discipline-lifestyle') {
    return {
      presetId: 'discipline-lifestyle',
      modules: {
        blocks: true,
        trackers: true,
        guardrail: true,
        logs: false,
        recall: true,
        budget: true,
        insights: true,
      },
      labels: {
        today: 'Today',
        trackers: 'Skills & Input',
        logs: 'Practice Log',
        recall: 'Takeaways',
        insights: 'Insights',
        customize: 'Customize',
        blockSection: 'Daily Routine Blocks',
        trackerUnit: 'Skill',
        primaryGroup: 'Active Skills & Projects',
        secondaryGroup: 'Side Explorations',
        trackerStatuses: ['Queued', 'Building', 'Needs Reps', 'Locked In'],
        habitSection: 'Habits & Gym',
        logTitle: 'Performance Log',
        mistakeTitle: 'Friction / Notes',
        consumeLabel: 'Podcast / Media',
        produceLabel: 'Practice / Note',
        ratioHint: 'Every podcast or tutorial → 1 key takeaway or 30m practice action',
        mvdLabel: '1 core habit + 15-min focused practice',
        roadmapTitle: 'Quarterly Focus',
      },
      features: {
        showBridgeSplit: false,
        showRoadmap: false,
        showTestLock: false,
        showExamCountdowns: false,
        showSamplePapers: false,
        showTakeawayCheckbox: true,
        friendlyBadges: false,
        energyCheckIn: true,
        autoRollover: true,
      },
      rules: {
        mvdMinutes: 20,
        weeklyResetDay: 0,
        recallIntervals: [1, 3, 7, 21],
        guardrailMaxDailyConsume: 60,
        guardrailUnit: 'minutes',
        guardrailRatio: 0.5, // 30m practice per 60m consumption
        guardrailStrictCap: true,
        guardrailActionMinutes: 30,
        testLockCycleDays: 14,
        testLockNextDate: '',
        defaultPomodoroWork: 25,
        defaultPomodoroBreak: 5,
      },
      blocks: [
        { id: 'blk_lf_1', name: 'Deep Work / Craft', targetMin: 90, color: '#0f6a56', icon: 'code', startTime: '09:00', mvdEssential: false },
        { id: 'blk_lf_2', name: 'Skill Practice Session', targetMin: 45, color: '#147a87', icon: 'target', startTime: '18:30', mvdEssential: true },
        { id: 'blk_lf_3', name: 'Movement, Reading & Wind-Down', targetMin: 60, color: '#5f7430', icon: 'dumbbell', startTime: '16:30', mvdEssential: false },
      ],
      categories: [
        { id: 'lf_code', name: 'Coding & Systems', color: '#0f6a56', icon: 'code', group: 'Skills' },
        { id: 'lf_fit', name: 'Fitness & Strength', color: '#5f7430', icon: 'dumbbell', group: 'Body' },
        { id: 'lf_music', name: 'Music / Creative', color: '#c77d19', icon: 'music', group: 'Skills' },
        { id: 'lf_lang', name: 'Language & Writing', color: '#2856a3', icon: 'globe', group: 'Skills' },
        { id: 'lf_media', name: 'Podcasts, Books & Tech/AI', color: '#7a4557', icon: 'headphones', group: 'Input' },
      ],
      trackerItems: [
        { id: 'lf_tr_1', categoryId: 'lf_code', title: 'Ship 1 small weekly build / coding drill', tier: 'primary', status: 'Building', progress: 45, notes: 'Write code from scratch before watching tutorials.', practiceMin: 140, updatedAt: today },
        { id: 'lf_tr_2', categoryId: 'lf_fit', title: 'Strength consistency (4 sessions / week)', tier: 'primary', status: 'Building', progress: 60, notes: 'Progressive overload + mobility warm-up.', practiceMin: 180, updatedAt: today },
        { id: 'lf_tr_3', categoryId: 'lf_music', title: 'Music / Creative daily reps', tier: 'primary', status: 'Needs Reps', progress: 30, notes: 'Focus on 15 clean uninterrupted minutes.', practiceMin: 45, updatedAt: today },
        { id: 'lf_tr_4', categoryId: 'lf_lang', title: 'Reading / Language speaking practice', tier: 'secondary', status: 'Queued', progress: 15, notes: 'Summarize 1 key idea in your own words.', practiceMin: 30, updatedAt: today },
      ],
      roadmap: [],
      habits: [
        { id: 'lh_gym', name: 'Gym / Active Workout', icon: 'dumbbell', color: '#5f7430', slot: '16:30', mvdEssential: true },
        { id: 'lh_skill', name: '15-min Deliberate Skill Practice', icon: 'target', color: '#147a87', slot: '18:30', mvdEssential: true },
        { id: 'lh_book', name: 'Read 20 pages (No Phone)', icon: 'book', color: '#c77d19', slot: '21:45', mvdEssential: false },
        { id: 'lh_sleep', name: 'Lights Out on Time (7.5–8.5h)', icon: 'moon', color: '#3e5466', slot: '23:00', mvdEssential: false },
      ],
      budget: [
        { id: 'lb_sleep', name: 'Sleep', weekdayHours: 8, weekendHours: 8.5, color: '#3e5466', icon: 'moon', isCapped: false },
        { id: 'lb_work', name: 'Core Work / Projects', weekdayHours: 8, weekendHours: 2, color: '#0f6a56', icon: 'code', isCapped: false },
        { id: 'lb_skill', name: 'Skill Practice', weekdayHours: 1.5, weekendHours: 2.5, color: '#147a87', icon: 'target', isCapped: false },
        { id: 'lb_gym', name: 'Gym & Walk', weekdayHours: 1.5, weekendHours: 2, color: '#5f7430', icon: 'dumbbell', isCapped: false },
        { id: 'lb_pod', name: 'Podcasts & Audio Cap', weekdayHours: 1, weekendHours: 1.5, color: '#7a4557', icon: 'headphones', isCapped: true },
        { id: 'lb_tech', name: 'Tech / AI Exploration Cap', weekdayHours: 0.5, weekendHours: 1.5, color: '#b84c35', icon: 'smartphone', isCapped: true },
        { id: 'lb_books', name: 'Books & Family / Reset', weekdayHours: 3.5, weekendHours: 6, color: '#c77d19', icon: 'coffee', isCapped: false },
      ],
      tasks: [
        { id: uid('tsk'), title: '15–30 min deliberate skill practice (no tutorials open)', blockId: 'blk_lf_2', categoryId: 'lf_code', dueDate: today, done: false, doneDate: null, mvd: true, deferredToReset: false },
        { id: uid('tsk'), title: 'Log 1 key takeaway action from today’s podcast or book', blockId: 'blk_lf_3', categoryId: 'lf_media', dueDate: today, done: false, doneDate: null, mvd: false, deferredToReset: false },
        { id: uid('tsk'), title: 'Gym / movement session + hydrate', blockId: 'blk_lf_3', categoryId: 'lf_fit', dueDate: today, done: false, doneDate: null, mvd: true, deferredToReset: false },
      ],
      recallCards: [
        { id: 'lf_rc_1', prompt: 'Key takeaway rule after any podcast or video', answer: 'Write 1 concrete sentence on what you will test or build in the next 48 hours.', categoryId: 'lf_media', nextDue: today, stage: 0, reviews: 0, lastResult: null },
        { id: 'lf_rc_2', prompt: 'Minimum Viable Day trigger when energy is low', answer: 'Protect identity first: 1 core habit + 15 minutes of active practice keeps momentum unbroken.', categoryId: 'lf_fit', nextDue: addDays(today, 2), stage: 1, reviews: 1, lastResult: 'good' },
      ],
      logs: [],
      examCountdowns: [],
      samplePapers: [],
      mistakeTags: ['Passive Loop', 'Low Focus', 'Skipped Warm-Up', 'Scope Creep', 'Late Sleep'],
      logCategories: ['Podcast', 'Book', 'Tech / AI', 'Video / Tutorial', 'Skill Drill'],
      dailyLogs: {},
    };
  }

  // Blank / Build From Scratch
  return {
    presetId: 'blank',
    modules: {
      blocks: true,
      trackers: true,
      guardrail: false,
      logs: false,
      recall: false,
      budget: false,
      insights: false,
    },
    labels: {
      today: 'Today',
      trackers: 'Trackers',
      logs: 'Logs',
      recall: 'Recall',
      insights: 'Insights',
      customize: 'Customize',
      blockSection: 'Daily Blocks',
      trackerUnit: 'Item',
      primaryGroup: 'Primary',
      secondaryGroup: 'Secondary',
      trackerStatuses: ['To Do', 'In Progress', 'Review', 'Done'],
      habitSection: 'Habits',
      logTitle: 'Log Entry',
      mistakeTitle: 'Friction Tags',
      consumeLabel: 'Input',
      produceLabel: 'Action',
      ratioHint: 'Pair every input session with one active output.',
      mvdLabel: '1 small essential task keeps your streak safe',
      roadmapTitle: 'Milestones',
    },
    features: {
      showBridgeSplit: false,
      showRoadmap: false,
      showTestLock: false,
      showExamCountdowns: false,
      showSamplePapers: false,
      showTakeawayCheckbox: true,
      friendlyBadges: false,
      energyCheckIn: true,
      autoRollover: true,
    },
    rules: {
      mvdMinutes: 30,
      weeklyResetDay: 0,
      recallIntervals: [1, 3, 7, 21],
      guardrailMaxDailyConsume: 60,
      guardrailUnit: 'minutes',
      guardrailRatio: 0.5,
      guardrailStrictCap: false,
      guardrailActionMinutes: 20,
      testLockCycleDays: 14,
      testLockNextDate: '',
      defaultPomodoroWork: 25,
      defaultPomodoroBreak: 5,
    },
    blocks: [
      { id: 'blk_custom_1', name: 'Focus Block 1', targetMin: 60, color: '#0f6a56', icon: 'layers', startTime: '', mvdEssential: true },
    ],
    categories: [
      { id: 'cat_custom_1', name: 'General', color: '#0f6a56', icon: 'target', group: 'Core' },
    ],
    trackerItems: [],
    roadmap: [],
    habits: [],
    budget: [],
    tasks: [],
    recallCards: [],
    logs: [],
    examCountdowns: [],
    samplePapers: [],
    mistakeTags: ['Distraction', 'Energy', 'Time', 'Difficulty'],
    logCategories: ['Book', 'Podcast', 'Practice', 'Project'],
    dailyLogs: {},
  };
}

export function createProfile(presetId, customName = '') {
  const meta = PRESET_LIST.find((p) => p.id === presetId) || PRESET_LIST[0];
  const cfg = buildPresetConfig(meta.id);
  return {
    id: uid('prof'),
    name: customName.trim() || meta.shortName,
    createdAt: todayKey(),
    ...cfg,
  };
}

/**
 * Switches a profile's preset modules, labels, features & rules WITHOUT deleting user data.
 * Optionally appends preset starter templates if the target list is empty.
 */
export function applyPresetSafely(profile, newPresetId) {
  const template = buildPresetConfig(newPresetId);
  profile.presetId = newPresetId;
  profile.modules = { ...template.modules };
  profile.labels = { ...template.labels };
  profile.features = { ...template.features };
  profile.rules = {
    ...template.rules,
    testLockNextDate: profile.rules?.testLockNextDate || template.rules.testLockNextDate,
  };
  profile.mistakeTags = [...template.mistakeTags];
  profile.logCategories = [...template.logCategories];

  // Preserve ALL user tasks, trackerItems, logs, recallCards, dailyLogs, blocks, habits, budget!
  // Only seed blocks/categories/budget/habits/roadmap if completely empty so switching into a preset feels useful immediately.
  if (!profile.blocks?.length && template.blocks.length) profile.blocks = template.blocks;
  if (!profile.categories?.length && template.categories.length) profile.categories = template.categories;
  if (!profile.habits?.length && template.habits.length) profile.habits = template.habits;
  if (!profile.budget?.length && template.budget.length) profile.budget = template.budget;
  if (!profile.roadmap?.length && template.roadmap.length) profile.roadmap = template.roadmap;
  if (!profile.examCountdowns?.length && template.examCountdowns.length) profile.examCountdowns = template.examCountdowns;
  return profile;
}

export { makeEmptyDailyLog };
