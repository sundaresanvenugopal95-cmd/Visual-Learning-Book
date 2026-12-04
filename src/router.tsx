import { createHashRouter } from 'react-router-dom'
import { AppShell } from '@/components/layout/AppShell'
import { RootLayout } from '@/components/layout/RootLayout'
import { BackupPage } from '@/pages/BackupPage'
import { BookDetailPage } from '@/pages/BookDetailPage'
import { DashboardPage } from '@/pages/DashboardPage'
import { LibraryPage } from '@/pages/LibraryPage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { ReaderPage } from '@/pages/ReaderPage'
import { RouteErrorPage } from '@/pages/RouteErrorPage'
import { UploadPage } from '@/pages/UploadPage'

export const router = createHashRouter([
  {
    path: '/',
    element: <RootLayout />,
    errorElement: <RouteErrorPage />,
    children: [
      {
        element: <AppShell />,
        children: [
          { index: true, element: <DashboardPage /> },
          { path: 'books', element: <LibraryPage /> },
          { path: 'books/:bookId', element: <BookDetailPage /> },
          { path: 'books/:bookId/upload', element: <UploadPage /> },
          { path: 'backup', element: <BackupPage /> },
        ],
      },
      { path: 'books/:bookId/read', element: <ReaderPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
