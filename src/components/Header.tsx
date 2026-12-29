'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { 
  MessageCircle, 
  Phone, 
  ArrowRight,
  Menu,
  X
} from 'lucide-react';

interface HeaderProps {
  currentStep?: number;
}

const NAV_ITEMS = [
  { label: 'Home', href: '/' },
  { label: 'Services', href: '/services' },
  { label: 'Enterprise Desk', href: '/enterprise' },
  { label: 'Statutory Suite', href: '/calculator' },
  { label: 'Legal Contracts', href: '/contracts' },
  { label: 'GST Invoicing', href: '/invoice-generator' },
  { label: 'Dues Calendar', href: '/compliance-calendar' },
  { label: 'Pricing', href: '/pricing' }
];

function resolveActiveFromPath(path: string): string {
  if (path === '/') return '/';
  if (path.startsWith('/enterprise')) return '/enterprise';
  if (path.startsWith('/services')) return '/services';
  if (path === '/calculator') return '/calculator';
  if (path === '/contracts') return '/contracts';
  if (path === '/invoice-generator') return '/invoice-generator';
  if (path === '/compliance-calendar') return '/compliance-calendar';
  if (path.startsWith('/pricing')) return '/pricing';
  if (path === '/about') return '/about';
  if (path === '/contact') return '/contact';
  return '';
}

export default function Header(_props: HeaderProps) {
  void _props;
  const pathname = usePathname();
  const router = useRouter();
  const [isScrolled, setIsScrolled] = useState(false);
  const [activeNav, setActiveNav] = useState<string>(() => resolveActiveFromPath(pathname));
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isNavigating, setIsNavigating] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Pre-warm and prefetch routes into memory cache & browser cache
  const warmRoute = useCallback((href: string) => {
    try {
      router.prefetch(href);
      if (typeof window !== 'undefined') {
        fetch(href, { priority: 'low' }).catch(() => {});
      }
    } catch {}
  }, [router]);

  useEffect(() => {
    // Warm all routes 300ms after initial page load
    const timer = setTimeout(() => {
      NAV_ITEMS.forEach((item) => warmRoute(item.href));
    }, 300);
    return () => clearTimeout(timer);
  }, [warmRoute]);

  // Sync active item and turn off navigation indicator when route changes
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setIsNavigating(false);
      setActiveNav(resolveActiveFromPath(pathname));
    }, 0);
    return () => window.clearTimeout(timer);
  }, [pathname]);

  // Instant 0ms selection handler
  const handleSelectNav = (href: string) => {
    setActiveNav(href);
    if (href !== pathname) {
      setIsNavigating(true);
    }
  };

  const checkIsActive = (href: string) => {
    if (activeNav) {
      return activeNav === href;
    }
    return resolveActiveFromPath(pathname) === href;
  };

  return (
    <header className="sticky top-0 z-50 bg-[#0F2744] border-b border-slate-800 relative">
      {/* Instant Navigation Indicator Stripe */}
      {isNavigating && (
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-amber-400 via-blue-500 to-indigo-500 animate-pulse z-50 shadow-sm shadow-blue-500/50" />
      )}

      {/* Sleek Minimal Top Strip */}
      <div className="bg-[#070E1A] border-b border-slate-800/80 text-slate-300 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto flex items-center justify-between py-1.5 text-xs">
          <div className="flex items-center space-x-2">
            <span className="flex items-center space-x-1.5 text-emerald-400 font-medium text-[11px]">
              <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block animate-pulse" />
              <span>MCA V3 Portal Operational</span>
            </span>
            <span className="text-slate-700 hidden sm:inline">•</span>
            <span className="text-slate-400 text-[11px] hidden sm:inline">Independent Secretarial & Compliance Desk</span>
          </div>

          <div className="flex items-center space-x-3 text-[11px] text-slate-300">
            <a
              href="tel:18008892244"
              className="hover:text-amber-300 transition flex items-center gap-1 font-medium cursor-pointer"
            >
              <Phone className="w-3 h-3 text-slate-400" />
              <span>1800-889-2244</span>
            </a>
            <span className="text-slate-700">•</span>
            <Link 
              href="/login" 
              prefetch={true}
              onMouseEnter={() => warmRoute('/login')}
              className={`hover:text-amber-300 transition cursor-pointer flex items-center gap-1.5 font-medium px-2 py-0.5 rounded-md hover:bg-slate-800/60 ${
                pathname === '/login' ? 'text-amber-400 font-bold bg-amber-400/10 border border-amber-400/30' : 'text-slate-200'
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
              <span>Portal Sign-In</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Main Crisp Institutional Navy Navbar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className={`flex items-center justify-between transition-all duration-200 ${isScrolled ? 'h-16' : 'h-18 sm:h-20'}`}>
          {/* Reserved Logo Space - Empty slot for custom logo */}
          <Link 
            href="/" 
            prefetch={true}
            onClick={() => {
              handleSelectNav('/');
              if (pathname === '/') {
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }
            }}
            className="flex items-center cursor-pointer group shrink-0 min-w-[140px] sm:min-w-[180px] h-10"
            aria-label="CorporateFilings Home"
          >
            <Image
              src="/images/brand-logo-light.svg"
              alt="CorporateFilings — Statutory Compliance Desk"
              width={188}
              height={36}
              unoptimized
              className="h-9 w-auto object-contain"
            />
          </Link>

          {/* Clean Primary Navigation Links with Instant Highlight on Click/Select */}
          <nav className="hidden lg:flex items-center space-x-1 text-xs sm:text-sm">
            {NAV_ITEMS.map((item) => {
              const isActive = checkIsActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  prefetch={true}
                  onMouseEnter={() => warmRoute(item.href)}
                  onPointerEnter={() => warmRoute(item.href)}
                  onMouseDown={() => handleSelectNav(item.href)}
                  onTouchStart={() => handleSelectNav(item.href)}
                  onClick={() => handleSelectNav(item.href)}
                  className={`cursor-pointer px-3 py-1.5 rounded-lg text-xs font-semibold transition-all select-none ${
                    isActive
                      ? 'text-amber-400 bg-amber-400/10 font-bold border border-amber-400/20 shadow-xs'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800/60 border border-transparent'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Action CTAs */}
          <div className="flex items-center space-x-2 sm:space-x-3">
            <Link
              href="/register"
              className="inline-flex items-center space-x-1.5 bg-gradient-to-r from-amber-400 via-amber-300 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 px-3.5 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-black shadow-md shadow-amber-500/20 transition cursor-pointer active:scale-95"
            >
              <span>Start Filing</span>
              <ArrowRight className="w-3.5 h-3.5 hidden sm:inline" />
            </Link>

            <a
              href="https://wa.me/919820012849?text=Hi%2C%20I%20need%20assistance%20with%20company%20registration"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center space-x-1.5 bg-emerald-600 hover:bg-emerald-500 text-white px-3 sm:px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition shadow-md shadow-emerald-600/20 cursor-pointer active:scale-95"
            >
              <MessageCircle className="w-4 h-4 fill-current" />
              <span className="hidden sm:inline">WhatsApp</span>
            </a>

            {/* Mobile Hamburger Toggle */}
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="lg:hidden p-2 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800/80 border border-slate-700/60 transition cursor-pointer"
              aria-label="Toggle navigation menu"
            >
              {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {isMobileMenuOpen && (
        <div className="lg:hidden bg-[#070E1A] border-t border-slate-800/80 px-4 py-3 space-y-1 shadow-xl">
          {NAV_ITEMS.map((item) => {
            const isActive = checkIsActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch={true}
                onMouseEnter={() => warmRoute(item.href)}
                onPointerEnter={() => warmRoute(item.href)}
                onMouseDown={() => handleSelectNav(item.href)}
                onTouchStart={() => handleSelectNav(item.href)}
                onClick={() => {
                  handleSelectNav(item.href);
                  setIsMobileMenuOpen(false);
                }}
                className={`block px-3.5 py-2.5 rounded-xl text-xs font-semibold select-none ${
                  isActive
                    ? 'bg-amber-400/10 text-amber-400 font-bold border-l-2 border-amber-400'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/40'
                }`}
              >
                {item.label}
              </Link>
            );
          })}

          <div className="pt-2 border-t border-slate-800 mt-2">
            <Link
              href="/login"
              prefetch={true}
              onClick={() => setIsMobileMenuOpen(false)}
              className="flex items-center justify-center gap-2 w-full py-2.5 bg-slate-800/90 hover:bg-slate-700 text-amber-400 border border-slate-700 rounded-xl text-xs font-bold transition"
            >
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
              <span>Sign In to Platform (Client / Admin)</span>
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
