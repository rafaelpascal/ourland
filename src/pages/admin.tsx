import { useCallback, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import "./admin.css";
import {
  adminApi,
  type AdminAccount,
  type AdminUser,
  type Submission,
  type SubmissionType,
} from "../lib/admin-api";

function SignIn({ onSignedIn }: { onSignedIn: (admin: AdminUser) => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setError("");
    setBusy(true);
    try {
      onSignedIn(await adminApi.login(email, password));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Sign-in failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="admin-login">
      <div className="admin-login-card">
        <section className="admin-login-story" aria-label="Save Our Land Nigeria">
          <a href="/" className="admin-login-brand"><span className="admin-login-monogram">OL<span /></span><span>Save Our Land<span className="admin-login-brand-subtitle">NIGERIA</span></span></a>
          <div className="admin-login-story-copy"><span className="admin-login-kicker">The work behind the change</span><h2>A shared purpose.<br />A better Nigeria.</h2><p>A dedicated workspace for the people helping move our mission forward.</p><div className="admin-login-rule" /></div>
          <div className="admin-login-story-footer"><Icon name="lock" /><span>One team. One shared vision.</span></div>
          <div className="admin-login-rings" aria-hidden="true"><span /><span /><span /></div>
        </section>
        <section className="admin-login-form-panel" aria-labelledby="admin-login-title">
          <a href="/" className="admin-login-back"><span aria-hidden="true">←</span> Back to website</a>
          <div className="admin-login-form-content">
          <span className="admin-login-access"><span /> Admin workspace</span>
          <h1 id="admin-login-title">Welcome back</h1>
          <p className="admin-login-intro">Sign in to manage submissions and your team.</p>
          <form onSubmit={submit} aria-busy={busy}>
          {error && <p role="alert" id="admin-login-error" className="admin-login-error">{error}</p>}
          <fieldset disabled={busy} className="admin-login-fields">
        <label htmlFor="admin-email">Email address</label>
        <div className="admin-login-input-wrap"><Icon name="mail" />
        <input
          id="admin-email"
          type="email"
          autoComplete="username"
          required
          maxLength={254}
          value={email}
          placeholder="you@example.com"
          aria-describedby={error ? "admin-login-error" : undefined}
          onChange={(event) => setEmail(event.target.value)}
        />
        </div>
        <label htmlFor="admin-password">Password</label>
        <div className="admin-login-input-wrap"><Icon name="lock" />
        <input
          id="admin-password"
          type={showPassword ? "text" : "password"}
          autoComplete="current-password"
          required
          value={password}
          placeholder="Enter your password"
          aria-describedby={error ? "admin-login-error" : undefined}
          onChange={(event) => setPassword(event.target.value)}
        />
        <button type="button" className="admin-password-toggle" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword} aria-controls="admin-password"><Icon name={showPassword ? "eye-off" : "eye"} /><span>{showPassword ? "Hide" : "Show"}</span></button>
        </div>
        <button type="submit" className="admin-login-submit">
          {busy ? <><span className="admin-login-spinner" aria-hidden="true" /> Signing in...</> : <>Sign in <Icon name="arrow" /></>}
        </button>
        </fieldset>
        <p className="admin-login-help">Need access? Contact your workspace administrator.</p>
      </form>
      </div>
      <p className="admin-login-footer"><Icon name="lock" /> For authorized team members only</p>
      </section>
      </div>
    </main>
  );
}

function displayName(item: Submission): string {
  return [item.firstName ?? item.fname, item.lastName ?? item.lname].filter(Boolean).join(" ");
}

function Icon({ name }: { name: "menu" | "forms" | "users" | "close" | "download" | "logout" | "search" | "arrow" | "eye" | "eye-off" | "mail" | "lock" }) {
  const paths = {
    eye: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Zm13 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
    'eye-off': 'm3 3 18 18M10.6 5.1 12 5c6.5 0 10 7 10 7a19 19 0 0 1-3.1 3.8M6.3 6.3A23 23 0 0 0 2 12s3.5 7 10 7a12 12 0 0 0 5.7-1.7M10 10a3 3 0 0 0 4 4',
    mail: 'M3 5h18v14H3V5Zm0 1 9 7 9-7',
    lock: 'M5 10h14v11H5V10Zm3 0V7a4 4 0 0 1 8 0v3m-4 5v2',
    menu: 'M4 6h16M4 12h16M4 18h16',
    forms: 'M8 3h8l4 4v14H4V3h4Zm6 0v6h6M8 13h8M8 17h5',
    users: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
    close: 'm6 6 12 12M6 18 18 6',
    download: 'M12 3v12m-5-5 5 5 5-5M5 16v5h14v-5',
    logout: 'M9 4H4v16h5M9 12h12m-5-5 5 5-5 5',
    search: 'm21 21-5-5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0',
    arrow: 'M5 12h14m-5-5 5 5-5 5',
  };
  return <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]} /></svg>;
}

function SubmissionDialog({ children, onClose }: { children: ReactNode; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    dialog.current?.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = overflow; };
  }, []);
  return (
    <dialog ref={dialog} className="admin-dialog" aria-labelledby="submission-title" onClose={onClose} onClick={(event) => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
      <div className="admin-dialog-heading"><span>Submission details</span><button className="admin-icon-button" aria-label="Close submission details" onClick={() => dialog.current?.close()}><Icon name="close" /></button></div>
      {children}
    </dialog>
  );
}

export default function AdminPage() {
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [checking, setChecking] = useState(true);
  const [type, setType] = useState<SubmissionType>("registrations");
  const [items, setItems] = useState<Submission[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [searchText, setSearchText] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loadingSubmissions, setLoadingSubmissions] = useState(true);
  const [accounts, setAccounts] = useState<AdminAccount[]>([]);
  const [showAccounts, setShowAccounts] = useState(false);
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(() => window.matchMedia("(min-width: 1024px)").matches);
  const selected = items.find((item) => item.id === selectedId);

  const loadSubmissions = useCallback(async () => {
    setLoadingSubmissions(true);
    try {
      const result = await adminApi.submissions(type, search, page);
      setItems(result.items);
      setTotal(result.total);
      setSelectedId((id) => result.items.some((item) => item.id === id) ? id : "");
    } finally {
      setLoadingSubmissions(false);
    }
  }, [type, search, page]);

  const loadAccounts = useCallback(async () => {
    const result = await adminApi.admins();
    setAccounts(result);
  }, []);

  useEffect(() => {
    let active = true;
    adminApi.me().then((user) => {
      if (active) setAdmin(user);
    }).catch(() => {
      if (active) setAdmin(null);
    }).finally(() => {
      if (active) setChecking(false);
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!admin) return;
    let active = true;
    adminApi.submissions(type, search, page).then((result) => {
      if (!active) return;
      setItems(result.items);
      setTotal(result.total);
      setSelectedId("");
    }).catch((reason: unknown) => {
      if (!active) return;
      setError(reason instanceof Error ? reason.message : "Could not load submissions.");
    }).finally(() => {
      if (active) setLoadingSubmissions(false);
    });
    return () => { active = false; };
  }, [admin, type, search, page]);

  useEffect(() => {
    if (!admin || !showAccounts) return;
    let active = true;
    adminApi.admins().then((result) => {
      if (active) setAccounts(result);
    }).catch((reason: unknown) => {
      if (!active) return;
      setError(reason instanceof Error ? reason.message : "Could not load admins.");
    });
    return () => { active = false; };
  }, [admin, showAccounts]);

  async function signOut() {
    try {
      await adminApi.logout();
      setAdmin(null);
      setItems([]);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not sign out.");
    }
  }

  async function saveSubmission() {
    if (!selected) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await adminApi.updateSubmission(type, selected);
      setNotice("Submission updated.");
      await loadSubmissions();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not update submission.");
    } finally {
      setBusy(false);
    }
  }

  async function deleteSubmission() {
    if (!selected || !window.confirm("Permanently delete this submission?")) return;
    setBusy(true);
    setError("");
    try {
      await adminApi.deleteSubmission(type, selected.id);
      setNotice("Submission deleted.");
      await loadSubmissions();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not delete submission.");
    } finally {
      setBusy(false);
    }
  }

  async function createAdmin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await adminApi.createAdmin(newEmail, newPassword);
      setNewEmail("");
      setNewPassword("");
      setNotice("Admin account created.");
      await loadAccounts();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not create admin.");
    } finally {
      setBusy(false);
    }
  }

  async function disableAdmin(account: AdminAccount) {
    if (!window.confirm(`Disable admin access for ${account.email}?`)) return;
    setError("");
    setNotice("");
    try {
      await adminApi.disableAdmin(account.id);
      setNotice("Admin account disabled.");
      await loadAccounts();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not disable admin.");
    }
  }

  if (checking) {
    return <main className="min-h-screen bg-stone-100 p-8 text-neutral-600">Checking admin session...</main>;
  }
  if (!admin) return <SignIn onSignedIn={setAdmin} />;

  const maxPage = Math.max(1, Math.ceil(total / 50));
  const selectSection = (accounts: boolean) => {
    setShowAccounts(accounts);
    setError("");
    setNotice("");
    setSelectedId("");
    if (window.innerWidth < 1024) setSidebarOpen(false);
  };

  return (
    <main className={`admin-shell ${sidebarOpen ? "sidebar-expanded" : "sidebar-collapsed"}`}>
      <header className="admin-header">
        <div className="admin-brand">
          <button className="admin-icon-button" onClick={() => setSidebarOpen((open) => !open)} aria-label={sidebarOpen ? "Collapse sidebar" : "Expand sidebar"} aria-expanded={sidebarOpen} aria-controls="admin-sidebar"><Icon name="menu" /></button>
          <span className="admin-brand-mark">OL<span /></span>
          <div><strong>Save Our Land<span className="admin-brand-country"> Nigeria</span></strong><span className="admin-eyebrow">Administration workspace</span></div>
        </div>
        <div className="admin-user"><span className="admin-user-avatar">{admin.email.slice(0, 1).toUpperCase()}</span><span className="admin-user-email">{admin.email}</span><button onClick={signOut} className="admin-button admin-button-quiet"><Icon name="logout" /><span>Sign out</span></button></div>
      </header>

      {sidebarOpen && <button className="admin-mobile-scrim" aria-label="Close sidebar" onClick={() => setSidebarOpen(false)} />}
      <aside id="admin-sidebar" className="admin-sidebar">
        <div className="admin-nav-label">Workspace</div>
        <nav aria-label="Admin sections">
          <button onClick={() => selectSection(false)} title="Submissions" aria-label="Submissions" aria-current={!showAccounts ? "page" : undefined} className={`admin-nav-item ${!showAccounts ? "is-active" : ""}`}><Icon name="forms" /><span className="admin-nav-text">Submissions</span>{!showAccounts && <span className="admin-nav-dot" />}</button>
          <button onClick={() => selectSection(true)} title="Admin accounts" aria-label="Admin accounts" aria-current={showAccounts ? "page" : undefined} className={`admin-nav-item ${showAccounts ? "is-active" : ""}`}><Icon name="users" /><span className="admin-nav-text">Admin accounts</span>{showAccounts && <span className="admin-nav-dot" />}</button>
        </nav>
        <div className="admin-sidebar-footer"><span className="admin-online-dot" /><span className="admin-nav-text">Admin workspace</span></div>
      </aside>

      <div className="admin-content">
        <div className="admin-page-heading">
          <div><p className="admin-breadcrumb">Workspace <span>/</span> {showAccounts ? "Admin accounts" : "Submissions"}</p><h1>{showAccounts ? "Admin accounts" : "Submissions"}{!showAccounts && <span className="admin-count">{total}</span>}</h1><p className="admin-description">{showAccounts ? "Manage the people who have access to your workspace." : "Browse and manage the forms submitted to Save Our Land Nigeria."}</p></div>
          {!showAccounts && <a href={adminApi.exportUrl(type)} className="admin-button admin-button-white"><Icon name="download" />Export CSV</a>}
        </div>
        {error && <p role="alert" className="admin-alert admin-alert-error">{error}</p>}
        {notice && <p role="status" className="admin-alert admin-alert-success">{notice}</p>}

        {showAccounts ? (
          <>
            <section className="admin-card admin-create-account">
              <div><h2>Add an administrator</h2><p className="admin-description">Give a team member access to submissions and account management.</p></div>
              <form onSubmit={createAdmin} className="admin-account-form">
                <label>Email address<input type="email" autoComplete="off" required maxLength={254} placeholder="name@example.com" value={newEmail} onChange={(event) => setNewEmail(event.target.value)} className="admin-input" /></label>
                <label>Password<input type="password" autoComplete="new-password" required minLength={12} maxLength={128} placeholder="Create a strong password" aria-describedby="admin-password-help" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} className="admin-input" /></label>
                <button disabled={busy} className="admin-button admin-button-primary">{busy ? "Creating..." : "Create admin"}</button>
              </form>
              <p id="admin-password-help" className="admin-help">Use 12 or more characters with uppercase and lowercase letters, a number, and a symbol.</p>
            </section>
            <section className="admin-card">
              <div className="admin-card-heading"><h2>Team members <span className="admin-count">{accounts.length}</span></h2></div>
              <div className="admin-table-scroll"><table className="admin-table"><thead><tr><th>Email address</th><th>Access</th><th>Added</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>
                {accounts.map((account) => <tr key={account.id}><td><span className="admin-table-name">{account.email}</span>{account.id === admin.id && <span className="admin-you">You</span>}</td><td><span className={`admin-access ${account.isActive ? "is-active" : ""}`}>{account.isActive ? "Active" : "Disabled"}</span></td><td>{new Date(account.createdAt).toLocaleDateString()}</td><td className="admin-table-action">{account.isActive && account.id !== admin.id && <button onClick={() => disableAdmin(account)} className="admin-danger-link">Disable access</button>}</td></tr>)}
              </tbody></table></div>
            </section>
          </>
        ) : (
          <section className="admin-card admin-submissions">
            <div className="admin-list-toolbar">
              <div className="admin-form-tabs" aria-label="Submission type">
                <button aria-pressed={type === "registrations"} className={type === "registrations" ? "is-active" : ""} onClick={() => { if (type !== "registrations" || page !== 1) setLoadingSubmissions(true); setType("registrations"); setPage(1); setSelectedId(""); }}>Registrations</button>
                <button aria-pressed={type === "contact-messages"} className={type === "contact-messages" ? "is-active" : ""} onClick={() => { if (type !== "contact-messages" || page !== 1) setLoadingSubmissions(true); setType("contact-messages"); setPage(1); setSelectedId(""); }}>Contact messages</button>
              </div>
              <form className="admin-search" onSubmit={(event) => { event.preventDefault(); if (search !== searchText.trim() || page !== 1) setLoadingSubmissions(true); setSearch(searchText.trim()); setPage(1); }}>
                <Icon name="search" /><input aria-label="Search submissions" value={searchText} onChange={(event) => setSearchText(event.target.value)} placeholder="Search name, email or reference..." /><button type="submit">Search</button>
              </form>
            </div>
            <div className="admin-table-scroll" aria-busy={loadingSubmissions}>
              <table className="admin-table">
                <thead><tr><th>Name</th><th>Email address</th><th>{type === "registrations" ? "State of residence" : "Subject"}</th><th>Submitted</th><th><span className="sr-only">Actions</span></th></tr></thead>
                <tbody>
                  {loadingSubmissions ? <tr><td colSpan={5} className="admin-empty" role="status">Loading submissions...</td></tr> : items.length ? items.map((item) => (
                    <tr key={item.id}>
                      <td><div className="admin-person"><span className="admin-person-avatar">{(displayName(item) || item.email).split(" ").slice(0, 2).map((part) => part[0]).join("").toUpperCase()}</span><div><span className="admin-table-name">{displayName(item) || "No name provided"}</span><span className="admin-reference" title={item.id}>REF {item.id.slice(0, 8).toUpperCase()}</span></div></div></td>
                      <td>{item.email}</td><td>{type === "registrations" ? item.stateOfResidence : item.subject}</td>
                      <td><span className="admin-table-date">{new Date(item.createdAt).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}</span><span className="admin-reference">{new Date(item.createdAt).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}</span></td>
                      <td className="admin-table-action"><button onClick={() => { setSelectedId(item.id); setError(""); setNotice(""); }} className="admin-view-button" aria-label={`View submission from ${displayName(item) || item.email}`}>View details<Icon name="arrow" /></button></td>
                    </tr>
                  )) : <tr><td colSpan={5} className="admin-empty"><Icon name="forms" /><strong>No submissions found</strong><span>{search ? "Try a different name, email or reference." : "New submissions will appear here."}</span></td></tr>}
                </tbody>
              </table>
            </div>
            <footer className="admin-list-footer"><span>{total ? `${(page - 1) * 50 + 1}–${Math.min(page * 50, total)} of ${total}` : "0"} submissions</span><div className="admin-pagination"><button disabled={page <= 1 || loadingSubmissions} onClick={() => { setLoadingSubmissions(true); setPage((value) => value - 1); }} className="admin-button admin-button-white">Previous</button><span>{page} / {maxPage}</span><button disabled={page >= maxPage || loadingSubmissions} onClick={() => { setLoadingSubmissions(true); setPage((value) => value + 1); }} className="admin-button admin-button-white">Next</button></div></footer>
          </section>
        )}
      </div>
      {selected && !showAccounts && (
        <SubmissionDialog onClose={() => setSelectedId("")}>
          <div className="admin-dialog-body">
            <div className="admin-detail-title"><span className="admin-detail-type">{type === "registrations" ? "Registration" : "Contact message"}</span><h2 id="submission-title">{displayName(selected) || "Submission"}</h2><p>{selected.email}</p></div>
            {error && <p role="alert" className="admin-alert admin-alert-error">{error}</p>}
            {notice && <p role="status" className="admin-alert admin-alert-success">{notice}</p>}
            <dl className="admin-detail-grid">
              {type === "registrations" ? <><div><dt>State of residence</dt><dd>{selected.stateOfResidence}</dd></div><div><dt>WhatsApp number</dt><dd>{selected.whatsapp}</dd></div><div><dt>NYSC certificate number</dt><dd>{selected.nyscCertNo}</dd></div><div><dt>Voter card number</dt><dd>{selected.votersCardNo}</dd></div></> : <><div><dt>Phone number</dt><dd>{selected.phone || "Not provided"}</dd></div><div><dt>Subject</dt><dd>{selected.subject}</dd></div><div className="admin-detail-wide"><dt>Message</dt><dd className="admin-message">{selected.message}</dd></div></>}
              <div className="admin-detail-wide"><dt>Reference ID</dt><dd className="admin-detail-reference">{selected.id}</dd></div><div className="admin-detail-wide"><dt>Submitted</dt><dd>{new Date(selected.createdAt).toLocaleString()}</dd></div>
            </dl>
            <label className="admin-notes-label">Internal notes<textarea maxLength={5000} rows={4} value={selected.notes ?? ""} placeholder="Add a note for your team..." onChange={(event) => setItems((current) => current.map((item) => item.id === selected.id ? { ...item, notes: event.target.value } : item))} className="admin-input" /></label>
            <div className="admin-dialog-actions"><button disabled={busy} onClick={deleteSubmission} className="admin-danger-link">Delete submission</button><button disabled={busy} onClick={saveSubmission} className="admin-button admin-button-primary">{busy ? "Saving..." : "Save notes"}</button></div>
          </div>
        </SubmissionDialog>
      )}
    </main>
  );
}
