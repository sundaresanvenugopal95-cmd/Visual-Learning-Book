import { useEffect, useId, useState } from 'react'
import { Dialog } from '@/components/ui/Dialog'
import { Button } from '@/components/ui/Button'
import { Field, Input, Textarea } from '@/components/ui/Field'
import { createDay, getNextDayNumber, updateDay } from '@/services/days'
import { useToast } from '@/context/ToastContext'
import type { LearningDay } from '@/models/types'

interface DayFormModalProps {
  open: boolean
  onClose: () => void
  bookId: string
  day?: LearningDay | null
  onSaved?: (day: LearningDay) => void
}

export function DayFormModal({ open, onClose, bookId, day, onSaved }: DayFormModalProps) {
  const formId = useId()
  const { toast } = useToast()
  const isEdit = Boolean(day)
  const [dayNumber, setDayNumber] = useState(1)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    setError(null)
    setSaving(false)
    if (day) {
      setDayNumber(day.dayNumber)
      setTitle(day.title)
      setDescription(day.description)
      return
    }

    setTitle('')
    setDescription('')
    let cancelled = false
    void getNextDayNumber(bookId)
      .then((next) => {
        if (!cancelled) setDayNumber(next)
      })
      .catch(() => {
        if (!cancelled) setDayNumber(1)
      })
    return () => {
      cancelled = true
    }
  }, [open, day, bookId])

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    if (!title.trim()) {
      setError('Give this chapter a title.')
      return
    }
    if (!Number.isInteger(dayNumber) || dayNumber < 0) {
      setError('Day number must be a whole number.')
      return
    }
    setSaving(true)
    try {
      if (day) {
        await updateDay(day.id, { dayNumber, title, description })
        toast('Chapter updated.', 'success')
        onSaved?.({ ...day, dayNumber, title: title.trim(), description: description.trim() })
      } else {
        const created = await createDay({ bookId, dayNumber, title, description })
        toast('Learning day added.', 'success')
        onSaved?.(created)
      }
      onClose()
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : 'Could not save this chapter.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={isEdit ? 'Edit learning day' : 'Add a learning day'}
      description={
        isEdit
          ? 'Rename the chapter or adjust its day number. Page ranges update automatically.'
          : 'Each day becomes a chapter. Add as many images as you like afterwards.'
      }
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form={formId} loading={saving}>
            {isEdit ? 'Save chapter' : 'Add day'}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-[110px_1fr]">
          <Field label="Day" htmlFor="day-number">
            <Input
              id="day-number"
              type="number"
              min={0}
              step={1}
              value={dayNumber}
              onChange={(event) => setDayNumber(Number(event.target.value))}
              required
            />
          </Field>
          <Field label="Chapter title" htmlFor="day-title">
            <Input
              id="day-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="e.g. JavaScript Fundamentals"
              maxLength={160}
              required
            />
          </Field>
        </div>
        <Field label="Notes" htmlFor="day-description" hint="Optional">
          <Textarea
            id="day-description"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="A short note about what this day covers…"
            maxLength={2000}
          />
        </Field>
        <p className="text-[11px] leading-relaxed text-ink-faint">
          Day numbers are yours to choose. They do not need to be sequential — page numbers are always
          recalculated from the images in this book.
        </p>
        {error ? (
          <p role="alert" className="rounded-xl bg-[#fcf2f0] px-3.5 py-2.5 text-[12.5px] font-medium text-[#8b352d]">
            {error}
          </p>
        ) : null}
      </form>
    </Dialog>
  )
}
