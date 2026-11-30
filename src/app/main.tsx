import { AppProviders } from '@/app/providers';
import { router } from '@/app/router';
import { restoreAppHash } from '@/shared/lib/auth';
import '@/index.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router-dom';

restoreAppHash();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>
  </StrictMode>,
);
