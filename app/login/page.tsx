import { allowedDomain, authMode } from "@/lib/auth";
import LoginForm from "./LoginForm";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const params = await searchParams;
  const next = params.next?.startsWith("/") && !params.next.startsWith("//") ? params.next : "/";
  const mode = authMode();

  return (
    <div className="stack-lg">
      <header className="stack">
        <p className="t-system">AI Transformation Practice · OSI</p>
        <h1 className="t-display">Sign in</h1>
        <p className="t-muted">This workspace is restricted to @{allowedDomain()} accounts.</p>
      </header>
      {mode === "proxy" ? (
        <section className="card stack">
          <h2 className="t-heading">Campus sign-in required</h2>
          <p className="t-muted">
            Access is provided through UC San Diego single sign-on. If you reached this page directly, return to the
            workspace URL and sign in through the campus gateway.
          </p>
        </section>
      ) : (
        <section className="card stack" aria-labelledby="login-heading">
          <h2 className="t-heading" id="login-heading">
            Workspace access
          </h2>
          <LoginForm next={next} />
        </section>
      )}
    </div>
  );
}
