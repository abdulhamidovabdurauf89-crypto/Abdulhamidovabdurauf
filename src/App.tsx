import { useEffect } from 'react';
import { Link, Route, Routes } from 'react-router-dom';
import Home from './pages/Home';
import AuthPage from './pages/AuthPage';
import StudentDashboard from './pages/StudentDashboard';
import AdminDashboard from './pages/AdminDashboard';
import { Logo } from './components/ui';

function NotFound() {
  useEffect(() => {
    document.title = 'Sahifa topilmadi — EDUVERSE';
  }, []);
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-ink-950 px-6 text-center text-mist-100">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-grid opacity-40" />
      <div className="relative">
        <Link to="/" aria-label="EDUVERSE bosh sahifa" className="ring-focus inline-block rounded-xl">
          <Logo />
        </Link>
        <p className="font-display mt-10 text-[88px] font-extrabold leading-none tracking-tighter text-gradient sm:text-[120px]">404</p>
        <h1 className="mt-4 text-xl font-bold text-white">Sahifa topilmadi</h1>
        <p className="mx-auto mt-2 max-w-md text-[14.5px] leading-relaxed text-mist-400">
          Siz izlagan sahifa o‘chgandan yoki manzil noto‘g‘ri kiritilgan bo‘lishi mumkin.
        </p>
        <Link
          to="/"
          className="ring-focus mt-7 inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-[14px] font-semibold text-ink-950 transition-transform hover:scale-[1.03]"
        >
          Bosh sahifaga qaytish
        </Link>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/kirish" element={<AuthPage />} />
      <Route path="/kabinet" element={<StudentDashboard />} />
      <Route path="/admin" element={<AdminDashboard />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
