import { useEffect, useState, type FormEvent } from 'react';
import { Info, Save, Shield, UserCheck } from 'lucide-react';
import { formatDateId } from '../../lib/format.js';
import type { Profile, ProfileRole } from '../../types.js';
import { listProfiles, updateProfile } from './api.js';

interface AdminTeamProps {
  session: { user: { id: string; email?: string | null } };
  profile: Profile | null;
  onProfileUpdated: (next: Profile) => void;
}

export function AdminTeam({ session, profile, onProfileUpdated }: AdminTeamProps) {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [displayName, setDisplayName] = useState(profile?.display_name ?? '');
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [savingName, setSavingName] = useState(false);
  const [busyRoleId, setBusyRoleId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);

  const isAdmin = profile?.role === 'admin';

  useEffect(() => {
    setDisplayName(profile?.display_name ?? '');
  }, [profile?.display_name]);

  useEffect(() => {
    let cancelled = false;
    setState('loading');
    listProfiles()
      .then((rows) => {
        if (cancelled) return;
        setProfiles(rows);
        setState('ready');
      })
      .catch(() => {
        if (!cancelled) setState('error');
      });
    return () => { cancelled = true; };
  }, []);

  async function saveOwnName(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleaned = displayName.trim();
    if (cleaned.length < 2 || cleaned.length > 80) {
      setFeedback({ kind: 'error', text: 'Nama tampilan harus 2–80 karakter.' });
      return;
    }
    setSavingName(true);
    setFeedback(null);
    try {
      const updated = await updateProfile(session.user.id, { display_name: cleaned });
      onProfileUpdated(updated);
      setProfiles((rows) => rows.map((row) => (row.id === updated.id ? updated : row)));
      setFeedback({ kind: 'ok', text: 'Nama tampilan profil berhasil diperbarui.' });
    } catch {
      setFeedback({
        kind: 'error',
        text: 'Gagal menyimpan nama tampilan. Pastikan policy profil terbaru sudah dijalankan.',
      });
    } finally {
      setSavingName(false);
    }
  }

  async function changeMemberRole(member: Profile, nextRole: ProfileRole) {
    if (!isAdmin || member.id === session.user.id || member.role === nextRole) return;
    setBusyRoleId(member.id);
    setFeedback(null);
    try {
      const updated = await updateProfile(member.id, { role: nextRole });
      setProfiles((rows) => rows.map((row) => (row.id === updated.id ? updated : row)));
      setFeedback({ kind: 'ok', text: `Role ${updated.display_name} diubah menjadi ${updated.role}.` });
    } catch {
      setFeedback({ kind: 'error', text: 'Gagal mengubah role anggota.' });
    } finally {
      setBusyRoleId(null);
    }
  }

  return (
    <div className="admin-page-content">
      <header className="admin-page-head">
        <div>
          <span>Hak Akses &amp; Penulis</span>
          <h1>Tim &amp; Role</h1>
        </div>
      </header>

      {feedback && (
        <div
          className={`admin-feedback${feedback.kind === 'error' ? ' is-error' : ''}`}
          role={feedback.kind === 'error' ? 'alert' : 'status'}
        >
          {feedback.text}
        </div>
      )}

      <div className="admin-team-grid">
        <section className="admin-panel">
          <div className="admin-panel__head">
            <h2>Profil Saya</h2>
            <span className={`admin-role-badge admin-role-badge--${isAdmin ? 'admin' : 'editor'}`}>
              {isAdmin ? 'Admin' : 'Editor'}
            </span>
          </div>

          <form className="admin-form" onSubmit={saveOwnName}>
            <label>
              <span>Email akun</span>
              <input value={session.user.email || ''} disabled />
            </label>
            <label>
              <span>Nama tampilan</span>
              <input
                value={displayName}
                minLength={2}
                maxLength={80}
                disabled={savingName}
                onChange={(event) => setDisplayName(event.target.value)}
                required
              />
              <small className="field-help">Nama ini ditampilkan di sidebar CMS.</small>
            </label>
            <button type="submit" className="button button--accent" disabled={savingName}>
              <Save aria-hidden="true" />
              <span>{savingName ? 'Menyimpan…' : 'Simpan profil'}</span>
            </button>
          </form>

          <div className="admin-team-note">
            <Info aria-hidden="true" />
            <p>
              Pendaftaran tim CMS bersifat <strong>invitation-only</strong>. Undang user baru melalui menu <em>Authentication → Users</em> pada dashboard Supabase; akun baru otomatis mendapat role <code>editor</code>.
            </p>
          </div>
        </section>

        <section className="admin-panel">
          <div className="admin-panel__head">
            <h2>Anggota Tim CMS ({profiles.length})</h2>
          </div>

          {state === 'loading' && <p className="admin-muted-note">Memuat daftar anggota…</p>}
          {state === 'error' && <p className="admin-muted-note">Daftar anggota gagal dimuat.</p>}

          {state === 'ready' && (
            <div className="admin-team-list">
              {profiles.map((member) => {
                const isSelf = member.id === session.user.id;
                const isMemberAdmin = member.role === 'admin';

                return (
                  <article className="admin-team-member" key={member.id}>
                    <div className="admin-team-member__info">
                      <div className="admin-team-member__name">
                        {isMemberAdmin ? <Shield aria-hidden="true" /> : <UserCheck aria-hidden="true" />}
                        <strong>{member.display_name}</strong>
                        {isSelf && <span className="admin-self-chip">Anda</span>}
                      </div>
                      <small>Bergabung {formatDateId(member.created_at)}</small>
                    </div>

                    <div className="admin-team-member__role">
                      {isAdmin && !isSelf ? (
                        <label className="admin-role-select">
                          <span className="sr-only">Role {member.display_name}</span>
                          <select
                            value={member.role}
                            disabled={busyRoleId === member.id}
                            onChange={(event) => void changeMemberRole(member, event.target.value as ProfileRole)}
                          >
                            <option value="editor">Editor</option>
                            <option value="admin">Admin</option>
                          </select>
                        </label>
                      ) : (
                        <span className={`admin-role-badge admin-role-badge--${isMemberAdmin ? 'admin' : 'editor'}`}>
                          {isMemberAdmin ? 'Admin' : 'Editor'}
                        </span>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
