
import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase } from '../../integrations/supabase/client'

type Question = {
  question_id: string
  position: number
  prompt: string
  options: string[]
  allow_multiple: boolean
  marks: number
}

type Exam = {
  attempt_id: string
  exam_id: string
  title: string
  duration_seconds: number
  expires_at: string
  questions: Question[]
}

type Answer = {
  question_id: string
  selected_options: number[]
  is_marked_for_review: boolean
}

type Review = {
  question_id: string
  question_position: number
  prompt: string
  options: string[]
  selected_options: number[]
  correct_options: number[]
  is_correct: boolean
  explanation: string | null
  marks: number
}

type State =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | {
      kind: 'taking'
      exam: Exam
      answers: Record<string, Answer>
    }
  | {
      kind: 'result'
      exam: Exam
      score: number
      maxScore: number
      review: Review[]
    }

const clock = (n: number) =>
  `${String(Math.floor(Math.max(0, n) / 60)).padStart(2, '0')}:${String(
    Math.max(0, n) % 60
  ).padStart(2, '0')}`

export function ExamPage() {
  const { examId = '' } = useParams()
  const [state, setState] = useState<State>({ kind: 'loading' })
  const [index, setIndex] = useState(0)
  const [remaining, setRemaining] = useState(0)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    if (!supabase || !examId) {
      setState({
        kind: 'error',
        message: 'Exam service is not configured.',
      })
      return
    }

    setState({ kind: 'loading' })

    const { data, error } = await supabase.rpc('start_exam', {
      p_exam_id: examId,
    })

    if (error) {
      setState({ kind: 'error', message: error.message })
      return
    }

    const exam = (Array.isArray(data) ? data[0] : data) as Exam | null

    if (!exam) {
      setState({
        kind: 'error',
        message: 'The exam could not be started.',
      })
      return
    }

    const { data: rows, error: readError } = await supabase
      .from('attempt_answers')
      .select(
        'question_id, selected_option, selected_options, is_marked_for_review'
      )
      .eq('attempt_id', exam.attempt_id)

    if (readError) {
      setState({
        kind: 'error',
        message: 'Could not restore saved answers. Please retry.',
      })
      return
    }

    const answers: Record<string, Answer> = {}

    ;(rows ?? []).forEach((row) => {
      const a = row as {
        question_id: string
        selected_option: number | null
        selected_options: number[] | null
        is_marked_for_review: boolean
      }

      answers[a.question_id] = {
        question_id: a.question_id,
        selected_options:
          a.selected_options ??
          (a.selected_option == null ? [] : [a.selected_option]),
        is_marked_for_review: a.is_marked_for_review,
      }
    })

    setRemaining(
      Math.max(
        0,
        Math.floor((Date.parse(exam.expires_at) - Date.now()) / 1000)
      )
    )

    setState({ kind: 'taking', exam, answers })
  }, [examId])

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    if (state.kind !== 'taking') return

    const timer = window.setInterval(() => {
      setRemaining(
        Math.max(
          0,
          Math.floor((Date.parse(state.exam.expires_at) - Date.now()) / 1000)
        )
      )
    }, 1000)

    return () => window.clearInterval(timer)
  }, [state])

  const save = async (
    q: Question,
    selected: number[],
    marked: boolean
  ) => {
    if (!supabase || state.kind !== 'taking') return false

    const { error } = await supabase.rpc('save_attempt_answers', {
      p_attempt_id: state.exam.attempt_id,
      p_question_id: q.question_id,
      p_selected_options: selected,
      p_is_marked_for_review: marked,
    })

    if (error) {
      console.error('SAVE ANSWER ERROR:', error)
      window.alert(`Save error: ${error.message}`)
      return false
    }

    return true
  }


const updateAnswer = async (
  selected: number[],
  marked: boolean
) => {
  if (state.kind !== 'taking') return

  const q = state.exam.questions[index]
  const previousAnswer = state.answers[q.question_id]

  // Update the screen immediately
  setState((old) =>
    old.kind === 'taking'
      ? {
          ...old,
          answers: {
            ...old.answers,
            [q.question_id]: {
              question_id: q.question_id,
              selected_options: selected,
              is_marked_for_review: marked,
            },
          },
        }
      : old
  )

  // Save the answer to Supabase
  const ok = await save(q, selected, marked)

  if (!ok) {
    window.alert(
      'Could not save your answer. Please check your connection and retry.'
    )

    // Restore the previous answer if saving fails
    setState((old) =>
      old.kind === 'taking'
        ? {
            ...old,
            answers: {
              ...old.answers,
              [q.question_id]: previousAnswer ?? {
                question_id: q.question_id,
                selected_options: [],
                is_marked_for_review: false,
              },
            },
          }
        : old
    )
  }
}


  const submit = async () => {
    if (state.kind !== 'taking' || !supabase || busy) return

    if (
      !window.confirm(
        'Submit this exam now? You cannot change answers afterward.'
      )
    ) {
      return
    }

    setBusy(true)

    try {
      const exam = state.exam

      const { data, error } = await supabase.rpc('submit_attempt', {
        p_attempt_id: exam.attempt_id,
      })

      if (error) {
        window.alert(error.message)
        return
      }

      const result = Array.isArray(data) ? data[0] : data

      const { data: review, error: reviewError } = await supabase.rpc(
        'get_attempt_review_v2',
        { p_attempt_id: exam.attempt_id }
      )

      if (reviewError) {
        setState({
          kind: 'error',
          message:
            'Exam submitted, but review could not be loaded. Return to the dashboard to check your attempt.',
        })
      } else {
        setState({
          kind: 'result',
          exam,
          score: Number(result?.score ?? 0),
          maxScore: Number(result?.max_score ?? 0),
          review: (review ?? []) as Review[],
        })
      }
    } finally {
      setBusy(false)
    }
  }

  if (state.kind === 'loading') {
    return <p role="status" className="p-8 text-center">Loading exam…</p>
  }

  if (state.kind === 'error') {
    return (
      <section
        role="alert"
        className="rounded-2xl border border-amber-200 bg-amber-50 p-6"
      >
        <h1 className="text-xl font-bold">Exam unavailable</h1>
        <p className="mt-2">{state.message}</p>
        <Link
          className="mt-4 inline-block font-semibold text-blue-700"
          to="/dashboard"
        >
          Back to dashboard
        </Link>
      </section>
    )
  }

  if (state.kind === 'result') {
    return (
      <section className="space-y-6">
        <header className="rounded-2xl bg-white p-6 shadow-sm">
          <p className="font-semibold text-blue-700">Exam submitted</p>
          <h1 className="mt-1 text-2xl font-bold">{state.exam.title}</h1>
          <p className="mt-3 text-3xl font-bold">
            {state.score} / {state.maxScore}
          </p>
          <p className="text-sm text-slate-600">
            {state.maxScore
              ? `${Math.round((state.score / state.maxScore) * 100)}%`
              : 'No score available'}
          </p>
          <Link
            to="/dashboard"
            className="mt-4 inline-block rounded-xl bg-blue-700 px-4 py-2 font-semibold text-white"
          >
            Return to dashboard
          </Link>
        </header>

        <h2 className="text-xl font-bold">Answer review</h2>

        {state.review.map((r) => (
          <article
            key={r.question_id}
            className="rounded-2xl border bg-white p-5"
          >
            <p className="font-semibold">
              {r.question_position}. {r.prompt}
            </p>

            <p
              className={`mt-2 text-sm font-semibold ${
                r.is_correct ? 'text-emerald-700' : 'text-rose-700'
              }`}
            >
              {r.is_correct ? 'Correct' : 'Incorrect or unanswered'} ·{' '}
              {r.marks} marks
            </p>

            <ol className="mt-3 list-[upper-alpha] space-y-1 pl-6 text-sm">
              {r.options.map((option, i) => {
                const isCorrect = r.correct_options.includes(i)
                const isSelected = r.selected_options.includes(i)

                return (
                  <li
                    key={i}
                    className={
                      isCorrect
                        ? 'font-semibold text-emerald-700'
                        : isSelected
                          ? 'text-rose-700'
                          : 'text-slate-600'
                    }
                  >
                    {option}
                    {isCorrect && ' — correct answer'}
                    {isSelected && ' — your answer'}
                  </li>
                )
              })}
            </ol>

            {r.explanation && (
              <p className="mt-3 border-t pt-3 text-sm text-slate-600">
                {r.explanation}
              </p>
            )}
          </article>
        ))}
      </section>
    )
  }

  const q = state.exam.questions[index]
  const answer = state.answers[q.question_id]
  const selected = answer?.selected_options ?? []

  const answered = state.exam.questions.filter(
    (item) => (state.answers[item.question_id]?.selected_options.length ?? 0) > 0
  ).length

  return (
    <section className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-4 shadow-sm">
        <div>
          <p className="text-xs font-semibold uppercase text-blue-700">
            Practice exam
          </p>
          <h1 className="text-lg font-bold">{state.exam.title}</h1>
        </div>

        <div
          className={`rounded-xl px-4 py-2 font-mono text-lg font-bold ${
            remaining < 60
              ? 'bg-rose-50 text-rose-700'
              : 'bg-slate-100'
          }`}
          aria-live="polite"
        >
          ⏱ {clock(remaining)}
        </div>
      </header>

      <div className="grid gap-5 lg:grid-cols-[1fr_260px]">
        <article className="select-none rounded-2xl border bg-white p-5 sm:p-8">
          <div className="flex justify-between text-sm text-slate-500">
            <span>
              Question {index + 1} of {state.exam.questions.length}
            </span>
            <span>{q.marks} marks</span>
          </div>

          <h2 className="mt-5 whitespace-pre-wrap text-lg font-semibold leading-relaxed">
            {q.prompt}
          </h2>

          <div className="mt-6 space-y-3">
            {q.options.map((option, i) => {
              const isSelected = selected.includes(i)

              const handleChange = () => {
                const nextSelected = q.allow_multiple
                  ? isSelected
                    ? selected.filter((optionIndex) => optionIndex !== i)
                    : [...selected, i]
                  : [i]

                void updateAnswer(
                  nextSelected,
                  answer?.is_marked_for_review ?? false
                )
              }

              return (
                <label
                  key={i}
                  className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 ${
                    isSelected
                      ? 'border-blue-600 bg-blue-50 ring-1 ring-blue-600'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <input
                    type={q.allow_multiple ? 'checkbox' : 'radio'}
                    name={q.question_id}
                    checked={isSelected}
                    disabled={busy}
                    onChange={handleChange}
                    className="mt-1"
                  />

                  <span className="grid size-7 shrink-0 place-items-center rounded-full border text-sm font-bold">
                    {String.fromCharCode(65 + i)}
                  </span>

                  <span>{option}</span>
                </label>
              )
            })}
          </div>

          <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t pt-5">
            <button
              disabled={busy}
              onClick={() =>
                void updateAnswer(
                  selected,
                  !(answer?.is_marked_for_review ?? false)
                )
              }
              className="rounded-xl border border-amber-300 px-4 py-2 text-sm font-semibold text-amber-800 disabled:opacity-50"
            >
              {answer?.is_marked_for_review
                ? '★ Marked for review'
                : '☆ Mark for review'}
            </button>

            <div className="flex gap-2">
              <button
                onClick={() => setIndex((n) => Math.max(0, n - 1))}
                disabled={index === 0 || busy}
                className="rounded-xl border px-4 py-2 text-sm font-semibold disabled:opacity-40"
              >
                Previous
              </button>

              <button
                onClick={() =>
                  setIndex((n) =>
                    Math.min(state.exam.questions.length - 1, n + 1)
                  )
                }
                disabled={index === state.exam.questions.length - 1 || busy}
                className="rounded-xl bg-blue-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        </article>

        <aside className="rounded-2xl border bg-white p-4">
          <h2 className="font-bold">Question palette</h2>
          <p className="mt-1 text-xs text-slate-500">
            {answered} answered · {state.exam.questions.length - answered}{' '}
            remaining
          </p>

          <div className="mt-4 grid grid-cols-5 gap-2">
            {state.exam.questions.map((item, i) => {
              const a = state.answers[item.question_id]
              const hasAnswer = (a?.selected_options.length ?? 0) > 0

              return (
                <button
                  key={item.question_id}
                  onClick={() => setIndex(i)}
                  disabled={busy}
                  aria-label={`Go to question ${i + 1}`}
                  className={`relative aspect-square rounded-lg border text-sm font-semibold ${
                    i === index
                      ? 'border-blue-700 ring-2 ring-blue-200'
                      : hasAnswer
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                        : 'border-slate-200'
                  } ${
                    a?.is_marked_for_review
                      ? 'after:absolute after:-right-1 after:-top-1 after:size-2 after:rounded-full after:bg-amber-500'
                      : ''
                  }`}
                >
                  {i + 1}
                </button>
              )
            })}
          </div>

          <button
            onClick={() => void submit()}
            disabled={busy}
            className="mt-6 w-full rounded-xl bg-rose-700 px-4 py-3 font-semibold text-white disabled:opacity-50"
          >
            {busy ? 'Submitting…' : 'Submit exam'}
          </button>

          <p className="mt-2 text-xs text-slate-500">
            Answers save when selected. Your attempt can be resumed while time
            remains.
          </p>
        </aside>
      </div>
    </section>
  )
}
