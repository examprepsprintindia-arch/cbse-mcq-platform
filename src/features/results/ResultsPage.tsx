import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase } from '../../integrations/supabase/client'

type Review = {
  question_id: string
  question_position: number
  prompt: string
  options: string[]
  selected_option: number | null
  correct_option: number
  is_correct: boolean
  explanation: string | null
  marks: number
}

type Attempt = {
  id: string
  score: number | null
  max_score: number | null
  status: 'in_progress' | 'submitted' | 'expired'
  exams: { title: string } | null
}

type State =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'ready'; attempt: Attempt; review: Review[] }

export function ResultsPage() {
  const { attemptId = '' } = useParams()
  const [state, setState] = useState<State>({ kind: 'loading' })

  const load = useCallback(async () => {
    if (!supabase || !attemptId) {
      setState({ kind: 'error', message: 'Result could not be loaded.' })
      return
    }

    setState({ kind: 'loading' })

    const { data: attempt, error: attemptError } = await supabase
      .from('attempts')
      .select('id, score, max_score, status, exams(title)')
      .eq('id', attemptId)
      .maybeSingle()

    if (attemptError || !attempt) {
      setState({
        kind: 'error',
        message: 'This result could not be found.',
      })
      return
    }

    if (attempt.status !== 'submitted') {
      setState({
        kind: 'error',
        message: 'This exam has not been submitted yet.',
      })
      return
    }

    const { data: review, error: reviewError } = await supabase.rpc(
      'get_attempt_review',
      { p_attempt_id: attemptId },
    )

    if (reviewError) {
      setState({
        kind: 'error',
        message: 'The answer review could not be loaded.',
      })
      return
    }

    const exam = Array.isArray(attempt.exams)
      ? attempt.exams[0] ?? null
      : attempt.exams

    setState({
      kind: 'ready',
      attempt: {
        ...attempt,
        exams: exam,
      } as Attempt,
      review: (review ?? []) as Review[],
    })
  }, [attemptId])

  useEffect(() => {
    void load()
  }, [load])

  if (state.kind === 'loading') {
    return (
      <p role="status" className="p-8 text-center">
        Loading result…
      </p>
    )
  }

  if (state.kind === 'error') {
    return (
      <section
        role="alert"
        className="rounded-2xl border border-amber-200 bg-amber-50 p-6"
      >
        <h1 className="text-xl font-bold">Result unavailable</h1>
        <p className="mt-2 text-sm">{state.message}</p>

        <Link
          to="/dashboard"
          className="mt-4 inline-block font-semibold text-blue-700"
        >
          Back to dashboard
        </Link>
      </section>
    )
  }

  const { attempt, review } = state
  const score = Number(attempt.score ?? 0)
  const maxScore = Number(attempt.max_score ?? 0)
  const percentage = maxScore > 0 ? Math.round((score / maxScore) * 100) : 0
  const correct = review.filter((question) => question.is_correct).length
  const answered = review.filter(
    (question) => question.selected_option !== null,
  ).length
  const incorrect = answered - correct
  const unanswered = review.length - answered

  return (
    <section className="space-y-6">
      <header className="rounded-3xl bg-white p-6 shadow-sm sm:p-8">
        <p className="text-sm font-semibold text-blue-700">Exam result</p>

        <h1 className="mt-1 text-2xl font-bold">
          {attempt.exams?.title ?? 'Practice exam'}
        </h1>

        <div className="mt-5 flex flex-wrap items-end gap-6">
          <div>
            <p className="text-sm text-slate-500">Score</p>
            <p className="text-4xl font-bold">
              {score} / {maxScore}
            </p>
          </div>

          <div>
            <p className="text-sm text-slate-500">Percentage</p>
            <p className="text-3xl font-bold">{percentage}%</p>
          </div>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          <Stat label="Correct" value={String(correct)} />
          <Stat label="Incorrect" value={String(incorrect)} />
          <Stat label="Unanswered" value={String(unanswered)} />
        </div>

        <Link
          to="/dashboard"
          className="mt-6 inline-flex rounded-xl bg-blue-700 px-4 py-2 font-semibold text-white hover:bg-blue-800"
        >
          Return to dashboard
        </Link>
      </header>

      <section>
        <h2 className="text-xl font-bold">Answer review</h2>

        <div className="mt-4 space-y-4">
          {review.map((question) => (
            <article
              key={question.question_id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <p className="font-semibold">
                {question.question_position}. {question.prompt}
              </p>

              <p
                className={`mt-2 text-sm font-semibold ${
                  question.is_correct
                    ? 'text-emerald-700'
                    : question.selected_option === null
                      ? 'text-slate-600'
                      : 'text-rose-700'
                }`}
              >
                {question.is_correct
                  ? 'Correct'
                  : question.selected_option === null
                    ? 'Unanswered'
                    : 'Incorrect'}{' '}
                · {question.marks} marks
              </p>

              <ol className="mt-3 list-[upper-alpha] space-y-1 pl-6 text-sm">
                {question.options.map((option, index) => (
                  <li
                    key={index}
                    className={
                      index === question.correct_option
                        ? 'font-semibold text-emerald-700'
                        : index === question.selected_option
                          ? 'text-rose-700'
                          : 'text-slate-600'
                    }
                  >
                    {option}

                    {index === question.correct_option
                      ? ' — correct answer'
                      : index === question.selected_option
                        ? ' — your answer'
                        : ''}
                  </li>
                ))}
              </ol>

              {question.explanation && (
                <p className="mt-3 border-t pt-3 text-sm text-slate-600">
                  {question.explanation}
                </p>
              )}
            </article>
          ))}
        </div>
      </section>
    </section>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <article className="rounded-xl border border-slate-200 bg-slate-50 p-4">
      <p className="text-sm text-slate-600">{label}</p>
      <p className="mt-1 text-2xl font-bold">{value}</p>
    </article>
  )
}