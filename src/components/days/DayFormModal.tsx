import { useEffect, useId, useState } from 'react'
import { Dialog } from '@/components/ui/Dialog'
import { Button } from '@/components/ui/Button'
import { Field, Input, Select, Textarea } from '@/components/ui/Field'
import { createDay, getNextDayNumber, reorderDays, updateDay } from '@/services/days'
import { useToast } from '@/context/ToastContext'
import { sortDays } from '@/models/bookDocument'
import type { LearningDay } from '@/models/types'

interface DayFormModalProps {
  open: boolean
  onClose: () => void
  bookId: string
  days: LearningDay[]
  day?: LearningDay | null
  onSaved?: (day: LearningDay) => void
}

function positionLabel(slot: number, others: LearningDay[]): string {
  if (others.length === 0) return 'Only chapter'
  if (slot <= 0) return `At the beginning — before Day ${others[0].dayNumber}`
  if (slot >= others.length) return `At the end — after Day ${others[others.length - 1].dayNumber}`
  const previous = others[slot - 1]
  return `After Day ${previous.dayNumber} · ${previous.title}`
}

function insertAt(others: LearningDay[], slot: number, dayId: string): string[] {
  const ordered = others.map((entry) => entry.id)
  ordered.splice(slot, 0, dayId)
  return ordered
}

export function DayFormModal({ open, onClose, bookId, days, day, onSaved }: DayFormModalProps) {
  const formId = useId()
  const { toast } = useToast()
  const isEdit = Boolean(day)
  const [dayNumber, setDayNumber] = useState(1)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [position, setPosition] = useState(0)
  const [positionTouched, setPositionTouched] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const orderedDays = sortDays(days)
  const otherDays = orderedDays.filter((entry) => entry.id !== day?.id)
  const firstLaterDay = orderedDays.findIndex((entry) => entry.dayNumber > dayNumber)
  const autoPosition = firstLaterDay === -1 ? otherDays.length : firstLaterDay
  const desiredPosition = isEdit || positionTouched ? position : autoPosition
  const safePosition = Math.min(Math.max(0, desiredPosition), otherDays.length)

  useEffect(() => {
    if (!open) return
    setError(null)
    setSaving(false)
    setPositionTouched(false)
    if (day) {
      const ordered = sortDays(days)
      const currentSlot = ordered.findIndex((entry) => entry.id === day.id)
      setPosition(currentSlot >= 0 ? currentSlot : 0)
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
  }, [open, day, bookId, days])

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
        let moved = true
        const currentSlot = sortDays(days).findIndex((entry) => entry.id === day.id)
        if (positionTouched && safePosition !== currentSlot) {
          try {
            await reorderDays(bookId, insertAt(otherDays, safePosition, day.id))
          } catch {
            moved = false
          }
        }
        toast(
          moved ? 'Chapter updated.' : 'Chapter saved, but its position could not be changed.',
          moved ? 'success' : 'error',
        )
        onSaved?.({ ...day, dayNumber, title: title.trim(), description: description.trim() })
      } else {
        const created = await createDay({ bookId, dayNumber, title, description })
        let moved = true
        if (safePosition !== otherDays.length) {
          try {
            await reorderDays(bookId, insertAt(otherDays, safePosition, created.id))
          } catch {
            moved = false
          }
        }
        toast(
          moved ? 'Learning day added.' : 'Learning day added at the end of the book.',
          moved ? 'success' : 'error',
        )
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
          ? 'Rename the chapter, adjust its day number, or move it to another position in the book.'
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
        {otherDays.length > 0 ? (
          <Field
            label="Position in book"
            htmlFor="day-position"
            hint={
              isEdit
                ? positionTouched
                  ? 'Chosen manually'
                  : 'Current position'
                : positionTouched
                  ? 'Chosen manually'
                  : 'Suggested from the day number'
            }
          >
            <Select
              id="day-position"
              value={safePosition}
              onChange={(event) => {
                setPosition(Number(event.target.value))
                setPositionTouched(true)
              }}
            >
              {Array.from({ length: otherDays.length + 1 }, (_, slot) => (
                <option key={slot} value={slot}>
                  {positionLabel(slot, otherDays)}
                </option>
              ))}
            </Select>
          </Field>
        ) : null}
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
          Day numbers are yours to choose. To leave a gap and come back later, add the missing day at
          any time and pick its position — for example Day 8 after Day 7, even after Day 13 exists.
          Page numbers are always recalculated from the images in this book.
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
