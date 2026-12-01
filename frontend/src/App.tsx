import { Route, Routes } from 'react-router';
import { Header } from './components/Header';
import { ProtectedRoute } from './components/ProtectedRoute';
import { SessionProvider } from './hooks/useSession';
import { CourtPage } from './pages/CourtPage';
import { CourtsPage } from './pages/CourtsPage';
import { LoginPage } from './pages/LoginPage';
import { MyReservationsPage } from './pages/MyReservationsPage';
import { RegisterPage } from './pages/RegisterPage';

export const App = () => (
  <SessionProvider>
    <Header />
    <main className="mx-auto max-w-4xl px-4 py-8">
      <Routes>
        <Route path="/" element={<CourtsPage />} />
        <Route path="/ingreso" element={<LoginPage />} />
        <Route path="/registro" element={<RegisterPage />} />
        <Route element={<ProtectedRoute />}>
          <Route path="/canchas/:courtId" element={<CourtPage />} />
          <Route path="/mis-reservas" element={<MyReservationsPage />} />
        </Route>
      </Routes>
    </main>
  </SessionProvider>
);
