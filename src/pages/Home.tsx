import { useEffect, useState } from 'react';
import { Alert, Button, Logo, Spinner } from '../components/ui';
import { Navbar } from '../components/site/Navbar';
import { Footer } from '../components/site/Footer';
import { Hero } from '../components/home/Hero';
import { CoursesSection } from '../components/home/CoursesSection';
import { AboutSection } from '../components/home/AboutSection';
import { TeachersSection, ProcessSection } from '../components/home/TeachersSection';
import { TestsSection } from '../components/home/TestsSection';
import { ContactSection } from '../components/home/ContactSection';
import { api, errorMessage } from '../lib/api';
import type { Overview } from '../lib/types';

export default function Home() {
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let alive = true;
    setError(null);
    api
      .get<Overview>('/public/overview')
      .then((res) => {
        if (alive) setData(res);
      })
      .catch((err) => {
        if (alive) setError(errorMessage(err));
      });
    return () => {
      alive = false;
    };
  }, [tick]);

  // honour /#section deep links after the page content is rendered
  useEffect(() => {
    if (!data) return;
    const hash = window.location.hash.replace('#', '');
    if (!hash) return;
    const t = window.setTimeout(() => document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120);
    return () => window.clearTimeout(t);
  }, [data]);

  if (error) {
    return (
      <main className="grid min-h-screen place-items-center px-5">
        <div className="w-full max-w-md text-center">
          <div className="mx-auto w-fit">
            <Logo />
          </div>
          <Alert tone="error" className="mt-6 text-left">
            {error}
          </Alert>
          <Button className="mt-4" onClick={() => setTick((t) => t + 1)}>
            Qayta urinish
          </Button>
        </div>
      </main>
    );
  }

  if (!data) {
    return <Spinner label="Sayt yuklanmoqda…" />;
  }

  return (
    <div className="relative min-h-screen overflow-x-clip">
      <Navbar instagramUrl={data.site.instagram} />
      <main>
        <Hero site={data.site} stats={data.stats} />
        <CoursesSection courses={data.courses} categories={data.categories} />
        <AboutSection site={data.site} />
        <TeachersSection teachers={data.teachers} />
        <ProcessSection />
        <TestsSection tests={data.tests} />
        <ContactSection site={data.site} categories={data.categories} courses={data.courses} />
      </main>
      <Footer site={data.site} />
    </div>
  );
}
