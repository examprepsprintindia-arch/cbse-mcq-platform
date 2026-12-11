
import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { supabase } from '../../integrations/supabase/client'

type Chapter = {
  id: string
  name: string
}

export function QuestionManagementPage() {
  const { subjectId, chapterId } = useParams<{
    subjectId: string
    chapterId: string
  }>()

  const [chapter, setChapter] = useState<Chapter | null>(null)
  const [prompt, setPrompt] = useState('')
  const [options, setOptions] = useState(['', '', '', ''])
  const [correctOption, setCorrectOption] = useState('0')
  const [questionType, setQuestionType] = useState<'single' | 'multiple'>('single')
  const [correctOptions, setCorrectOptions]= useState<number[]>([0])
  const [explanation, setExplanation] = useState('')
  const [difficulty, setDifficulty] = useState('medium')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    async function loadChapter() {
      if (!supabase || !chapterId) return

      const { data, error } = await supabase
        .from('chapters')
        .select('id, name')
        .eq('id', chapterId)
        .single()

      if (error) {
        setMessage(`Could not load chapter: ${error.message}`)
        return
      }

      setChapter(data)
    }

    void loadChapter()
  }, [chapterId])

  async function handleSaveQuestion() {
    if (!supabase || !chapterId) return

    const cleanPrompt = prompt.trim()
    const cleanOptions = options.map((option) => option.trim())

    if (!cleanPrompt || cleanOptions.some((option) => !option)) {
      setMessage('Enter the question and all four answer options.')
      return
    }

    setBusy(true)
    setMessage('')

    if(questionType === 'multiple' && correctOptions.length ===0){
      setMessage('Select atleast one correct answer.')
      return
    }

    const savedCorrectOptions =
       questionType ==='multiple'
     ? [...correctOptions].sort((a,b)=>a-b)
     :null

     const savedCorrectOption =
      questionType ==='multiple'
       ? savedCorrectOptions![0]
       :Number(correctOption)

    const { error } = await supabase.from('questions').insert({
      chapter_id: chapterId,
      prompt: cleanPrompt,
      options: cleanOptions,
      correct_option: savedCorrectOption,
      correct_options: savedCorrectOptions,
      explanation: explanation.trim() || null,
      difficulty,
      is_active: true,
    })

    setBusy(false)

    if (error) {
      setMessage(`Could not save question: ${error.message}`)
      return
    }

    setMessage('Question saved successfully!')

    setPrompt('')
    setOptions(['', '', '', ''])
    setCorrectOption('0')
    setQuestionType('single')
    setCorrectOptions([0])
    setExplanation('')
    setDifficulty('medium')
  }

  return (
    <section className="mx-auto max-w-3xl space-y-6">
      <header>
        <p className="text-sm font-semibold text-blue-700">
          Question Bank
        </p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">
          Add Question
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          Chapter: {chapter?.name ?? 'Loading...'}
        </p>
      </header>

      <div className="space-y-5 rounded-2xl border bg-white p-6">
        <label className="block">
          <span className="text-sm font-semibold text-slate-700">
            Question
          </span>
          <textarea
            value={prompt}
            onChange={(event) => setPrompt(event.target.value)}
            rows={4}
            className="mt-2 w-full rounded-xl border border-slate-300 p-3"
            placeholder="Enter the question"
          />
        </label>

        {options.map((option, index) => (
          <label key={index} className="block">
            <span className="text-sm font-semibold text-slate-700">
              Option {String.fromCharCode(65 + index)}
            </span>
            <input
              value={option}
              onChange={(event) =>
                setOptions((current) =>


                  current.map((item, i) =>
                    i === index ? event.target.value : item
                  )
                )
              }
              className="mt-2 w-full rounded-xl border border-slate-300 p-3"
              placeholder={`Enter option ${String.fromCharCode(65 + index)}`}
            />
          </label>
        ))}

        <label className="block">
          <span className="text-sm font-semibold text-slate-700">
            Question Type
          </span>  
          <select
          value={questionType}
          onChange={(event)=>{
           const type=event.target.value as 'single'|'multiple'
            setQuestionType(type)

            if(type ==='multiple'){
              setCorrectOptions([Number(correctOption)])
            }
          }}
          className="mt-2 w-full rounded-xl border border-slate-300 p-3"
          >
            <option value="single">Single correct answer</option>
            <option value="multiple">Multiple correct answers</option>
          </select> 

        </label>

        {questionType === 'single' ? (
          <label className="block">
        
          <span className="text-sm font-semibold text-slate-700">
            Correct Answer
          </span>
          <select
            value={correctOption}
            onChange={(event) => setCorrectOption(event.target.value)}
            className="mt-2 w-full rounded-xl border border-slate-300 p-3"
          >
            <option value="0">Option A</option>
            <option value="1">Option B</option>
            <option value="2">Option C</option>
            <option value="3">Option D</option>
          </select>
        </label>
       ):(
        <fieldset className="space-y-3">
          <legend className="text-sm font-semibold text-slate-700">
            select  all correct answers
            
          </legend>

          {options.map((option,index)=>(
            <label key={index} className="flex items-center gap-3">
              <input
                type="checkbox"
                checked={correctOptions.includes(index)}
                onChange={(event) =>{
                  setCorrectOptions((current) =>
                    event.target.checked
                  ?[...current,index]
                  :current.filter((item) => item !== index)
          ) 
     }}
        className="h-4 w-4"
        />

        <span>
          Option {String.fromCharCode(65 + index)}
        </span>     
                  
      </label>
        ))}
    </fieldset>
       )}
    

        <label className="block">
          <span className="text-sm font-semibold text-slate-700">
            Explanation
          </span>
          <textarea
            value={explanation}
            onChange={(event) => setExplanation(event.target.value)}
            rows={3}
            className="mt-2 w-full rounded-xl border border-slate-300 p-3"
            placeholder="Explain why the answer is correct"
          />
        </label>

        <label className="block">
          <span className="text-sm font-semibold text-slate-700">
            Difficulty
          </span>
          <select
            value={difficulty}
            onChange={(event) => setDifficulty(event.target.value)}
            className="mt-2 w-full rounded-xl border border-slate-300 p-3"
          >
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select>
        </label>

        {message && (
          <p role="status" className="text-sm text-slate-700">
            {message}
          </p>
        )}

        <button
          type="button"
          disabled={busy}
          onClick={() => void handleSaveQuestion()}
          className="rounded-xl bg-blue-700 px-5 py-3 font-semibold text-white disabled:opacity-50"
        >
          {busy ? 'Saving...' : 'Save Question'}
        </button>
      </div>
    </section>
  )
}

