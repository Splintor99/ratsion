// Фіксований список вправ з нотаток Остапа.
// start — вага, з якої починав; weight — поточна робоча вага; up — позначка «можна більше».
// step — крок кнопок −/+ (точну вагу завжди можна вписати вручну).

export interface Exercise {
  id: string
  name: string
  start: number
  weight: number
  step: number
  up?: boolean
}

export interface TrainingDay {
  id: string
  title: string
  exercises: Exercise[]
}

export const DAYS: TrainingDay[] = [
  {
    id: 'd1',
    title: 'День 1',
    exercises: [
      { id: 'leg-press', name: 'Жим ногами', start: 45, weight: 80, step: 5 },
      { id: 'bench-press', name: 'Жим штанги лежачи', start: 45, weight: 60, step: 2.5 },
      { id: 'lat-pulldown', name: 'Тяга вертикального блоку', start: 47, weight: 51.6, step: 2.5, up: true },
      { id: 'db-curl', name: 'Згинання рук з гантелями', start: 10, weight: 10, step: 1, up: true },
      { id: 'db-shoulder-press', name: 'Жим гантелей сидячи', start: 10, weight: 15, step: 1 },
      { id: 'calves', name: 'Ікри', start: 20, weight: 40, step: 5, up: true },
      { id: 'crunches', name: 'Скручування', start: 0, weight: 0, step: 2.5 },
    ],
  },
  {
    id: 'd2',
    title: 'День 2',
    exercises: [
      { id: 'leg-curl', name: 'Згинання ніг у тренажері', start: 35, weight: 45, step: 2.5 },
      { id: 'incline-db-press', name: 'Жим гантелей в нахилі', start: 15, weight: 20, step: 1, up: true },
      { id: 'seated-row', name: 'Горизонтальна тяга', start: 45, weight: 58.6, step: 2.5 },
      { id: 'triceps-pushdown', name: 'Розгинання рук у блоці', start: 35, weight: 45, step: 2.5 },
      { id: 'lateral-raise', name: 'Махи руками', start: 8, weight: 10, step: 1 },
      { id: 'back-extension', name: 'Екстензія спини', start: 10, weight: 15, step: 2.5, up: true },
    ],
  },
]
