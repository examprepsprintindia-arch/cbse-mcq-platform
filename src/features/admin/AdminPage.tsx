import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../integrations/supabase/client'

type Subject = {
  id: string
  name: string
  slug: string
  sort_order: number
  is_published: boolean
}

type Exam = {
  id: string
  title: string
  duration_seconds: number
  is_published: boolean
}

export function AdminPage() {
  const navigate = useNavigate()
  

  const [subjects, setSubjects] = useState<Subject[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showAddSubject, setShowAddSubject] = useState(false)
  const [subjectName, setSubjectName] = useState('')
  const [slug, setSlug] = useState('')
  const [sortOrder, setSortOrder] = useState(1)
  const [isPublished, setIsPublished] = useState(false)
  const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null)
  const [exams, setExams] = useState<Exam[]>([])
  const [loadingExams, setLoadingExams] = useState(true)
  const [examError, setExamError] = useState<string | null>(null)
  
  
    async function loadSubjects() {
      if (!supabase) {
        setError('Supabase is not configured.')
        setLoading(false)
        return
      }

      const { data, error } = await supabase
        .from('subjects')
        .select('id, name, slug, sort_order, is_published')
        .order('sort_order')

      if (error) {
        setError(error.message)
      } else {
        setSubjects((data ?? []) as Subject[])
      }

      setLoading(false)
    }
    
    async function loadExams() {
      if (!supabase) {
       setExamError('Supabase is not configured.')
       setLoadingExams(false)
       return
  }

  const { data, error } = await supabase
    .from('exams')
    .select('id, title, duration_seconds, is_published')
    .order('created_at', { ascending: false })

  if (error) {
    setExamError(error.message)
  } else {
    setExams((data ?? []) as Exam[])
  }

  setLoadingExams(false)
}

    useEffect(() => {
    void loadSubjects()
    void loadExams()
  }, [])
    async function handleSaveSubject() {
      if (!supabase) {
  alert('Supabase is not configured.')
  return
}
      if (!subjectName.trim()) {
        alert('Please enter a subject name.')
        return
   }
      if (!slug.trim()) {
        alert('Please enter a slug.')
        return
   }
      if (sortOrder < 1) {
         alert('Sort order must be 1 or greater.')
         return
}
  const { error } = await supabase
  .from('subjects')
  .insert({
    name: subjectName.trim(),
    slug: slug.trim(),
    sort_order: sortOrder,
    is_published: isPublished,
  })
    if (error) {
      alert(`Failed to save subject: ${error.message}`)
      return
}
    await loadSubjects()
    setSubjectName('')
    setSlug('')
    setSortOrder(1)
    setIsPublished(false)

    setShowAddSubject(false)

    alert('Subject saved successfully.')
    console.log('Saving subject:', {
      subjectName,
      slug,
      sortOrder,
      isPublished,
    })
  }

  return (
    <section className="space-y-6">

      
      <header>
        <p className="text-sm font-semibold text-blue-700">Administrator</p>
        <h1 className="mt-1 text-3xl font-bold">Content management</h1>
        <p className="mt-2 text-slate-600">
          Manage subjects, chapters, questions, and exams.
        </p>

         <button
          type="button"
          onClick={() => navigate('/admin/exams/new')}
          className="mt-4 rounded-xl bg-blue-700 px-4 py-3 text-sm font-semibold text-white"
        >
          + Create Exam
        </button>
      </header>

      
<section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
  <h2 className="text-xl font-bold">Exams</h2>
  

  {loadingExams && (
    <p className="mt-6 text-sm text-slate-500">
      Loading exams…
    </p>
  )}

  {examError && (
    <p className="mt-6 rounded-xl bg-rose-50 p-4 text-sm text-rose-700">
      {examError}
    </p>
  )}

  {!loadingExams && !examError && (
    <div className="mt-6 space-y-3">
      {exams.length === 0 ? (
        <p className="text-sm text-slate-500">
          No exams found.
        </p>
      ) : (
        exams.map((exam) => (
          <article
            key={exam.id}
            className="rounded-2xl border border-slate-200 p-5"
          >
            <div className="grid grid-cols-[minmax(0,1fr)_100px_60px] items-center gap-4">
              <div>
                <h3 className="font-bold text-slate-900">
                  {exam.title}
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Duration: {Math.round(exam.duration_seconds / 60)} minutes
                </p>
              </div>

              <span
                className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${
                  exam.is_published
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {exam.is_published ? 'Published' : 'Draft'}
              </span>

              
              {!exam.is_published && (
              <button
                type="button"
                onClick={() => navigate(`/admin/exams/${exam.id}/edit`)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700"
              >
                Edit
             </button>
)}

            </div>
          </article>
        ))
      )}
    </div>
  )}
</section>
  
    

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold">Subjects</h2>
          </div>

          <button
            type="button"
            onClick={() => setShowAddSubject(true)}
            className="rounded-xl bg-blue-700 px-4 py-2 text-sm font-semibold text-white"
          >
            + Add Subject
          </button>
        </div>

        {loading && (
          <p className="mt-6 text-sm text-slate-500">
            Loading subjects…
          </p>
        )}

        {error && (
          <p className="mt-6 rounded-xl bg-rose-50 p-4 text-sm text-rose-700">
            {error}
          </p>
        )}

        {!loading && !error && (
          <div className="mt-6 space-y-3">
            {subjects.length === 0 ? (
              <p className="text-sm text-slate-500">
                No subjects found.
              </p>
            ) : (
              subjects.map((subject) => (
                <article
               key={subject.id}
               className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-slate-300 hover:shadow-md"
>
            <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
            <h3 className="text-lg font-bold text-slate-900">
            {subject.name}
      </h3>

      <p className="mt-1 text-sm text-slate-500">
        /{subject.slug}
      </p>
    </div>

    <span
      className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${
        subject.is_published
          ? 'bg-emerald-50 text-emerald-700'
          : 'bg-slate-100 text-slate-600'
      }`}
    >
      {subject.is_published ? 'Published' : 'Draft'}
    </span>
  </div>

  <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
    <p className="text-sm text-slate-500">
      Subject content
    </p>

    <button
      type="button"
      onClick={() => navigate(`/admin/subjects/${subject.id}`)}

      
      className="rounded-lg px-3 py-2 text-sm font-semibold text-blue-700 transition hover:bg-blue-50"
    >
      Manage →

    </button>
  </div>
</article>
                  
        
  ))
    )}
     </div>
        )}
      </section>

      {selectedSubject && (
  <div className="mt-6 rounded-2xl border border-blue-200 bg-blue-50 p-5">
    <p className="text-sm font-semibold text-blue-700">
      Selected Subject
    </p>

    <h3 className="mt-1 text-lg font-bold text-slate-900">
      {selectedSubject.name}
    </h3>

    <p className="mt-1 text-sm text-slate-600">
      /{selectedSubject.slug}
    </p>
  </div>
)}

      {showAddSubject && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4">
        <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
         <h2 className="text-xl font-bold">Add Subject</h2>

      <p className="mt-2 text-sm text-slate-500">
        Create a new subject for your Class 12 content.
      </p>  
        <label className="mt-5 block">
  <span className="text-sm font-semibold text-slate-700">
    Subject Name
  </span>

  <input
    type="text"
    placeholder="e.g. Chemistry"
    value={subjectName}
    onChange={(e) => setSubjectName(e.target.value)} 
    className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-900 outline-none focus:border-blue-500"
  />
</label>
      <label className="mt-5 block">
  <span className="text-sm font-semibold text-slate-700">
    Slug
  </span>

  <input
    type="text"
    placeholder="e.g. chemistry"
    value={slug}
    onChange={(e) => setSlug(e.target.value)}
    className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-900 outline-none focus:border-blue-500"
  />
</label>
<label className="mt-5 block">
  <span className="text-sm font-semibold text-slate-700">
    Sort Order
  </span>

  <input
    type="number"
    placeholder="e.g. 2"
    value={sortOrder}
    onChange={(e) => setSortOrder(Number(e.target.value))}
    className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-900 outline-none focus:border-blue-500"
  />
</label>
<label className="mt-5 flex items-center gap-3">
  <input
    type="checkbox"
     checked={isPublished}
     onChange={(e) => setIsPublished(e.target.checked)}
    className="h-4 w-4"
  />

  <span className="text-sm font-semibold text-slate-700">
    Published
  </span>
</label>
  
     <div className="mt-6 flex gap-3">
  <button
    type="button"
    onClick={() => setShowAddSubject(false)}
    className="rounded-xl bg-slate-200 px-4 py-2 text-sm font-semibold text-slate-700"
  >
    Cancel
  </button>

  <button
    type="button"
    onClick={handleSaveSubject}
    className="rounded-xl bg-blue-700 px-4 py-2 text-sm font-semibold text-white"
  >
    Save Subject
  </button>
</div>

</div>
</div>
  
)}
    </section>
  )
}