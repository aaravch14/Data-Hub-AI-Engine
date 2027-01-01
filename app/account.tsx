import { useEffect, useState, useRef } from "react";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
export function useServices() {
  const [client, set] = useState<SupabaseClient>(),
    [name, setName] = useState(""),
    [email, user] = useState(""),
    [ai, enable] = useState(false),
    [trace, tracing] = useState(false);
  useEffect(() => {
    let live = true,
      stop = () => {};
    fetch("/api/services")
      .then((r) => r.json())
      .then(({ auth, ai, tracing: available }) => {
        if (!live) return;
        enable(ai);
        tracing(available);
        if (auth) {
          const c = createClient(auth.url, auth.key, {
            auth: { persistSession: true, storage: window.sessionStorage },
          });
          set(c);
          const { data } = c.auth.onAuthStateChange((_event, s) => {
            const meta = s?.user.user_metadata;
            const label = [
              meta?.full_name,
              meta?.name,
              s?.user.email?.split("@")[0],
            ].find((v) => typeof v === "string" && v.trim());
            setName(label?.trim() || "");
            user(s?.user.email || "");
          });
          stop = () => data.subscription.unsubscribe();
        }
      })
      .catch(() => {});
    return () => {
      live = false;
      stop();
    };
  }, []);
  return { client, email, ai, trace, name };
}
import { UserRound, X } from "lucide-react";
export function Account({
  client,
  email,
  name,
}: ReturnType<typeof useServices>) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [signup, mode] = useState(false),
    [message, show] = useState(""),
    [busy, setBusy] = useState(false);
  return (
    <>
      <button
        className="identity"
        aria-label="Account menu"
        aria-haspopup="dialog"
        onClick={() => {
          show("");
          mode(false);
          dialog.current?.showModal();
        }}
      >
        <span className="avatar">
          {email ? Array.from(name || email)[0].toUpperCase() : <UserRound />}
        </span>
        <span>
          {email ? name : "Guest user"}
          <small>{email ? "My account" : "Log in or sign up"}</small>
        </span>
      </button>
      <dialog
        ref={dialog}
        className="access"
        aria-label="Account"
        onClose={() => dialog.current?.querySelector("form")?.reset()}
      >
        <div className="row">
          <h2>{email ? "My account" : "Welcome to DataHub"}</h2>
          <button
            aria-label="Close account"
            onClick={() => dialog.current?.close()}
          >
            <X />
          </button>
        </div>
        {!client ? (
          <p>Sign-in is currently unavailable.</p>
        ) : email ? (
          <>
            <p>
              {name}
              <br />
              {email}
            </p>
            <small>
              Save your workspace before logging out to keep your changes.
            </small>
            <button
              className="new"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  const { error } = await client.auth.signOut({
                    scope: "local",
                  });
                  if (error) throw error;
                } catch {
                  show("Could not log out. Please try again.");
                } finally {
                  setBusy(false);
                }
              }}
            >
              Log out
            </button>
          </>
        ) : (
          <>
            <div className="switchAuth">
              {["Log in", "Sign up"].map((label, i) => (
                <button
                  key={label}
                  disabled={busy}
                  aria-pressed={signup === !!i}
                  onClick={() => {
                    mode(!!i);
                    show("");
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
            <form
              key={String(signup)}
              onSubmit={async (e) => {
                e.preventDefault();
                const fields = new FormData(e.currentTarget);
                const details = {
                  email: String(fields.get("email")).trim(),
                  password: String(fields.get("password")),
                };
                const fullName = String(fields.get("name") || "").trim();
                if (signup && !fullName) {
                  show("Enter your name.");
                  return;
                }
                setBusy(true);
                show("");
                try {
                  const { data, error } = signup
                    ? await client.auth.signUp({
                        ...details,
                        options: { data: { full_name: fullName } },
                      })
                    : await client.auth.signInWithPassword(details);
                  if (error) show(error.message);
                  else if (!data.session)
                    show("Check your email to confirm your account.");
                } catch {
                  show("Sign-in unavailable. Try again later.");
                } finally {
                  setBusy(false);
                }
              }}
            >
              {signup && (
                <label>
                  Full name
                  <input
                    required
                    maxLength={80}
                    name="name"
                    autoComplete="name"
                  />
                </label>
              )}
              <label>
                Email
                <input
                  type="email"
                  required
                  name="email"
                  autoComplete="email"
                />
              </label>
              <label>
                Password
                <input
                  type="password"
                  required
                  minLength={signup ? 8 : 1}
                  name="password"
                  autoComplete={signup ? "new-password" : "current-password"}
                  placeholder={signup ? "At least 8 characters" : ""}
                />
              </label>
              <small>Signing in clears unsaved work in this tab.</small>
              <button className="new" disabled={busy}>
                {busy
                  ? "Connecting…"
                  : signup
                    ? "Create account"
                    : "Log in to DataHub"}
              </button>
            </form>
          </>
        )}
        <p role="status">{message}</p>
      </dialog>
    </>
  );
}
