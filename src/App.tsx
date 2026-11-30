import { useEffect, useState } from 'react'
import { DietScreen } from './components/DietScreen'
import { GymScreen } from './components/GymScreen'
import { DumbbellIcon, ForkIcon } from './components/icons'
import { haptic, initTelegram } from './lib/telegram'

type Tab = 'diet' | 'gym'

export default function App() {
  const [tab, setTab] = useState<Tab>('diet')

  useEffect(() => initTelegram(), [])

  const go = (t: Tab) => {
    if (t === tab) return
    haptic.select()
    setTab(t)
    window.scrollTo({ top: 0 })
  }

  return (
    <>
      {tab === 'diet' ? <DietScreen /> : <GymScreen />}

      <nav className="tabbar">
        <button className={tab === 'diet' ? 'is-active' : ''} onClick={() => go('diet')}>
          <ForkIcon />
          <span>Раціон</span>
        </button>
        <button className={tab === 'gym' ? 'is-active' : ''} onClick={() => go('gym')}>
          <DumbbellIcon />
          <span>Зал</span>
        </button>
      </nav>
    </>
  )
}
