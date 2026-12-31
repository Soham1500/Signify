import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Award,
  CheckCircle2,
  Download,
  Mail,
  MailOpen,
  RefreshCw,
  Search,
  Shield,
  Trash2,
  Users,
} from 'lucide-react';
import { SIGNS } from '../data/signs';
import { supabase } from '../lib/supabase';
import { getLevelInfo } from '../store/progress';
import type { ContactMessage, ContactStatus, UserProfile } from '../types/auth';

function formatRelative(iso: string): string {
  const ms = Date.now() - new Date(iso).getTime();
  if (!Number.isFinite(ms) || ms < 0) return 'Just now';
  const mins = Math.floor(ms / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(iso).toLocaleDateString();
}

function escapeCsv(value: string | number | boolean): string {
  const str = String(value);
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function AdminUsers() {
  const [tab, setTab] = useState<'users' | 'messages'>('users');
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [messagesError, setMessagesError] = useState<string | null>(null);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'active7d' | 'admin' | 'google' | 'email'>('all');

  const fetchMessages = useCallback(async () => {
    if (!supabase) return;
    setMessagesLoading(true);
    setMessagesError(null);
    const { data, error: err } = await supabase
      .from('contact_messages')
      .select('*')
      .order('created_at', { ascending: false });

    if (err) {
      const missingTable =
        err.code === '42P01' ||
        err.code === 'PGRST205' ||
        err.message.toLowerCase().includes('contact_messages');
      setMessagesError(
        missingTable
          ? 'Run the updated supabase/schema.sql in Supabase SQL Editor to enable the Contact Inbox table.'
          : err.message,
      );
      setMessages([]);
    } else {
      setMessages((data ?? []) as ContactMessage[]);
    }
    setMessagesLoading(false);
  }, []);

  const fetchUsers = useCallback(async () => {
    if (!supabase) {
      setError('Supabase is not connected.');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    const { data, error: err } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false });

    if (err) {
      setError(err.message);
      setUsers([]);
    } else {
      setUsers((data ?? []) as UserProfile[]);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchUsers();
    fetchMessages();
  }, [fetchUsers, fetchMessages]);

  const updateMessageStatus = async (id: string, status: ContactStatus) => {
    if (!supabase) return;
    const { error: err } = await supabase
      .from('contact_messages')
      .update({ status })
      .eq('id', id);
    if (!err) {
      setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, status } : m)));
    }
  };

  const deleteMessage = async (id: string) => {
    if (!supabase) return;
    const { error: err } = await supabase.from('contact_messages').delete().eq('id', id);
    if (!err) {
      setMessages((prev) => prev.filter((m) => m.id !== id));
    }
  };

  const unreadCount = useMemo(
    () => messages.filter((m) => m.status === 'new').length,
    [messages],
  );

  const stats = useMemo(() => {
    const now = Date.now();
    const dayMs = 86400000;
    const activeToday = users.filter((u) => now - new Date(u.last_seen_at).getTime() <= dayMs).length;
    const active7d = users.filter((u) => now - new Date(u.last_seen_at).getTime() <= 7 * dayMs).length;
    const totalMastered = users.reduce((sum, u) => sum + (u.mastered_count ?? 0), 0);
    return {
      total: users.length,
      activeToday,
      active7d,
      totalMastered,
    };
  }, [users]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const now = Date.now();
    return users.filter((u) => {
      if (filter === 'admin' && !u.is_admin) return false;
      if (filter === 'google' && u.provider !== 'google') return false;
      if (filter === 'email' && u.provider === 'google') return false;
      if (filter === 'active7d' && now - new Date(u.last_seen_at).getTime() > 7 * 86400000) {
        return false;
      }
      if (q) {
        return (
          u.email.toLowerCase().includes(q) ||
          (u.full_name ?? '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [filter, search, users]);

  const exportCsv = () => {
    const header = [
      'Full Name',
      'Email',
      'Provider',
      'Role',
      'XP',
      'Streak',
      'Mastered Signs',
      'Quizzes Completed',
      'Best Quiz %',
      'Signed Up',
      'Last Active',
    ];
    const rows = filtered.map((u) => [
      escapeCsv(u.full_name || ''),
      escapeCsv(u.email),
      escapeCsv(u.provider),
      escapeCsv(u.is_admin ? 'Admin' : 'Learner'),
      u.xp,
      u.streak,
      u.mastered_count,
      u.quizzes_completed,
      u.quiz_high_score,
      escapeCsv(u.created_at),
      escapeCsv(u.last_seen_at),
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `signify-users-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 animate-pop-in">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-teal-800 ring-1 ring-teal-200">
            <Shield className="h-3 w-3" />
            Owner Admin View
          </div>
          <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            {tab === 'users' ? 'Registered Learners' : 'Contact Inbox'}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Protected by Supabase Row Level Security — only accounts with <code>is_admin = true</code> can view learners and messages.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              fetchUsers();
              fetchMessages();
            }}
            disabled={loading || messagesLoading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading || messagesLoading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          {tab === 'users' && (
            <button
              type="button"
              onClick={exportCsv}
              disabled={filtered.length === 0}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>
          )}
        </div>
      </header>

      {/* Admin View Tabs */}
      <div className="inline-flex rounded-2xl bg-slate-200/70 p-1">
        <button
          type="button"
          onClick={() => setTab('users')}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition-all ${
            tab === 'users' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Users className="h-3.5 w-3.5" />
          Learners ({users.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('messages')}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition-all ${
            tab === 'messages' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Mail className="h-3.5 w-3.5" />
          Contact Inbox ({messages.length})
          {unreadCount > 0 && (
            <span className="rounded-full bg-rose-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
              {unreadCount} new
            </span>
          )}
        </button>
      </div>

      {tab === 'messages' ? (
        <section className="space-y-3">
          {messagesError ? (
            <div className="rounded-3xl border border-amber-200 bg-amber-50 p-6 text-center text-sm text-amber-900">
              <p className="font-semibold">{messagesError}</p>
            </div>
          ) : messagesLoading && messages.length === 0 ? (
            <div className="rounded-3xl border border-slate-200/80 bg-white p-10 text-center text-sm text-slate-400">
              Loading contact messages…
            </div>
          ) : messages.length === 0 ? (
            <div className="rounded-3xl border border-slate-200/80 bg-white p-10 text-center text-sm text-slate-500">
              No contact messages yet. Messages submitted from the website or Android app will appear here.
            </div>
          ) : (
            messages.map((m) => (
              <article
                key={m.id}
                className={`rounded-3xl border bg-white p-5 shadow-sm transition-colors ${
                  m.status === 'new' ? 'border-teal-300 ring-1 ring-teal-100' : 'border-slate-200/80'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                          m.status === 'new'
                            ? 'bg-teal-100 text-teal-800'
                            : m.status === 'resolved'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {m.status}
                      </span>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                        {m.topic}
                      </span>
                      <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-semibold text-sky-700">
                        {m.source === 'android-app' ? 'Android APK' : 'Web'}
                      </span>
                    </div>
                    <h2 className="mt-2 font-display text-base font-bold text-slate-900">
                      {m.subject}
                    </h2>
                    <p className="text-xs text-slate-500">
                      From <strong className="text-slate-700">{m.name}</strong> ({m.email}) · {formatRelative(m.created_at)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <a
                      href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject}`)}`}
                      className="inline-flex items-center gap-1 rounded-lg bg-teal-700 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-teal-800"
                    >
                      <Mail className="h-3 w-3" />
                      Reply
                    </a>
                    {m.status === 'new' && (
                      <button
                        type="button"
                        onClick={() => updateMessageStatus(m.id, 'read')}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <MailOpen className="h-3 w-3" />
                        Mark Read
                      </button>
                    )}
                    {m.status !== 'resolved' && (
                      <button
                        type="button"
                        onClick={() => updateMessageStatus(m.id, 'resolved')}
                        className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100"
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        Resolve
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => deleteMessage(m.id)}
                      aria-label="Delete message"
                      className="inline-flex items-center justify-center rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <p className="mt-3 whitespace-pre-wrap rounded-2xl bg-slate-50 p-3.5 text-sm leading-relaxed text-slate-700">
                  {m.message}
                </p>
              </article>
            ))
          )}
        </section>
      ) : (
        <>

      {/* KPI Row */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500">
            Total Signed Up <Users className="h-4 w-4 text-teal-600" />
          </div>
          <div className="mt-1.5 font-display text-3xl font-bold text-slate-900">
            {stats.total}
          </div>
          <div className="text-xs text-slate-500">All registered accounts</div>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500">
            Active (24h) <Activity className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="mt-1.5 font-display text-3xl font-bold text-slate-900">
            {stats.activeToday}
          </div>
          <div className="text-xs text-slate-500">Signed in or practiced today</div>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500">
            Active (7d) <Activity className="h-4 w-4 text-sky-500" />
          </div>
          <div className="mt-1.5 font-display text-3xl font-bold text-slate-900">
            {stats.active7d}
          </div>
          <div className="text-xs text-slate-500">Returning this week</div>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500">
            Signs Mastered <Award className="h-4 w-4 text-amber-500" />
          </div>
          <div className="mt-1.5 font-display text-3xl font-bold text-slate-900">
            {stats.totalMastered}
          </div>
          <div className="text-xs text-slate-500">Combined across all learners</div>
        </div>
      </section>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'active7d', label: 'Active 7d' },
              { id: 'admin', label: 'Admins' },
              { id: 'email', label: 'Email' },
              { id: 'google', label: 'Google' },
            ] as const
          ).map((chip) => (
            <button
              key={chip.id}
              type="button"
              onClick={() => setFilter(chip.id)}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                filter === chip.id
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-200/70 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {chip.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name or email…"
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/15"
          />
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm">
        {error ? (
          <div className="p-8 text-center">
            <p className="text-sm font-semibold text-rose-700">{error}</p>
            <p className="mt-1 text-xs text-slate-500">
              Make sure you ran <code>supabase/schema.sql</code> and promoted your email with <code>is_admin = true</code>.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3">Learner</th>
                  <th className="px-4 py-3">Auth</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">XP / Level</th>
                  <th className="px-4 py-3">Mastered</th>
                  <th className="px-4 py-3">Streak</th>
                  <th className="px-4 py-3">Best Quiz</th>
                  <th className="px-4 py-3">Joined</th>
                  <th className="px-5 py-3 text-right">Last Active</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading && users.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-5 py-10 text-center text-sm text-slate-400">
                      Loading registered learners…
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-5 py-10 text-center text-sm text-slate-400">
                      No matching learners found.
                    </td>
                  </tr>
                ) : (
                  filtered.map((u) => {
                    const lvl = getLevelInfo(u.xp ?? 0);
                    const initials = (u.full_name || u.email || 'U')
                      .slice(0, 2)
                      .toUpperCase();
                    return (
                      <tr key={u.id} className="transition-colors hover:bg-slate-50/70">
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            {u.avatar_url ? (
                              <img
                                src={u.avatar_url}
                                alt=""
                                className="h-9 w-9 rounded-full object-cover ring-1 ring-slate-200"
                              />
                            ) : (
                              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal-100 text-xs font-bold text-teal-800">
                                {initials}
                              </div>
                            )}
                            <div className="min-w-0">
                              <div className="truncate font-semibold text-slate-900">
                                {u.full_name || 'Learner'}
                              </div>
                              <div className="truncate text-xs text-slate-500">{u.email}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize ${
                              u.provider === 'google'
                                ? 'bg-sky-50 text-sky-700 ring-1 ring-sky-200'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {u.provider}
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                              u.is_admin
                                ? 'bg-teal-100 text-teal-800'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {u.is_admin ? 'Admin' : 'Learner'}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-xs">
                          <div className="font-bold text-slate-900">{u.xp} XP</div>
                          <div className="text-slate-400">Lv. {lvl.level}</div>
                        </td>
                        <td className="px-4 py-3.5 text-xs font-semibold text-slate-700">
                          {u.mastered_count} / {SIGNS.length}
                        </td>
                        <td className="px-4 py-3.5 text-xs font-semibold text-orange-600">
                          {u.streak}d
                        </td>
                        <td className="px-4 py-3.5 text-xs font-semibold text-slate-700">
                          {u.quiz_high_score}%
                        </td>
                        <td className="px-4 py-3.5 text-xs text-slate-500">
                          {new Date(u.created_at).toLocaleDateString()}
                        </td>
                        <td className="px-5 py-3.5 text-right text-xs font-medium text-slate-500">
                          {formatRelative(u.last_seen_at)}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
        </>
      )}
    </div>
  );
}
