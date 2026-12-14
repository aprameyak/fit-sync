import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { getUserId, unauthorized, badRequest } from '@/lib/session'
import { parseDate, parseNumber } from '@/lib/fitness'

export async function GET(request: NextRequest) {
  const userId = await getUserId()
  if (!userId) return unauthorized()

  const from = parseDate(request.nextUrl.searchParams.get('from'))
  const to = parseDate(request.nextUrl.searchParams.get('to'))
  if (!from || !to || from >= to) return badRequest('A valid from and to date are required')

  const workouts = await prisma.workout.findMany({
    where: { userId, date: { gte: from, lt: to } },
    orderBy: { date: 'asc' },
    take: 200,
  })
  return NextResponse.json(workouts)
}

export async function POST(request: NextRequest) {
  const userId = await getUserId()
  if (!userId) return unauthorized()

  const body = await request.json().catch(() => null)
  if (!body || typeof body !== 'object') return badRequest('Invalid request body')

  const name = typeof body.name === 'string' ? body.name.trim().slice(0, 120) : ''
  const duration = body.duration === '' || body.duration == null ? null : parseNumber(body.duration, 0, 1440)
  const calories = body.calories === '' || body.calories == null ? null : parseNumber(body.calories, 0, 10000)
  const description = typeof body.description === 'string' ? body.description.trim().slice(0, 500) || null : null
  const date = body.date == null ? new Date() : parseDate(body.date)

  if (!name) return badRequest('Workout name is required')
  if (body.duration !== '' && body.duration != null && duration === null) {
    return badRequest('Duration must be between 0 and 1440 minutes')
  }
  if (body.calories !== '' && body.calories != null && calories === null) {
    return badRequest('Calories must be between 0 and 10000')
  }
  if (!date) return badRequest('Invalid date')

  const workout = await prisma.workout.create({
    data: { userId, name, description, duration, calories, date },
  })
  return NextResponse.json(workout, { status: 201 })
}
