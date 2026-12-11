 import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { supabase } from '../../integrations/supabase/client'

export function ChapterManagementPage() {
  const { subjectId } = useParams<{ subjectId: string }>()

  const [subject, setSubject] = useState<{
  id: string
  name: string
  slug: string
} | null>(null)

const [chapters, setChapters] = useState<
  Array<{
    id: string
    name: string
    slug: string
    sort_order: number
    is_published: boolean
  }>
>([])
const [showAddChapter,setShowAddChapter]=useState(false)
const[chapterName,setChapterName]=useState('')
const[chapterSlug,setChapterSlug]=useState('')

async function handleSaveChapter(){
  if(!supabase || !subjectId){
    return
  }

  const name=chapterName.trim()
  const slug=chapterSlug.trim()

  if(!name ||!slug){
    alert('please provide both chapter name and slug')
    return
  }

  const{data: newChapter,error}=await supabase.from('chapters').insert({
    subject_id:subjectId,
    name,
    slug,
    sort_order:chapters.length+1,
    is_published:false,
  })
  .select('id,name,slug,sort_order,is_published')
  .single()  

  
  
if (error || !newChapter) {
  alert(`Failed to save chapter: ${error?.message ?? 'No chapter returned.'}`)
  return
}


  setChapters((currentChapters)=>[
    ...currentChapters,
    {
      id:crypto.randomUUID(),
      name,
      slug,
      sort_order:chapters.length + 1,
      is_published:false,
    },
  
])

setChapterName('')
setChapterSlug('')
setShowAddChapter(false)
}

useEffect(() => {
  async function loadSubject() {
    if (!supabase || !subjectId) {
      return
    }

    const { data, error } = await supabase
      .from('subjects')
      .select('id, name, slug')
      .eq('id', subjectId)
      .single()

    if (error) {
      console.error('Failed to load subject:', error.message)
      return
    }

    setSubject(data)

    const { data: chapterData, error: chapterError } = await supabase
      .from('chapters')
      .select('id, name, slug, sort_order, is_published')
      .eq('subject_id', subjectId)
      .order('sort_order')

    if (chapterError) {
  console.error('Failed to load chapters:', chapterError.message)
  return
}

setChapters(chapterData ?? [])
  }

  void loadSubject()
}, [subjectId])

  console.log('Managing subject:', subjectId)

  return (
  <section className="space-y-6">

  <header className="flex flex-wrap items-end justify-between gap-4">
  <div>
    <p className="text-sm font-semibold text-blue-700">
      Content Management
    </p>

    <h1 className="mt-1 text-2xl font-bold text-slate-900">
      {subject ? subject.name : 'Loading...'}
    </h1>

    <p className="mt-2 text-sm text-slate-500">
      Manage chapters for this subject.
    </p>
  </div>

  <button
    type="button"
    onClick={()=>setShowAddChapter(true)}
    className="rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-800"
  >
    + Add Chapter
  </button>
</header>
  <div className="mt-6 space-y-3">
  {chapters.length === 0 ? (
    <p className="text-sm text-slate-500">
      No chapters found.
    </p>
  ) : (
    chapters.map((chapter) => (
      <article
        key={chapter.id}
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <h2 className="font-bold text-slate-900">
          {chapter.name}
        </h2>

        <p className="mt-1 text-sm text-slate-500">
          /{chapter.slug}
        </p>

        <p className="mt-2 text-xs text-slate-500">
          {chapter.is_published ? 'Published' : 'Draft'}
        </p>

        <a
           href={`/admin/subjects/${subjectId}/chapters/${chapter.id}/questions/new`}
           className="mt-4 inline-block rounded-xl bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
        >
         Manage Questions
        </a>
      </article>
    ))
  )}
  </div>
  {showAddChapter &&(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <h2 className="text-lg font-bold text-slate-900">
          Add Chapter
        </h2>


        <p className="mt-2 text-sm text-slate-500">
          Create a chapter for {subject?.name ?? 'this subject'}.
        </p>

        <label className="mt-5 block">
          <span className="text-sm font-semibold text-slate-700">
            Chapter Name
          </span>

          <input
            type="text"
            value={chapterName}
            onChange={(event)=>setChapterName(event.target.value)}
            placeholder="e.g.Electricity"
            className="mt-2  w-full rounded-xl border border-slate-300 px-4 py-2  text-slate-900 outline-none focus:border-blue-500"
            />

        </label>
        <label className="mt-5 block">
          <span className="text-sm font-semibold text-slate-700">
            Chapter slug
          </span>

          <input 
             type="text"
             value={chapterSlug}
             onChange={(event)=>setChapterSlug(event.target.value)}
             placeholder="e.g.electricity"
             className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-900 outline-none focus:border-blue-500"
             />
        </label>


      <div className="mt-6 flex justify-end gap-3">
       <button 
          type="button"
          onClick={() => setShowAddChapter(false)}
          className="rounded-xl bg-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-200"
          >
            Cancel
          </button>
        <button 
          type="button"
          onClick={()=>void handleSaveChapter()}
          className="rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
          >
            Save Chapter
        </button>  
       </div>
     </div>
    </div>
)}
</section>
  )
}