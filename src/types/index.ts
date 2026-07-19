export type SubjectType = 'english' | 'nursing' | 'interview'

export type NursingCategory =
  | 'disease'
  | 'pharmacotherapy'
  | 'nursing_intervention'
  | 'rehabilitation'
  | 'law_policy'
  | 'ethics'

export const NURSING_CATEGORY_LABELS: Record<NursingCategory, string> = {
  disease: '精神疾患の理解',
  pharmacotherapy: '薬物療法・副作用',
  nursing_intervention: '看護介入・治療的コミュニケーション',
  rehabilitation: '精神科リハビリテーション',
  law_policy: '法律・制度',
  ethics: '倫理・権利擁護',
}

export const SUBJECT_LABELS: Record<SubjectType, string> = {
  english: '英語',
  nursing: '精神看護学',
  interview: '面接対策',
}

export interface Profile {
  id: string
  exam_date: string
  created_at: string
}

export interface Exercise {
  id: string
  user_id: string
  subject: SubjectType
  nursing_category?: NursingCategory
  question_text?: string
  question_image_url?: string
  passage_transcript?: string
  questions_transcript?: string
  answer_text?: string
  answer_image_url?: string
  model_answer?: string
  feedback_good?: string
  feedback_improve?: string
  weak_tags: string[]
  score?: number
  is_flagged: boolean
  review_note?: string
  questions_feedback?: QuestionFeedback[]
  created_at: string
}

export interface Flashcard {
  id: string
  user_id: string
  exercise_id?: string
  term: string
  definition: string
  subject?: SubjectType
  category?: string
  is_mastered: boolean
  created_at: string
}

export interface ResearchProposal {
  id: string
  user_id: string
  version: number
  title?: string
  content: string
  feedback?: string
  created_at: string
}

export interface InterviewSession {
  id: string
  user_id: string
  proposal_id: string
  questions: InterviewQuestion[]
  created_at: string
}

export interface InterviewQuestion {
  question: string
  answer?: string
  feedback?: string
  score?: number
  follow_ups?: FollowUpQA[]
}

export interface FollowUpQA {
  question: string
  answer?: string
  feedback?: string
}

export interface ChatMessage {
  id: string
  user_id: string
  exercise_id: string
  role: 'user' | 'assistant'
  content: string
  created_at: string
}

export interface MockExam {
  id: string
  user_id: string
  subjects: string[]
  time_limit_minutes: number
  started_at?: string
  completed_at?: string
  exercise_ids?: string[]
  overall_feedback?: string
  total_score?: number
  created_at: string
}

export interface QuestionFeedback {
  number: string
  question: string
  underlined_text?: string
  user_answer: string
  model_answer: string
  feedback_good: string
  feedback_improve: string
  score: number
}

export interface ClaudeFeedback {
  model_answer: string
  feedback_good: string
  feedback_improve: string
  weak_tags: string[]
  score: number
  flashcards: { term: string; definition: string }[]
  questions?: QuestionFeedback[]
  question_summary?: string
  answer_transcript?: string
  passage_transcript?: string
  questions_transcript?: string
  ocr_warning?: string
}
