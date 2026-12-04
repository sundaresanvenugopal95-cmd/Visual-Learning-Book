import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { App as CapacitorApp } from '@capacitor/app'
import { isNativePlatform } from '@/lib/platform'

export function useAndroidBackButton(): void {
  const navigate = useNavigate()

  useEffect(() => {
    if (!isNativePlatform()) return
    let removed = false
    let removeListener: (() => Promise<void>) | null = null

    void CapacitorApp.addListener('backButton', ({ canGoBack }) => {
      if (canGoBack && window.history.length > 1) {
        navigate(-1)
      } else {
        void CapacitorApp.exitApp()
      }
    }).then((listener) => {
      if (removed) {
        void listener.remove()
      } else {
        removeListener = () => listener.remove()
      }
    })

    return () => {
      removed = true
      if (removeListener) void removeListener()
    }
  }, [navigate])
}
