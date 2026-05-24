import { Link } from 'react-router-dom';

const footerLinkClass = 'text-sm text-stone-300 hover:text-white transition-colors';

export default function Footer() {
  return (
    <footer className="border-t border-black bg-black mt-auto">
      <div className="max-w-7xl mx-auto px-4 lg:px-8 py-8">
        <div className="flex flex-col items-center gap-6">
          <Link
            to="/"
            className="flex items-center gap-2 shrink-0 rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-teal focus-visible:ring-offset-2 focus-visible:ring-offset-black text-white"
          >
            <img
              src="/vk.jpg"
              alt="Vault Kicks home"
              className="h-7 w-auto object-contain"
              decoding="async"
            />
            <span className="text-xl font-bold tracking-tight text-white">Vault Kicks</span>
          </Link>
          <nav className="flex flex-wrap justify-center gap-x-6 gap-y-2">
            <Link to="/catalog" className={footerLinkClass}>
              Shop
            </Link>
            <Link to="/contact" className={footerLinkClass}>
              Contact Us
            </Link>
            <Link to="/support/report" className={footerLinkClass}>
              Report a Problem
            </Link>
            <Link to="/how-it-works" className={footerLinkClass}>
              How It Works
            </Link>
            <Link to="/terms" className={footerLinkClass}>
              Terms of Use
            </Link>
          </nav>
        </div>
        <p className="text-xs text-stone-400 mt-4 text-center">
          © 2026 VaultKicks · USC Computer Engineering Capstone · Brand logos are property of their respective owners.
          Used for demonstration purposes only.
        </p>
      </div>
    </footer>
  );
}