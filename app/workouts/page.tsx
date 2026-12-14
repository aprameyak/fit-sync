'use client'

import { useCallback, useEffect, useState } from 'react'
import { Trash2 } from 'lucide-react'
import { PageShell } from '@/components/PageShell'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { apiRequest } from '@/lib/api'

interface Workout {
  id: string
  name: string
  description: string | null
  duration: number | null
  calories: number | null
  date: string
}

const emptyForm = { name: '', description: '', duration: '', calories: '' }

function weekRange(date = new Date()) {
  // Matches the dashboard's "Workouts This Week": a trailing 7-day window ending today
  const end = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  end.setDate(end.getDate() + 1)
  const start = new Date(end)
  start.setDate(start.getDate() - 7)
  return { from: start.toISOString(), to: end.toISOString() }
}

export default function WorkoutsPage() {
  const [workouts, setWorkouts] = useState<Workout[]>([])
  const [form, setForm] = useState(emptyForm)
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)

  const loadWorkouts = useCallback(async () => {
    const { from, to } = weekRange()
    const data = await apiRequest<Workout[]>(`/api/workouts?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`)
    setWorkouts(data)
  }, [])

  useEffect(() => {
    loadWorkouts()
      .catch((err: Error) => setError(err.message))
      .finally(() => setIsLoading(false))
  }, [loadWorkouts])

  const hasNegativeValue = (values: typeof emptyForm) =>
    [values.duration, values.calories].some((value) => value !== '' && Number(value) < 0)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (hasNegativeValue(form)) {
      setError('Duration and calories must be 0 or greater')
      return
    }
    setIsSaving(true)
    setError('')
    try {
      await apiRequest<Workout>('/api/workouts', {
        method: 'POST',
        body: JSON.stringify({ ...form, date: new Date().toISOString() }),
      })
      await loadWorkouts()
      setForm(emptyForm)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setIsSaving(false)
    }
  }

  const handleDelete = async (id: string) => {
    setError('')
    try {
      await apiRequest(`/api/workouts/${id}`, { method: 'DELETE' })
      setWorkouts((current) => current.filter((workout) => workout.id !== id))
    } catch (err) {
      setError((err as Error).message)
    }
  }

  const update = (field: keyof typeof emptyForm) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((current) => ({ ...current, [field]: e.target.value }))

  return (
    <PageShell>
      <section className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Workouts</h1>
        <p className="text-gray-600">Log a workout and track this week&apos;s total</p>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <form onSubmit={handleSubmit} className="bg-white p-6 rounded-lg border border-gray-200 space-y-4 h-fit">
          <h2 className="text-lg font-semibold text-gray-900">Log workout</h2>
          <div>
            <label htmlFor="workout-name" className="block text-sm font-medium text-gray-700 mb-1">Name</label>
            <Input id="workout-name" value={form.name} onChange={update('name')} required />
          </div>
          <div>
            <label htmlFor="duration" className="block text-sm font-medium text-gray-700 mb-1">Duration (minutes)</label>
            <Input id="duration" type="number" min={0} max={1440} value={form.duration} onChange={update('duration')} />
          </div>
          <div>
            <label htmlFor="workout-calories" className="block text-sm font-medium text-gray-700 mb-1">Calories burned</label>
            <Input id="workout-calories" type="number" min={0} max={10000} value={form.calories} onChange={update('calories')} />
          </div>
          <div>
            <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
            <Input id="description" value={form.description} onChange={update('description')} />
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <Button type="submit" disabled={isSaving} className="w-full">
            {isSaving ? 'Logging...' : 'Log workout'}
          </Button>
        </form>

        <div className="lg:col-span-2 bg-white p-6 rounded-lg border border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">This week</h2>
          {isLoading ? (
            <p className="text-gray-500">Loading...</p>
          ) : workouts.length === 0 ? (
            <p className="text-sm text-gray-500">Nothing logged this week</p>
          ) : (
            <ul className="divide-y divide-gray-100">
              {workouts.map((workout) => (
                <li key={workout.id} className="flex items-center justify-between py-3">
                  <div>
                    <p className="text-sm font-medium text-gray-900">{workout.name}</p>
                    <p className="text-xs text-gray-500">
                      {new Date(workout.date).toLocaleDateString()}
                      {workout.duration != null && ` · ${workout.duration} min`}
                      {workout.calories != null && ` · ${workout.calories} kcal`}
                    </p>
                    {workout.description && <p className="text-xs text-gray-500 mt-1">{workout.description}</p>}
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Delete ${workout.name}`}
                    onClick={() => handleDelete(workout.id)}
                  >
                    <Trash2 className="h-4 w-4 text-gray-500" />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </PageShell>
  )
}
