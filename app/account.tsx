import { useEffect, useState } from "react";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
export function useServices() {
  const [client, set] = useState<SupabaseClient>(),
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
          const { data } = c.auth.onAuthStateChange((_event, s) =>
            user(s?.user.email || ""),
          );
          stop = () => data.subscription.unsubscribe();
        }
      })
      .catch(() => {});
    return () => {
      live = false;
      stop();
    };
  }, []);
  return { client, email, ai, trace };
}
export function Account({
  client,
  email,
  ai,
  trace,
}: ReturnType<typeof useServices>) {
  const [message, show] = useState("");
  return (
    <section className="account">
      <p>
        Cloudflare AI · {ai ? "Configured" : "Setup pending"}
        <br />
        LangSmith tracing · {trace ? "Configured" : "Off"}
        <br />
        Supabase sign-in · {client ? "Configured" : "Setup pending"}
      </p>
      {client &&
        (email ? (
          <button
            className="upload"
            onClick={async () => {
              await client.auth.signOut({ scope: "local" });
              location.reload();
            }}
          >
            Sign out of {email} and clear session
          </button>
        ) : (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const fields = new FormData(e.currentTarget);
              const details = {
                email: String(fields.get("email")),
                password: String(fields.get("password")),
              };
              const signup =
                (e.nativeEvent as SubmitEvent).submitter?.textContent ===
                "Create account";
              show("Connecting…");
              try {
                const { data, error } = signup
                  ? await client.auth.signUp(details)
                  : await client.auth.signInWithPassword(details);
                show(
                  error
                    ? error.message
                    : data.session
                      ? "Signed in for this tab."
                      : "Check your email to confirm your account.",
                );
              } catch {
                show("Sign-in unavailable. Try again later.");
              }
            }}
          >
            <input
              required
              type="email"
              name="email"
              placeholder="Email address"
              aria-label="Email"
            />
            <input
              required
              type="password"
              minLength={8}
              name="password"
              placeholder="Password"
              aria-label="Password"
            />
            <button className="upload">Sign in</button>
            <button className="upload">Create account</button>
          </form>
        ))}
      <p role="status">{message}</p>
    </section>
  );
}
