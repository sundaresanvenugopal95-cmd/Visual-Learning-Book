import { Outlet } from 'react-router-dom'
import { useAndroidBackButton } from '@/hooks/useAndroidBackButton'

export function RootLayout() {
  useAndroidBackButton()
  return <Outlet />
}
