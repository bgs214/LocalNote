import type { ReactNode } from "react"
import { useEffect, useMemo, useRef, useState, type ChangeEvent } from "react"
import {
  Archive, ArrowDownToLine, ArrowLeft, Check, CheckCheck, ChevronDown, FileText,
  Heart, Inbox, Lightbulb, Menu, Moon, MoreHorizontal, Plus, Search, Sparkles,
  Sun, Tag, Trash2, Undo2, X, BookOpen, BriefcaseBusiness, Pencil, Command,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"

type Note = {
  id: string; title: string; content: string; category: string; color: string
  favorite: boolean; archived: boolean; trashed: boolean; createdAt: string; updatedAt: string
}
type View = "all" | "favorites" | "archive" | "trash"
const KEY = "localnote-notes-v1"
const THEME_KEY = "localnote-theme-v1"
const categoryList = [
  { name: "Personal", color: "personal" }, { name: "Work", color: "work" },
  { name: "Ideas", color: "ideas" }, { name: "Reading", color: "reading" },
]
const ago = (hours: number) => new Date(Date.now() - hours * 3600000).toISOString()
const starters: Note[] = [
  { id:"welcome", title:"A little space for your thoughts", content:"Welcome to LocalNote.\n\nA quiet place to collect ideas, make plans, and keep the small things from slipping away. Your notes stay in this browser — no account, no cloud, no noise.\n\nA few things to try:\n• Create a note with the New note button\n• Give it a category\n• Star the notes you want close by\n• Export a backup whenever you like\n\nMake yourself at home.", category:"Personal", color:"lavender", favorite:true, archived:false, trashed:false, createdAt:ago(72), updatedAt:ago(3) },
  { id:"weekend", title:"The weekend reset", content:"A slower weekend, with a little room to breathe.\n\n□ Clear the desk and put on a playlist\n□ Pick up fresh coffee beans\n□ Take the long way on the afternoon walk\n□ Prep a few easy lunches for the week\n□ Read for at least twenty minutes\n\nLeave some space for doing absolutely nothing.", category:"Personal", color:"peach", favorite:true, archived:false, trashed:false, createdAt:ago(48), updatedAt:ago(12) },
  { id:"ideas", title:"Project ideas to explore", content:"A few sparks worth coming back to:\n\n01 / A tiny website that does one thing beautifully.\n02 / A reading log with notes that are actually useful later.\n03 / A collection of interesting places, saved with a sentence about why.\n\nThe best ideas usually start as rough notes.", category:"Ideas", color:"mint", favorite:false, archived:false, trashed:false, createdAt:ago(22), updatedAt:ago(22) },
  { id:"reading", title:"Reading list", content:"Books to spend more time with\n\n— The Creative Act\n— Four Thousand Weeks\n— A Swim in a Pond in the Rain\n— The Design of Everyday Things\n\nKeep a line or two about what stays with you after each one.", category:"Reading", color:"blue", favorite:false, archived:false, trashed:false, createdAt:ago(120), updatedAt:ago(46) },
  { id:"launch", title:"Launch checklist", content:"Before calling it ready:\n\n□ Check the smallest screen size\n□ Give every control a clear label\n□ Test keyboard navigation\n□ Make sure the empty states feel helpful\n□ Write down what can wait until version two\n\nDone is a starting point, not a finish line.", category:"Work", color:"yellow", favorite:false, archived:false, trashed:false, createdAt:ago(168), updatedAt:ago(90) },
]
function readNotes(): Note[] {
  try { const data = localStorage.getItem(KEY); return data ? JSON.parse(data) as Note[] : starters }
  catch { return starters }
}
function dateLabel(value: string) {
  const date = new Date(value)
  return date.toDateString() === new Date().toDateString()
    ? "Today, " + date.toLocaleTimeString([], {hour:"numeric",minute:"2-digit"})
    : date.toLocaleDateString([], {month:"short",day:"numeric"})
}
function wordCount(text: string) { return text.trim() ? text.trim().split(/\s+/).length : 0 }
function preview(text: string) { return text.replace(/\s+/g," ").trim() || "No additional text" }
function blankNote(): Note {
  const stamp = new Date().toISOString()
  return { id: crypto.randomUUID(), title:"", content:"", category:"Personal", color:"lavender", favorite:false, archived:false, trashed:false, createdAt:stamp, updatedAt:stamp }
}
function App() {
  const [notes, setNotes] = useState<Note[]>(readNotes)
  const [selected, setSelected] = useState<string | null>("welcome")
  const [view, setView] = useState<View>("all")
  const [category, setCategory] = useState<string | null>(null)
  const [query, setQuery] = useState("")
  const [theme, setTheme] = useState(() => localStorage.getItem(THEME_KEY) || "light")
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [mobileList, setMobileList] = useState(false)
  const [saved, setSaved] = useState(false)
  const searchRef = useRef<HTMLInputElement>(null)
  const importRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(notes))
    setSaved(true)
    const t = window.setTimeout(() => setSaved(false), 900)
    return () => window.clearTimeout(t)
  }, [notes])
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem(THEME_KEY, theme)
  }, [theme])

  const visible = useMemo(() => notes.filter(n => {
    if (view === "trash") return n.trashed
    if (view === "archive") return n.archived && !n.trashed
    if (n.trashed || n.archived) return false
    if (view === "favorites" && !n.favorite) return false
    if (category && n.category !== category) return false
    return !query || n.title.toLowerCase().includes(query.toLowerCase()) || n.content.toLowerCase().includes(query.toLowerCase())
  }).sort((a,b) => Date.parse(b.updatedAt)-Date.parse(a.updatedAt)), [notes,view,category,query])
  const active = notes.filter(n => !n.archived && !n.trashed)
  const current = notes.find(n => n.id === selected && visible.some(v => v.id === n.id)) || null

  function update(id: string, patch: Partial<Note>) {
    setNotes(list => list.map(n => n.id === id ? {...n,...patch,updatedAt:new Date().toISOString()} : n))
  }
  function createNote() {
    const note = blankNote()
    setNotes(list => [note,...list]); setSelected(note.id); setView("all"); setCategory(null); setQuery("")
    setSidebarOpen(false); setMobileList(false)
  }
  function changeView(next: View) {
    setView(next); setCategory(null); setSelected(null); setSidebarOpen(false); setMobileList(false)
  }
  function exportBackup() {
    const file = new Blob([JSON.stringify({app:"LocalNote",version:1,exportedAt:new Date().toISOString(),notes},null,2)],{type:"application/json"})
    download(file,`localnote-backup-${new Date().toISOString().slice(0,10)}.json`)
  }
  function exportMarkdown(note: Note) {
    const md = `# ${note.title || "Untitled note"}\n\n> ${note.category} · Updated ${dateLabel(note.updatedAt)}\n\n${note.content}\n`
    download(new Blob([md],{type:"text/markdown;charset=utf-8"}), (note.title || "untitled-note").toLowerCase().replace(/[^a-z0-9]+/g,"-")+".md")
  }
  function download(blob: Blob, name: string) {
    const url = URL.createObjectURL(blob); const link = document.createElement("a")
    link.href = url; link.download = name; link.click(); URL.revokeObjectURL(url)
  }
  async function importBackup(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]; if (!file) return
    try {
      const parsed = JSON.parse(await file.text())
      const incoming = Array.isArray(parsed) ? parsed : parsed.notes
      if (!Array.isArray(incoming)) throw new Error("Invalid backup")
      const valid = incoming.filter((n: unknown): n is Note => !!n && typeof n === "object" && typeof (n as Note).id === "string" && typeof (n as Note).content === "string")
      setNotes(old => { const map = new Map<string, Note>(old.map(n=>[n.id,n] as const)); valid.forEach(n=>map.set(n.id,n)); return [...map.values()] })
    } catch { window.alert("That file doesn't look like a LocalNote backup.") }
    finally { event.target.value = "" }
  }
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); searchRef.current?.focus() }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "n") { e.preventDefault(); createNote() }
      if (e.key === "Escape") { setSidebarOpen(false); setMobileList(false) }
    }
    window.addEventListener("keydown",onKey); return () => window.removeEventListener("keydown",onKey)
  }, [])

  const heading = category || ({all:"All notes",favorites:"Favorites",archive:"Archive",trash:"Trash"} as Record<View,string>)[view]
  return <div className="app-shell">
    <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
      <div className="brand-row"><div className="brand-mark"><FileText size={18}/></div><span className="brand-name">localnote<span>.</span></span><Button className="mobile-only close-sidebar" variant="ghost" size="icon-sm" onClick={()=>setSidebarOpen(false)} aria-label="Close sidebar"><X/></Button></div>
      <Button className="new-note-button" onClick={createNote}><Plus size={17}/> New note <kbd>⌘ N</kbd></Button>
      <div className="sidebar-label">WORKSPACE</div>
      <nav className="nav-group" aria-label="Workspace">
        <NavButton icon={<Inbox/>} label="All notes" count={active.length} active={view==="all"&&!category} onClick={()=>changeView("all")}/>
        <NavButton icon={<Heart/>} label="Favorites" count={active.filter(n=>n.favorite).length} active={view==="favorites"} onClick={()=>changeView("favorites")}/>
        <NavButton icon={<Archive/>} label="Archive" count={notes.filter(n=>n.archived&&!n.trashed).length} active={view==="archive"} onClick={()=>changeView("archive")}/>
        <NavButton icon={<Trash2/>} label="Trash" count={notes.filter(n=>n.trashed).length} active={view==="trash"} onClick={()=>changeView("trash")}/>
      </nav>
      <Separator className="sidebar-divider"/>
      <div className="sidebar-section-heading"><span className="sidebar-label">YOUR CATEGORIES</span><Button variant="ghost" size="icon-xs" aria-label="Clear category" onClick={()=>{setCategory(null);setView("all")}}><Plus/></Button></div>
      <div className="category-nav">{categoryList.map(c=><button key={c.name} className={`category-link ${category===c.name?"active":""}`} onClick={()=>{setView("all");setCategory(c.name);setSelected(null);setSidebarOpen(false)}}><i className={`category-dot dot-${c.color}`}/><span>{c.name}</span><span className="category-count">{active.filter(n=>n.category===c.name).length}</span></button>)}</div>
      <div className="sidebar-spacer"/>
      <div className="sidebar-bottom-card"><Sparkles size={16}/><div><strong>Your notes, your space.</strong><p>Private by design. Saved on this device.</p></div></div>
      <div className="sidebar-footer"><span><i className="status-dot"/> All changes saved</span><small>v1.0</small></div>
    </aside>
    {sidebarOpen && <button className="mobile-scrim" onClick={()=>setSidebarOpen(false)} aria-label="Close navigation"/>}
    <main className="main-area">
      <header className="topbar">
        <div className="topbar-left"><Button className="mobile-only menu-button" size="icon-sm" variant="ghost" aria-label="Open menu" onClick={()=>setSidebarOpen(true)}><Menu/></Button><div className="breadcrumb"><span>Workspace</span><b>/</b><strong>{heading}</strong></div></div>
        <div className="topbar-actions">
          <div className="search-wrap"><Search size={16}/><Input ref={searchRef} value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search notes..." aria-label="Search notes"/>{query?<button className="clear-search" onClick={()=>setQuery("")} aria-label="Clear search"><X size={14}/></button>:<kbd>⌘ K</kbd>}</div>
          <Separator orientation="vertical" className="topbar-separator"/>
          <Button variant="ghost" size="icon" aria-label="Toggle theme" onClick={()=>setTheme(theme==="dark"?"light":"dark")}>{theme==="dark"?<Sun/>:<Moon/>}</Button>
          <Button variant="ghost" size="icon" aria-label="Export backup" onClick={exportBackup}><ArrowDownToLine/></Button><Button variant="ghost" size="icon" aria-label="Import backup" onClick={()=>importRef.current?.click()}><Undo2/></Button>
          <button className="avatar" aria-label="Local profile">B</button>
        </div>
      </header>
      <div className="workspace">
        <section className={`notes-panel ${current?"has-selection":""} ${mobileList?"mobile-list-open":""}`}>
          <div className="panel-heading"><div><div className="eyebrow">YOUR COLLECTION</div><div className="panel-title-row"><h1>{heading}</h1><Badge variant="secondary">{visible.length}</Badge></div></div><Button variant="outline" size="sm" onClick={createNote}><Plus size={15}/> New</Button></div>
          <div className="list-sort-row"><span>{visible.length} {visible.length===1?"note":"notes"}</span><span>Recently edited <ChevronDown size={13}/></span></div>
          <div className="notes-list">
            {visible.length===0?<div className="empty-list"><div className="empty-icon"><FileText/></div><strong>{query?"No notes found":view==="trash"?"Nothing in the trash":"A fresh page"}</strong><p>{query?"Try another search term.":"Create a note and let the ideas flow."}</p>{!query&&view!=="trash"&&<Button size="sm" variant="outline" onClick={createNote}><Plus size={14}/> Create a note</Button>}</div>:visible.map(note=><NoteItem key={note.id} note={note} active={current?.id===note.id} onClick={()=>{setSelected(note.id);setMobileList(false)}}/>)}
          </div>
          <div className="list-footer"><span>{visible.length} {visible.length===1?"note":"notes"} shown</span><span><Check size={12}/> Stored locally</span></div>
        </section>
        <section className={`editor-panel ${mobileList?"mobile-editor-hidden":""}`}>
          {current?<div className="editor-content" key={current.id}>
            <div className="editor-toolbar"><div className="editor-breadcrumb"><button className="mobile-only back-button" onClick={()=>setMobileList(true)}><ArrowLeft size={14}/> Notes</button><i className={`category-dot dot-${current.category.toLowerCase()}`}/>{current.category}<b>/</b>{dateLabel(current.updatedAt)}</div><div className="editor-actions">
              <Button variant="ghost" size="icon-sm" aria-label="Toggle favorite" className={current.favorite?"favorite-active":""} onClick={()=>update(current.id,{favorite:!current.favorite})}><Heart fill={current.favorite?"currentColor":"none"}/></Button>
              <Button variant="ghost" size="icon-sm" aria-label="Export note as Markdown" onClick={()=>exportMarkdown(current)}><ArrowDownToLine/></Button>
              <details className="more-menu"><summary aria-label="More note actions"><MoreHorizontal size={17}/></summary><div className="action-menu"><button onClick={()=>{update(current.id,{archived:!current.archived});setSelected(null)}}><Archive size={14}/>{current.archived?"Move to notes":"Archive note"}</button><button className="danger-action" onClick={()=>{update(current.id,{trashed:true,archived:false});setSelected(null)}}><Trash2 size={14}/>Move to trash</button></div></details>
            </div></div>
            <div className="editor-paper">
              <Input className="note-title-input" aria-label="Note title" value={current.title} onChange={e=>update(current.id,{title:e.target.value})} placeholder="Untitled note"/>
              <div className="note-meta"><span><Pencil size={12}/> Edited {dateLabel(current.updatedAt)}</span><b>·</b><span>{wordCount(current.content)} words</span>{saved&&<span className="saved-indicator"><Check size={12}/> Saved</span>}</div>
              <Separator className="paper-divider"/>
              <Textarea className="note-body-input" aria-label="Note content" value={current.content} onChange={e=>update(current.id,{content:e.target.value})} placeholder="Start writing something..."/>
              <div className="editor-bottom"><label className="tag-select"><Tag size={13}/><select aria-label="Note category" value={current.category} onChange={e=>update(current.id,{category:e.target.value})}>{categoryList.map(c=><option key={c.name}>{c.name}</option>)}</select><ChevronDown size={12}/></label><span className="autosave-label"><CheckCheck size={13}/> Auto-saved to this device</span></div>
            </div>
            <div className="editor-hint"><Command size={12}/> Your notes are private and stored only in this browser.</div>
          </div>:view==="trash"&&visible.length>0?<div className="trash-view"><div className="empty-icon"><Trash2/></div><h2>Recently deleted</h2><p>Restore a note or remove it permanently.</p>{visible.map(note=><div className="trash-item" key={note.id}><div><strong>{note.title||"Untitled note"}</strong><span>{preview(note.content).slice(0,65)}</span></div><Button size="sm" variant="outline" onClick={()=>update(note.id,{trashed:false})}><Undo2 size={14}/> Restore</Button><Button size="icon-sm" variant="ghost" aria-label="Delete permanently" onClick={()=>setNotes(list=>list.filter(n=>n.id!==note.id))}><Trash2/></Button></div>)}</div>:<div className="empty-editor"><div className="empty-art"><div className="art-spark one"><Sparkles size={15}/></div><div className="art-paper"><i/><i/><i/><i/></div><div className="art-spark two"><Lightbulb size={17}/></div></div><Badge variant="outline">A little breathing room</Badge><h2>{query?"Nothing here just yet":"Make room for a new idea."}</h2><p>{query?"We couldn't find a note matching your search. Try another word or phrase.":"Pick a note from your list or start with a blank page. Your next great thought has to start somewhere."}</p><Button onClick={createNote}><Plus size={16}/> Create a note</Button><div className="empty-shortcut"><kbd>⌘</kbd><kbd>N</kbd><span>to start a new note</span></div></div>}
        </section>
      </div>
    </main>
    <input ref={importRef} type="file" accept=".json,application/json" hidden onChange={importBackup}/>
    <div className="import-access"><button onClick={()=>importRef.current?.click()}>Import backup</button></div>
  </div>
}

function NavButton({icon,label,count,active,onClick}:{icon:ReactNode;label:string;count:number;active:boolean;onClick:()=>void}) {
  return <button className={`nav-item ${active?"active":""}`} onClick={onClick}><span className="nav-icon">{icon}</span><span>{label}</span><small>{count}</small></button>
}
function NoteItem({note,active,onClick}:{note:Note;active:boolean;onClick:()=>void}) {
  return <button className={`note-list-item ${active?"active":""}`} onClick={onClick}><div className="note-row-title"><i className={`note-color color-${note.color}`}/><strong>{note.title||"Untitled note"}</strong>{note.favorite&&<Heart size={12} fill="currentColor" className="note-heart"/>}</div><p>{preview(note.content).slice(0,105)}</p><div className="note-row-meta"><span className={`category-pill pill-${note.category.toLowerCase()}`}>{note.category}</span><time>{dateLabel(note.updatedAt)}</time></div></button>
}
export default App
