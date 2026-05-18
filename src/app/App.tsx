import { RouterProvider } from 'react-router';
import { router } from './routes';
import { AuthProvider } from './context/AuthContext';
import { EmsDataProvider } from './context/EmsDataContext';
import { Toaster } from './components/ui/sonner';

export default function App() {
  return (
    <AuthProvider>
      <EmsDataProvider>
        <RouterProvider router={router} />
        <Toaster position="top-right" richColors />
      </EmsDataProvider>
    </AuthProvider>
  );
}
