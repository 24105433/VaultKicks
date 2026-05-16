import { Outlet } from 'react-router-dom';
import Navbar from './Navbar.jsx';
import Footer from './Footer.jsx';

export default function AppLayout() {
  return (
    <div className="min-h-screen bg-cream text-ink flex flex-col">
      <Navbar />
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 lg:px-8 py-8">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
