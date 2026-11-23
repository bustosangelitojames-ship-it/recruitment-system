import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(dateString?: string | null, includeTime: boolean = false): string {
  if (!dateString) return '—';
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString;
    return new Intl.DateTimeFormat('en-PH', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      ...(includeTime ? { hour: '2-digit', minute: '2-digit' } : {}),
    }).format(date);
  } catch {
    return dateString;
  }
}

export function formatTime(timeString?: string | null): string {
  if (!timeString) return '';
  try {
    const date = new Date(timeString);
    return new Intl.DateTimeFormat('en-PH', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(date);
  } catch {
    return timeString;
  }
}

export function getStatusColor(statusName: string): {
  bg: string;
  text: string;
  border: string;
  dot: string;
} {
  const norm = statusName?.toLowerCase().trim() || '';

  if (norm.includes('new application')) {
    return {
      bg: 'bg-slate-100',
      text: 'text-slate-800',
      border: 'border-slate-300',
      dot: 'bg-slate-400',
    };
  }
  if (norm.includes('on hold')) {
    return {
      bg: 'bg-amber-50',
      text: 'text-amber-800',
      border: 'border-amber-300',
      dot: 'bg-amber-500',
    };
  }
  if (norm.includes('not proceeding') || norm.includes('failed') || norm.includes('reject')) {
    return {
      bg: 'bg-rose-50',
      text: 'text-rose-800',
      border: 'border-rose-300',
      dot: 'bg-rose-500',
    };
  }
  if (norm.includes('withdrawn')) {
    return {
      bg: 'bg-gray-100',
      text: 'text-gray-600',
      border: 'border-gray-300',
      dot: 'bg-gray-400',
    };
  }
  if (
    norm.includes('endorsement') ||
    norm.includes('completed') ||
    norm.includes('passed') ||
    norm.includes('eligible')
  ) {
    return {
      bg: 'bg-emerald-50',
      text: 'text-emerald-800',
      border: 'border-emerald-300',
      dot: 'bg-emerald-500',
    };
  }

  // Active in-progress states (blue/navy)
  return {
    bg: 'bg-blue-50',
    text: 'text-navy-900',
    border: 'border-blue-200',
    dot: 'bg-navy-700',
  };
}

export function maskEmail(email: string): string {
  if (!email || !email.includes('@')) return email;
  const [user, domain] = email.split('@');
  if (user.length <= 2) return `${user[0]}***@${domain}`;
  return `${user.substring(0, 2)}***${user[user.length - 1]}@${domain}`;
}

export function maskPhone(phone: string): string {
  if (!phone || phone.length < 7) return phone;
  return `${phone.substring(0, 4)}****${phone.substring(phone.length - 3)}`;
}
