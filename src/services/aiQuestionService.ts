import {
  DifficultyOption,
  QUESTION_TYPES,
  QuestionDifficulty,
  QuestionRecord,
  QuestionType,
} from '../types/exam';

export interface TypeAllocationEntry {
  count: number;
  marksEach: number;
}

export type QuestionTypeAllocation = Record<QuestionType, TypeAllocationEntry>;

export interface GenerateQuestionsRequest {
  examId: string;
  subject: string;
  syllabusText: string;
  selectedUnits: string[];
  selectedTopic?: string;
  difficulty: DifficultyOption;
  /**
   * Per-type count and marks configuration.
   * Preferred over common `marksPerQuestion` so each question type
   * gets its own independent count and marks per question.
   */
  typeAllocation?: Partial<Record<QuestionType, TypeAllocationEntry>>;
  /** Legacy fallback fields (kept for backwards compatibility) */
  questionType?: QuestionType | 'Mixed';
  mixedCounts?: Partial<Record<QuestionType, number>>;
  marksPerQuestion?: number;
  customInstructions?: string;
  count?: number;
}

export interface ScheduledQuestionSpec {
  type: QuestionType;
  marks: number;
}

/**
 * DEMO MODE QUESTION GENERATOR
 *
 * No live AI/LLM API is connected in this frontend-first build.
 * This service generates structured, subject- and syllabus-relevant DRAFT
 * questions strictly derived from the selected subject, syllabus text, units,
 * and topic — honoring the EXACT requested question count AND separate
 * marks allocation for each question type.
 *
 * FUTURE PYTHON FLASK INTEGRATION:
 * Replace the body of `generateQuestionDrafts()` with:
 *   const res = await fetch('/api/ai/generate-questions', {
 *     method: 'POST',
 *     headers: { 'Content-Type': 'application/json' },
 *     body: JSON.stringify(request),
 *   });
 *   return res.json();
 */

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'into', 'over', 'under',
  'about', 'using', 'used', 'such', 'their', 'which', 'where', 'when', 'what',
  'unit', 'topic', 'chapter', 'introduction', 'overview', 'basics', 'concepts',
  'fundamentals', 'study', 'analysis', 'types', 'methods', 'module', 'section',
  'including', 'between', 'across', 'through', 'covers', 'evaluated', 'based',
]);

let seqCounter = 100;
function nextDraftId(prefix = 'AID'): string {
  seqCounter += 1;
  return `${prefix}-${Date.now().toString().slice(-4)}${seqCounter}`;
}

function extractSyllabusTerms(
  syllabusText: string,
  units: string[],
  selectedTopic?: string
): string[] {
  const unique: string[] = [];
  const seen = new Set<string>();

  const pushTerm = (raw: string) => {
    const cleaned = raw.trim().replace(/^[-\d.)\s:]+/, '').replace(/\s+/g, ' ');
    if (cleaned.length < 3 || cleaned.length > 52) return;
    const lower = cleaned.toLowerCase();
    if (seen.has(lower)) return;
    const meaningfulWords = lower
      .split(/\s+/)
      .filter((w) => w.length > 2 && !STOP_WORDS.has(w));
    if (meaningfulWords.length === 0) return;
    seen.add(lower);
    unique.push(cleaned);
  };

  if (selectedTopic && selectedTopic.trim() && selectedTopic !== 'All') {
    pushTerm(selectedTopic);
  }

  const rawSource = `${syllabusText}\n${units.join(', ')}`;
  rawSource.split(/[\n,;:.•|()]+/).forEach(pushTerm);

  if (unique.length === 0) {
    return [
      selectedTopic && selectedTopic !== 'All'
        ? selectedTopic
        : 'Core Concept',
      'System Architecture',
      'Design Principles',
      'Analytical Evaluation',
    ];
  }

  return unique;
}

function resolveDifficultyForIndex(
  difficulty: DifficultyOption,
  index: number
): QuestionDifficulty {
  if (difficulty !== 'Mixed') return difficulty;
  const cycle: QuestionDifficulty[] = ['Easy', 'Medium', 'Hard'];
  return cycle[index % cycle.length];
}

function difficultyPhrase(diff: QuestionDifficulty): string {
  if (diff === 'Easy') return 'foundational';
  if (diff === 'Hard') return 'advanced analytical';
  return 'applied';
}

function buildOneDraft(params: {
  examId: string;
  subject: string;
  term: string;
  secondaryTerm: string;
  unit: string;
  difficulty: QuestionDifficulty;
  questionType: QuestionType;
  marks: number;
  index: number;
  customInstructions?: string;
}): QuestionRecord {
  const {
    examId,
    subject,
    term,
    secondaryTerm,
    unit,
    difficulty,
    questionType,
    marks,
    index,
    customInstructions,
  } = params;

  const desc = difficultyPhrase(difficulty);
  const id = nextDraftId(`AID${index + 1}`);
  const instNote = customInstructions?.trim()
    ? ` (Focus: ${customInstructions.trim().slice(0, 60)})`
    : '';
  const variant = index % 5;

  if (questionType === 'MCQ') {
    const prompts = [
      `In ${subject} (${unit}), which statement best describes the ${desc} role of "${term}"?`,
      `Within ${unit} of ${subject}, what is the primary objective of applying "${term}" alongside "${secondaryTerm}"?`,
      `Which of the following is most directly associated with "${term}" in ${subject}?`,
      `When analyzing a problem in ${subject} involving "${term}", which principle should be prioritized first?`,
      `How does "${term}" improve system outcomes compared to ignoring "${secondaryTerm}" in ${unit}?`,
    ];
    const options: [string, string, string, string] = [
      `It enforces structured ${desc} principles for ${term.toLowerCase()} in ${subject.toLowerCase()}`,
      `It eliminates all need for ${secondaryTerm.toLowerCase()} validation`,
      `It replaces standard documentation and verification inside ${unit.toLowerCase()}`,
      `It is unrelated to ${subject.toLowerCase()} workflows and only applies offline`,
    ];
    return {
      id,
      examId,
      type: 'MCQ',
      text: `${prompts[variant]}${instNote}`,
      options,
      correctIndex: 0,
      modelAnswer: options[0],
      explanation: `Option A is correct because "${term}" provides the ${desc} foundation linked with "${secondaryTerm}" under ${unit} of ${subject}.`,
      marks,
      topic: term,
      unit,
      difficulty,
      reviewStatus: 'Pending Review',
      source: 'AI',
    };
  }

  if (questionType === 'True/False') {
    const isTrue = index % 2 === 0;
    const prompts = isTrue
      ? [
          `In ${subject} (${unit}), "${term}" supports structured problem solving and complements "${secondaryTerm}".`,
          `Properly applying "${term}" helps improve accuracy and maintainability in ${subject} systems.`,
          `Understanding "${term}" is considered a ${desc} requirement when studying ${unit}.`,
        ]
      : [
          `In ${subject} (${unit}), "${term}" has no connection to "${secondaryTerm}" and requires no verification.`,
          `In ${subject}, applying "${term}" removes all constraints defined under ${unit}.`,
          `For ${desc} tasks in ${subject}, "${term}" is never combined with "${secondaryTerm}".`,
        ];
    return {
      id,
      examId,
      type: 'True/False',
      text: `${prompts[index % prompts.length]}${instNote}`,
      options: ['True', 'False', 'N/A', 'N/A'],
      correctIndex: isTrue ? 0 : 1,
      modelAnswer: isTrue ? 'True' : 'False',
      explanation: isTrue
        ? `True — "${term}" works alongside "${secondaryTerm}" as a core concept in ${unit} of ${subject}.`
        : `False — "${term}" interacts with "${secondaryTerm}" and must respect the principles of ${unit}.`,
      marks,
      topic: term,
      unit,
      difficulty,
      reviewStatus: 'Pending Review',
      source: 'AI',
    };
  }

  if (questionType === 'Fill in the Blanks') {
    const prompts = [
      `In ${subject} (${unit}), the ${desc} concept closely associated with "${secondaryTerm}" is __________.`,
      `Within ${unit} of ${subject}, structured handling of "${secondaryTerm}" relies on the core topic known as __________.`,
      `A student studying ${subject} uses __________ to address ${desc} requirements related to "${secondaryTerm}".`,
    ];
    const shortAlias = term.split(/\s+/).slice(0, 2).join(' ');
    const accepted = Array.from(
      new Set([term, term.toLowerCase(), shortAlias].filter((s) => s.length >= 3))
    );
    return {
      id,
      examId,
      type: 'Fill in the Blanks',
      text: `${prompts[index % prompts.length]}${instNote}`,
      options: ['', '', '', ''],
      correctIndex: 0,
      modelAnswer: term,
      acceptedAnswers: accepted,
      explanation: `Expected term from ${unit}: "${term}".`,
      marks,
      topic: term,
      unit,
      difficulty,
      reviewStatus: 'Pending Review',
      source: 'AI',
    };
  }

  if (questionType === 'Short Answer') {
    const prompts = [
      `Briefly define "${term}" in ${subject} and list two practical benefits it offers in ${unit}.`,
      `State the purpose of "${term}" and explain one key difference between "${term}" and "${secondaryTerm}".`,
      `Give a concise example demonstrating how "${term}" is applied within ${unit} of ${subject}.`,
    ];
    return {
      id,
      examId,
      type: 'Short Answer',
      text: `${prompts[index % prompts.length]}${instNote}`,
      options: ['', '', '', ''],
      correctIndex: 0,
      modelAnswer: `"${term}" is a ${desc} concept in ${unit} of ${subject}. It provides structured clarity, reduces errors, and integrates directly with "${secondaryTerm}".`,
      evaluationPoints: [
        `Clear definition or purpose of "${term}"`,
        `Relevant linkage to ${unit} or "${secondaryTerm}"`,
        `Concise example or two valid advantages`,
      ],
      marks,
      topic: term,
      unit,
      difficulty,
      reviewStatus: 'Pending Review',
      source: 'AI',
    };
  }

  if (questionType === 'Descriptive') {
    const prompts = [
      `Explain "${term}" in detail with suitable examples from ${subject}. Compare its role with "${secondaryTerm}" under ${unit}.`,
      `Describe the working principles of "${term}" in ${subject} and discuss its advantages and limitations.`,
      `With a structured explanation, illustrate how "${term}" supports real-world problem solving in ${unit}.`,
    ];
    return {
      id,
      examId,
      type: 'Descriptive',
      text: `${prompts[index % prompts.length]}${instNote}`,
      options: ['', '', '', ''],
      correctIndex: 0,
      modelAnswer: `Introduction defining "${term}" within ${subject} (${unit}). Core explanation detailing principles, workflow, and practical examples. Structured comparison with "${secondaryTerm}", highlighting strengths, constraints, and real-world usage.`,
      evaluationPoints: [
        'Accurate conceptual introduction & terminology',
        'Step-by-step explanation with a concrete example or diagram',
        `Meaningful comparison or integration with "${secondaryTerm}"`,
        'Balanced mention of advantages and limitations',
      ],
      marks,
      topic: term,
      unit,
      difficulty,
      reviewStatus: 'Pending Review',
      source: 'AI',
    };
  }

  // Long Answer
  const prompts = [
    `Critically analyze "${term}" and its relationship to "${secondaryTerm}" in ${subject} (${unit}). Support your response with a step-by-step workflow, case study, and evaluation of trade-offs.`,
    `Design a comprehensive solution in ${subject} centered on "${term}". Discuss architecture, implementation stages, edge cases, and comparisons with "${secondaryTerm}".`,
  ];
  const m1 = Math.max(1, Math.round(marks * 0.2));
  const m2 = Math.max(2, Math.round(marks * 0.3));
  const m3 = Math.max(2, Math.round(marks * 0.25));
  const m4 = Math.max(1, marks - m1 - m2 - m3);

  return {
    id,
    examId,
    type: 'Long Answer',
    text: `${prompts[index % prompts.length]}${instNote}`,
    options: ['', '', '', ''],
    correctIndex: 0,
    modelAnswer: `Comprehensive answer covering theoretical background of "${term}", detailed architecture/workflow connecting "${secondaryTerm}", applied case study in ${subject}, and critical evaluation of trade-offs and limitations under ${unit}.`,
    evaluationPoints: [
      'Theoretical foundation and motivation',
      'Detailed architecture/workflow or labeled diagram',
      'Real-world case study / worked example',
      'Critical evaluation of strengths, limitations, and trade-offs',
    ],
    markingScheme: `1. Introduction & definitions (${m1}m) | 2. Architecture / step-by-step workflow (${m2}m) | 3. Case study linking "${term}" & "${secondaryTerm}" (${m3}m) | 4. Trade-offs & conclusion (${m4}m) — Total: ${marks}m.`,
    marks,
    topic: term,
    unit,
    difficulty,
    reviewStatus: 'Pending Review',
    source: 'AI',
  };
}

export function buildAllocationSchedule(
  request: GenerateQuestionsRequest
): ScheduledQuestionSpec[] {
  const schedule: ScheduledQuestionSpec[] = [];

  if (request.typeAllocation) {
    for (const qType of QUESTION_TYPES) {
      const entry = request.typeAllocation[qType];
      if (!entry) continue;
      const count = Math.max(0, Math.floor(Number(entry.count) || 0));
      if (count === 0) continue;
      const marks = Number(entry.marksEach);
      if (!Number.isFinite(marks) || marks < 1) {
        throw new Error(
          `Marks per question for "${qType}" must be at least 1.`
        );
      }
      const roundedMarks = Math.round(marks);
      for (let i = 0; i < count; i += 1) {
        schedule.push({ type: qType, marks: roundedMarks });
      }
    }
    return schedule;
  }

  // Legacy fallback
  const fallbackMarks = Math.max(
    1,
    Math.round(Number(request.marksPerQuestion) || 2)
  );
  if (request.questionType && request.questionType !== 'Mixed') {
    const count = Math.max(0, Math.floor(Number(request.count) || 0));
    return Array.from({ length: count }, () => ({
      type: request.questionType as QuestionType,
      marks: fallbackMarks,
    }));
  }

  const counts = request.mixedCounts ?? {};
  for (const t of QUESTION_TYPES) {
    const n = Math.max(0, Math.floor(Number(counts[t] ?? 0)));
    for (let i = 0; i < n; i += 1) {
      schedule.push({ type: t, marks: fallbackMarks });
    }
  }
  return schedule;
}

export async function generateQuestionDrafts(
  request: GenerateQuestionsRequest
): Promise<QuestionRecord[]> {
  const schedule = buildAllocationSchedule(request);
  const totalCount = schedule.length;

  if (totalCount < 1) {
    throw new Error(
      'Set the number of questions to at least 1 for one or more question types.'
    );
  }
  if (totalCount > 100) {
    throw new Error(
      'Demo Mode supports generating up to 100 questions per batch.'
    );
  }

  // Simulated async delay for realistic frontend UX
  await new Promise((resolve) => window.setTimeout(resolve, 450));

  const units =
    request.selectedUnits.length > 0 ? request.selectedUnits : ['Unit I'];
  const terms = extractSyllabusTerms(
    request.syllabusText,
    units,
    request.selectedTopic
  );

  const drafts: QuestionRecord[] = [];
  for (let i = 0; i < totalCount; i += 1) {
    const spec = schedule[i];
    const diff = resolveDifficultyForIndex(request.difficulty, i);
    const unit = units[i % units.length];
    const term = terms[i % terms.length];
    const secondaryTerm = terms[(i + 1) % terms.length];

    drafts.push(
      buildOneDraft({
        examId: request.examId,
        subject: request.subject.trim() || 'General Subject',
        term,
        secondaryTerm,
        unit,
        difficulty: diff,
        questionType: spec.type,
        marks: spec.marks,
        index: i,
        customInstructions: request.customInstructions,
      })
    );
  }

  return drafts;
}

export function regenerateSingleDraft(params: {
  request: GenerateQuestionsRequest;
  current: QuestionRecord;
  seedOffset: number;
}): QuestionRecord {
  const { request, current, seedOffset } = params;
  const units =
    request.selectedUnits.length > 0 ? request.selectedUnits : ['Unit I'];
  const terms = extractSyllabusTerms(
    request.syllabusText,
    units,
    request.selectedTopic
  );
  const idx = seedOffset % Math.max(1, terms.length);
  const term = terms[idx];
  const secondaryTerm = terms[(idx + 1) % terms.length];

  return {
    ...buildOneDraft({
      examId: current.examId,
      subject: request.subject.trim() || 'General Subject',
      term,
      secondaryTerm,
      unit: current.unit || units[0],
      difficulty: current.difficulty,
      questionType: current.type ?? 'MCQ',
      marks: current.marks,
      index: seedOffset,
      customInstructions: request.customInstructions,
    }),
    id: current.id, // keep stable row key
  };
}
