import type { ReactNode } from "react"
import { useEffect, useMemo, useRef, useState, type ChangeEvent } from "react"
import {
  Archive,
  ArrowDownToLine,
  Check,
  FileText,
  Heart,
  Moon,
  Plus,
  Search,
  Sun,
  Trash2,
  Undo2,
  Upload,
  X,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { Textarea } from "@/components/ui/textarea"

type Note = {
  id: string
  title: string
  content: string
  category: string
  favorite: boolean
  archived: boolean
  trashed: boolean
  createdAt: string
  updatedAt: string
}

type View = "all" | "favorites" | "archive" | "trash"

const STORAGE_KEY = "localnote-notes-v1"
const THEME_KEY = "localnote-theme-v1"
const categories = ["Personal", "Work", "Ideas", "Reading"]

function loadNotes(): Note[] {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (!stored) return []
    const parsed = JSON.parse(stored) as Note[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function newNote(): Note {
  const now = new Date().toISOString()
  return {
    id: crypto.randomUUID(),
    title: "",
    content: "",
    category: "Personal",
    favorite: false,
    archived: false,
    trashed: false,
    createdAt: now,
    updatedAt: now,
  }
}

function formatDate(value: string) {
  const date = new Date(value)
  if (date.toDateString() === new Date().toDateString()) {
    return `Today at ${date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`
  }
  return date.toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" })
}

function getPreview(content: string) {
  return content.trim().replace(/\s+/g, " ") || "No additional text"
}

function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement("a")
  anchor.href = url
  anchor.download = filename
  anchor.click()
  URL.revokeObjectURL(url)
}

function App() {
  const [notes, setNotes] = useState<Note[]>(loadNotes)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [view, setView] = useState<View>("all")
  const [category, setCategory] = useState<string | null>(null)
  const [query, setQuery] = useState("")
  const [theme, setTheme] = useState(() => localStorage.getItem(THEME_KEY) ?? "light")
  const [saved, setSaved] = useState(false)
  const importRef = useRef<HTMLInputElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(notes))
    setSaved(true)
    const timeout = window.setTimeout(() => setSaved(false), 1000)
    return () => window.clearTimeout(timeout)
  }, [notes])

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark")
    localStorage.setItem(THEME_KEY, theme)
  }, [theme])

  const visibleNotes = useMemo(() => {
    return notes
      .filter((note) => {
        if (view === "trash") return note.trashed
        if (view === "archive") return note.archived && !note.trashed
        if (note.archived || note.trashed) return false
        if (view === "favorites" && !note.favorite) return false
        if (category && note.category !== category) return false
        if (!query.trim()) return true
        const search = query.toLowerCase()
        return note.title.toLowerCase().includes(search) || note.content.toLowerCase().includes(search)
      })
      .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))
  }, [notes, view, category, query])

  const selectedNote = notes.find((note) => note.id === selectedId && visibleNotes.some((item) => item.id === note.id)) ?? null
  const activeNotes = notes.filter((note) => !note.archived && !note.trashed)
  const counts: Record<View, number> = {
    all: activeNotes.length,
    favorites: activeNotes.filter((note) => note.favorite).length,
    archive: notes.filter((note) => note.archived && !note.trashed).length,
    trash: notes.filter((note) => note.trashed).length,
  }

  function updateNote(id: string, patch: Partial<Note>) {
    setNotes((current) =>
      current.map((note) =>
        note.id === id ? { ...note, ...patch, updatedAt: new Date().toISOString() } : note,
      ),
    )
  }

  function createNote() {
    const note = newNote()
    setNotes((current) => [note, ...current])
    setSelectedId(note.id)
    setView("all")
    setCategory(null)
    setQuery("")
  }

  function changeView(nextView: View) {
    setView(nextView)
    setCategory(null)
    setSelectedId(null)
  }

  function exportBackup() {
    const backup = {
      app: "LocalNote",
      version: 1,
      exportedAt: new Date().toISOString(),
      notes,
    }
    download(
      new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" }),
      `localnote-backup-${new Date().toISOString().slice(0, 10)}.json`,
    )
  }

  function exportMarkdown(note: Note) {
    const markdown = `# ${note.title || "Untitled note"}\n\nCategory: ${note.category}\nUpdated: ${formatDate(note.updatedAt)}\n\n${note.content}\n`
    const filename = (note.title || "untitled-note").toLowerCase().replace(/[^a-z0-9]+/g, "-")
    download(new Blob([markdown], { type: "text/markdown;charset=utf-8" }), `${filename}.md`)
  }

  async function importBackup(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return

    try {
      const parsed: unknown = JSON.parse(await file.text())
      const imported = Array.isArray(parsed)
        ? parsed
        : parsed && typeof parsed === "object" && "notes" in parsed
          ? (parsed as { notes: unknown }).notes
          : null

      if (!Array.isArray(imported)) throw new Error("Invalid backup")
      const validNotes = imported.filter(
        (item): item is Note =>
          !!item &&
          typeof item === "object" &&
          typeof (item as Note).id === "string" &&
          typeof (item as Note).content === "string",
      )

      setNotes((current) => {
        const merged = new Map<string, Note>(current.map((note) => [note.id, note]))
        validNotes.forEach((note) => merged.set(note.id, note))
        return [...merged.values()]
      })
    } catch {
      window.alert("That file is not a valid LocalNote backup.")
    } finally {
      event.target.value = ""
    }
  }

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault()
        searchRef.current?.focus()
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "n") {
        event.preventDefault()
        createNote()
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])

  function moveToTrash(note: Note) {
    updateNote(note.id, { trashed: true, archived: false })
    setSelectedId(null)
  }

  function restoreNote(note: Note) {
    updateNote(note.id, { trashed: false, archived: false })
  }

  function removeForever(note: Note) {
    if (!window.confirm(`Permanently delete "${note.title || "Untitled note"}"?`)) return
    setNotes((current) => current.filter((item) => item.id !== note.id))
    setSelectedId(null)
  }

  return (
    <div className="min-h-svh bg-background text-foreground">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b px-4 py-4 md:px-8">
        <div className="flex items-center gap-3">
          <FileText className="size-5" />
          <div>
            <h1 className="text-lg font-semibold leading-none">LocalNote</h1>
            <p className="mt-1 text-sm text-muted-foreground">Your notes, stored locally</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => importRef.current?.click()}>
            <Upload />
            Import
          </Button>
          <Button variant="outline" size="sm" onClick={exportBackup}>
            <ArrowDownToLine />
            Export
          </Button>
          <Button size="sm" onClick={createNote}>
            <Plus />
            New note
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            onClick={() => setTheme((current) => (current === "dark" ? "light" : "dark"))}
          >
            {theme === "dark" ? <Sun /> : <Moon />}
          </Button>
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-7xl grid-cols-1 gap-6 p-4 md:p-8 lg:grid-cols-[280px_minmax(0,1fr)]">
        <aside className="flex flex-col gap-6">
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">Workspace</h2>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant={view === "all" && !category ? "secondary" : "ghost"} size="sm" onClick={() => changeView("all")}>
                <FileText />
                All notes
                <Badge variant="outline">{counts.all}</Badge>
              </Button>
              <Button variant={view === "favorites" ? "secondary" : "ghost"} size="sm" onClick={() => changeView("favorites")}>
                <Heart />
                Favorites
                <Badge variant="outline">{counts.favorites}</Badge>
              </Button>
              <Button variant={view === "archive" ? "secondary" : "ghost"} size="sm" onClick={() => changeView("archive")}>
                <Archive />
                Archive
                <Badge variant="outline">{counts.archive}</Badge>
              </Button>
              <Button variant={view === "trash" ? "secondary" : "ghost"} size="sm" onClick={() => changeView("trash")}>
                <Trash2 />
                Trash
                <Badge variant="outline">{counts.trash}</Badge>
              </Button>
            </div>
          </section>

          <Separator />

          <section className="space-y-3">
            <h2 className="text-sm font-semibold">Categories</h2>
            <div className="flex flex-wrap gap-2">
              {categories.map((item) => (
                <Button
                  key={item}
                  size="sm"
                  variant={category === item ? "secondary" : "ghost"}
                  onClick={() => {
                    setView("all")
                    setCategory(category === item ? null : item)
                    setSelectedId(null)
                  }}
                >
                  {item}
                </Button>
              ))}
            </div>
          </section>

          <Separator />

          <p className="text-sm text-muted-foreground">
            Notes are saved in this browser. They are not uploaded or synced to an account.
          </p>
        </aside>

        <div className="grid min-w-0 grid-cols-1 gap-6 xl:grid-cols-[minmax(260px,340px)_minmax(0,1fr)]">
          <section className="flex min-w-0 flex-col gap-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold">
                  {category ?? ({ all: "All notes", favorites: "Favorites", archive: "Archive", trash: "Trash" } as Record<View, string>)[view]}
                </h2>
                <p className="text-sm text-muted-foreground">{visibleNotes.length} {visibleNotes.length === 1 ? "note" : "notes"}</p>
              </div>
              <Button size="icon" variant="outline" aria-label="Create note" onClick={createNote}>
                <Plus />
              </Button>
            </div>

            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                ref={searchRef}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search notes..."
                aria-label="Search notes"
                className="pl-9"
              />
              {query && (
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Clear search"
                  className="absolute right-1 top-1/2 size-7 -translate-y-1/2"
                  onClick={() => setQuery("")}
                >
                  <X />
                </Button>
              )}
            </div>

            <div className="grid gap-3">
              {visibleNotes.length === 0 ? (
                <Card>
                  <CardHeader>
                    <CardTitle>No notes found</CardTitle>
                    <CardDescription>
                      {query ? "Try a different search." : "Create a note to get started."}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {view !== "trash" && <Button onClick={createNote}><Plus /> New note</Button>}
                  </CardContent>
                </Card>
              ) : (
                visibleNotes.map((note) => (
                  <div
                    key={note.id}
                    role="button"
                    tabIndex={0}
                    aria-pressed={selectedId === note.id}
                    onClick={() => setSelectedId(note.id)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault()
                        setSelectedId(note.id)
                      }
                    }}
                    className="cursor-pointer"
                  >
                    <Card>
                      <CardHeader>
                        <div className="flex items-start justify-between gap-2">
                          <CardTitle>{note.title || "Untitled note"}</CardTitle>
                          {note.favorite && <Badge variant="secondary">Favorite</Badge>}
                        </div>
                        <CardDescription>{formatDate(note.updatedAt)}</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <p className="line-clamp-3 text-sm text-muted-foreground">{getPreview(note.content)}</p>
                        <div className="mt-3">
                          <Badge variant="outline">{note.category}</Badge>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                ))
              )}
            </div>
          </section>

          <section className="min-w-0">
            {selectedNote ? (
              <Card>
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-1">
                      <CardTitle>{selectedNote.title || "Untitled note"}</CardTitle>
                      <CardDescription>Last edited {formatDate(selectedNote.updatedAt)}</CardDescription>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={selectedNote.favorite ? "Remove from favorites" : "Add to favorites"}
                        onClick={() => updateNote(selectedNote.id, { favorite: !selectedNote.favorite })}
                      >
                        <Heart fill={selectedNote.favorite ? "currentColor" : "none"} />
                      </Button>
                      <Button variant="ghost" size="icon" aria-label="Export as Markdown" onClick={() => exportMarkdown(selectedNote)}>
                        <ArrowDownToLine />
                      </Button>
                      {view === "trash" ? (
                        <>
                          <Button variant="outline" size="sm" onClick={() => restoreNote(selectedNote)}>
                            <Undo2 />
                            Restore
                          </Button>
                          <Button variant="destructive" size="sm" onClick={() => removeForever(selectedNote)}>
                            <Trash2 />
                            Delete forever
                          </Button>
                        </>
                      ) : (
                        <>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              updateNote(selectedNote.id, { archived: !selectedNote.archived })
                              setSelectedId(null)
                            }}
                          >
                            <Archive />
                            {view === "archive" ? "Unarchive" : "Archive"}
                          </Button>
                          <Button variant="destructive" size="sm" onClick={() => moveToTrash(selectedNote)}>
                            <Trash2 />
                            Delete
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-5">
                    <div className="grid gap-2">
                      <Label htmlFor="note-title">Title</Label>
                      <Input
                        id="note-title"
                        value={selectedNote.title}
                        onChange={(event) => updateNote(selectedNote.id, { title: event.target.value })}
                        placeholder="Untitled note"
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="note-content">Content</Label>
                      <Textarea
                        id="note-content"
                        rows={18}
                        value={selectedNote.content}
                        onChange={(event) => updateNote(selectedNote.id, { content: event.target.value })}
                        placeholder="Start writing..."
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label>Category</Label>
                      <Select value={selectedNote.category} onValueChange={(value) => updateNote(selectedNote.id, { category: value })}>
                        <SelectTrigger>
                          <SelectValue placeholder="Choose a category" />
                        </SelectTrigger>
                        <SelectContent>
                          {categories.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-sm text-muted-foreground">
                        {selectedNote.content.trim() ? selectedNote.content.trim().split(/\s+/).length : 0} words
                      </p>
                      <p className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Check className="size-4" />
                        {saved ? "Saved" : "Saving automatically"}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardHeader>
                  <CardTitle>No note selected</CardTitle>
                  <CardDescription>Select a note from the list or create a new one.</CardDescription>
                </CardHeader>
                <CardContent>
                  <Button onClick={createNote}><Plus /> New note</Button>
                </CardContent>
              </Card>
            )}
          </section>
        </div>
      </main>

      <input ref={importRef} type="file" accept=".json,application/json" hidden onChange={importBackup} />
    </div>
  )
}

export default App
