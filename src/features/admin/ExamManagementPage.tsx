import {useState,useEffect} from 'react'
import {useNavigate,useParams} from 'react-router-dom'
import {supabase} from '../../integrations/supabase/client'

export function ExamManagementPage(){
    const navigate = useNavigate()
    const { examId } = useParams<{ examId: string }>()

    const [title, setTitle]= useState('')
    const [description,setDescription]= useState('')
    const[durationMinutes,setDurationMinutes]= useState(30)
    const[ispublished, setIspublished]= useState(false)
    const[saving, setSaving]= useState(false)
    const[message,setMessage]= useState('')

    
async function loadExam(examId: string) {
  if (!supabase) {
    setMessage('Supabase is not configured.')
    return
  }

  const { data, error } = await supabase
    .from('exams')
    .select('title, description, duration_seconds, is_published')
    .eq('id', examId)
    .single()

  if (error) {
    setMessage(`Could not load exam: ${error.message}`)
    return
  }

  setTitle(data.title)
  setDescription(data.description ?? '')
  setDurationMinutes(data.duration_seconds / 60)
  setIspublished(data.is_published)
}

useEffect(() => {
  if (examId) {
    void loadExam(examId)
  }
}, [examId])


    async function handleSaveExam(){
        if(!supabase){
            setMessage('Supabase is not configured.')
            return
        }

       if(!title.trim()){
        setMessage('please enter an exam title.')
        return
       }
       if(!Number.isFinite(durationMinutes) || durationMinutes<1){
        setMessage('Duration must be at least 1 minute.')
        return
       }
       setSaving(true)
       setMessage('') 
       
       
const examValues = {
  title: title.trim(),
  description: description.trim() || null,
  duration_seconds: durationMinutes * 60,
  is_published: ispublished,
}

const { error } = examId
  ? await supabase
      .from('exams')
      .update(examValues)
      .eq('id', examId)
  : await supabase
      .from('exams')
      .insert(examValues)


     setSaving(false)

    if (error) {
      setMessage(`Could not save exam: ${error.message}`)
      return
    }
    setMessage(examId ? 'Exam updated successfully.' : 'Exam created successfully.')
    navigate('/admin')
  }

  return (
    <section className="mx-auto max-w-2xl space-y-6">
      <header>
        <p className="text-sm font-semibold text-blue-700">
          Administrator
        </p>
        <h1 className="mt-1 text-3xl font-bold">{examId ? 'Edit Exam' : 'Create Exam'}</h1>
        <p className="mt-2 text-slate-600">
          Set up an exam before assigning questions to it.
        </p>
      </header>

      <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <label className="block">
          <span className="text-sm font-semibold text-slate-700">
            Exam title
          </span>
          <input
            type="text"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="e.g. Chemistry - Solutions Practice"
            className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3"
          />
        </label>

        <label className="block">
          <span className="text-sm font-semibold text-slate-700">
            Description (optional)
          </span>
          <textarea
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="What will this exam help students practise?"
            rows={3}
            className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3"
          />
        </label>

        <label className="block">
          <span className="text-sm font-semibold text-slate-700">
            Duration (minutes)
          </span>
          <input
            type="number"
            min={1}
            value={durationMinutes}
            onChange={(event) =>
              setDurationMinutes(Number(event.target.value))
            }
            className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3"
          />
        </label>


        <label className="flex items-center gap-3">
          <input
            type="checkbox"
            checked={ispublished}
            onChange={(event) => setIspublished(event.target.checked)}
            className="h-4 w-4"
          />
          <span className="text-sm font-semibold text-slate-700">
            Publish exam
          </span>
        </label>

        {message && (
          <p role="status" className="text-sm text-slate-700">
            {message}
          </p>
        )}

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => navigate('/admin')}
            className="rounded-xl bg-slate-200 px-4 py-3 font-semibold text-slate-700"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={handleSaveExam}
            disabled={saving}
            className="rounded-xl bg-blue-700 px-4 py-3 font-semibold text-white disabled:opacity-50"
          >
            {saving ? 'Saving…' :examId ? 'Save Changes': 'Create Exam'}
          </button>
        </div>
      </div>
    </section>
  )
}   
        
    