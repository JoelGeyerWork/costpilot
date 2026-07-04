'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { KeyRound, FolderKanban, TrendingUp } from 'lucide-react';
import { cn } from '@/lib/utils';
import { UserButton } from '@clerk/nextjs';

const navItems = [
  { href: '/projects', label: 'Projects', icon: FolderKanban },
  { href: '/credentials', label: 'Credentials', icon: KeyRound },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-64 min-h-screen bg-card border-r flex flex-col">
      {/* Logo */}
      <div className="p-6 border-b">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-6 w-6 text-primary" />
          <span className="text-xl font-bold">CostPilot</span>
        </div>
        <p className="text-xs text-muted-foreground mt-1">Spend Observability</p>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-1">
        {navItems.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className={cn(
              'flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors',
              pathname === href || pathname.startsWith(href + '/')
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted'
            )}
          >
            <Icon className="h-4 w-4" />
            {label}
          </Link>
        ))}
      </nav>

      {/* User section */}
      <div className="p-4 border-t flex items-center gap-3">
        <UserButton afterSignOutUrl="/" />
        <span className="text-sm text-muted-foreground">Account</span>
      </div>
    </aside>
  );
}
