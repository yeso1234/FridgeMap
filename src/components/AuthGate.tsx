
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";
import { FoodsProvider } from "@/hooks/use-foods";

type AuthView = "login" | "signup" | "forgot" | "reset";

export function AuthGate({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [view, setView] = useState<AuthView>("login");
  const [message, setMessage] = useState("");
  const [authError, setAuthError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const hashParams = new URLSearchParams(window.location.hash.slice(1));

    const errorCode =
      params.get("error_code") ?? hashParams.get("error_code");

    const errorDescription =
      params.get("error_description") ?? hashParams.get("error_description");

    const recoveryType =
      params.get("type") === "recovery" ||
      hashParams.get("type") === "recovery";

    if (recoveryType) {
      setView("reset");
    }

    if (errorCode || errorDescription) {
      setAuthError(
        errorCode === "otp_expired"
          ? "인증 링크가 만료되었습니다. 재설정 메일을 다시 요청해 주세요."
          : "인증 링크가 유효하지 않습니다. 메일을 다시 확인해 주세요."
      );
    }

    if (!supabase) {
      setLoading(false);
      return;
    }

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, next) => {
      setSession(next);

      if (event === "PASSWORD_RECOVERY") {
        setView("reset");
        setMessage("");
        setAuthError("");
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase) return;

    setBusy(true);
    setMessage("");
    setAuthError("");

    try {
      if (view === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: window.location.origin,
        });

        if (error) {
          console.error("Password Reset Error:", error.message);
          setMessage("재설정 메일을 보내지 못했습니다. 잠시 후 다시 시도해 주세요.");
        } else {
          setMessage("비밀번호 재설정 메일을 보냈습니다. 이메일을 확인해 주세요.");
        }
        return;
      }

      if (view === "reset") {
        if (password.length < 6) {
          setMessage("비밀번호는 최소 6자 이상이어야 합니다.");
          return;
        }

        if (password !== confirmPassword) {
          setMessage("비밀번호가 서로 일치하지 않습니다.");
          return;
        }

        const { error } = await supabase.auth.updateUser({
          password,
        });

        if (error) {
          console.error("Password Update Error:", error.message);
          setMessage("비밀번호 변경에 실패했습니다. 재설정 링크를 다시 확인해 주세요.");
          return;
        }

        await supabase.auth.signOut({ scope: "local" });
        setSession(null);
        setPassword("");
        setConfirmPassword("");
        setView("login");
        setMessage("비밀번호가 변경됐어요. 새 비밀번호로 로그인해 주세요.");
        return;
      }

      const result =
        view === "signup"
          ? await supabase.auth.signUp({
              email,
              password,
              options: {
                emailRedirectTo: window.location.origin,
              },
            })
          : await supabase.auth.signInWithPassword({ email, password });

      if (result.error) {
        const error = result.error.message;

        if (error === "Invalid login credentials") {
          setMessage("이메일 또는 비밀번호가 올바르지 않습니다.");
        } else if (
          error.includes("User already registered") ||
          error.includes("already been registered")
        ) {
          setMessage("이미 가입된 이메일입니다.");
        } else if (error.includes("Password should be at least")) {
          setMessage("비밀번호는 최소 6자 이상이어야 합니다.");
        } else if (error.includes("Email not confirmed")) {
          setMessage("이메일 인증이 완료되지 않았습니다. 인증 메일을 확인해 주세요.");
        } else if (error.includes("Email rate limit exceeded")) {
          setMessage("메일 발송 횟수를 초과했습니다. 잠시 후 다시 시도해 주세요.");
        } else if (error.includes("Invalid email")) {
          setMessage("올바른 이메일 주소를 입력해 주세요.");
        } else {
          console.error("Supabase Auth Error:", error);
          setMessage("요청을 처리하지 못했습니다. 잠시 후 다시 시도해 주세요.");
        }
      } else if (view === "signup" && !result.data.session) {
        setMessage("가입 확인 메일을 확인한 뒤 로그인해 주세요.");
      } else {
        setMessage(view === "signup" ? "회원가입이 완료됐어요." : "");
      }
    } catch {
      setMessage("네트워크 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.");
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen grid place-items-center">
        로그인 상태 확인 중…
      </div>
    );
  }

  if (!isSupabaseConfigured) {
    return (
      <div className="min-h-screen grid place-items-center p-6">
        <div className="card max-w-lg p-6">
          <h1 className="font-display text-2xl">FRIDGE MAP</h1>
          <p className="mt-3 text-sm">
            Supabase 연결 정보가 설정되지 않았어요.
            프로젝트 루트에 <code>.env.local</code> 파일을 만들고
            VITE_SUPABASE_URL과 VITE_SUPABASE_ANON_KEY를 입력해 주세요.
          </p>
        </div>
      </div>
    );
  }

  if (!session || view === "reset") {
    return (
      <main className="min-h-screen grid place-items-center p-5">
        <form onSubmit={submit} className="card w-full max-w-md space-y-4 p-6">
          <div>
            <p className="text-xs font-semibold tracking-widest text-primary">
              FRIDGE MAP
            </p>
            <h1 className="mt-2 font-display text-3xl">
              {view === "login" && "다시 오셨네요"}
              {view === "signup" && "계정 만들기"}
              {view === "forgot" && "비밀번호 찾기"}
              {view === "reset" && "새 비밀번호 설정"}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {view === "forgot"
                ? "가입한 이메일 주소로 재설정 링크를 보내드려요."
                : view === "reset"
                  ? "새롭게 사용할 비밀번호를 입력해 주세요."
                  : "나만의 냉장고를 간편하게 관리해요."}
            </p>
          </div>

          {view !== "reset" && (
            <div>
              <label className="field-label" htmlFor="auth-email">
                이메일
              </label>
              <input
                id="auth-email"
                type="email"
                required
                autoComplete="email"
                placeholder="이메일 주소를 입력하세요"
                className="input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          )}

          {view !== "forgot" && (
            <div>
              <label className="field-label" htmlFor="auth-password">
                {view === "reset" ? "새 비밀번호" : "비밀번호"}
              </label>
              <input
                id="auth-password"
                type="password"
                required
                minLength={6}
                autoComplete={
                  view === "login" ? "current-password" : "new-password"
                }
                placeholder="6자 이상 입력하세요"
                className="input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          )}

          {view === "reset" && (
            <div>
              <label className="field-label" htmlFor="auth-confirm-password">
                비밀번호 확인
              </label>
              <input
                id="auth-confirm-password"
                type="password"
                required
                minLength={6}
                autoComplete="new-password"
                placeholder="비밀번호를 다시 입력하세요"
                className="input"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </div>
          )}

          {authError && (
            <p className="text-sm text-destructive" role="alert">
              {authError}
            </p>
          )}

          {message && (
            <p className="text-sm text-muted-foreground" role="status">
              {message}
            </p>
          )}

          {view === "signup" &&
            message === "가입 확인 메일을 확인한 뒤 로그인해 주세요." && (
              <button
                type="button"
                className="text-sm underline"
                onClick={async () => {
                  if (!supabase) return;

                  const { error } = await supabase.auth.resend({
                    type: "signup",
                    email,
                  });

                  setMessage(
                    error
                      ? "인증 메일 재발송에 실패했습니다. 잠시 후 다시 시도해 주세요."
                      : "인증 메일을 다시 보냈습니다. 이메일을 확인해 주세요."
                  );
                }}
              >
                인증 메일 다시 보내기
              </button>
            )}

          <button className="btn btn-primary w-full" disabled={busy}>
            {busy
              ? "처리 중…"
              : view === "login"
                ? "로그인"
                : view === "signup"
                  ? "회원가입"
                  : view === "forgot"
                    ? "재설정 메일 보내기"
                    : "비밀번호 변경"}
          </button>

          {view === "login" && (
            <button
              type="button"
              className="w-full text-sm text-secondary-foreground underline"
              onClick={() => {
                setView("forgot");
                setMessage("");
                setAuthError("");
              }}
            >
              비밀번호를 잊으셨나요?
            </button>
          )}

          {view !== "login" && (
            <button
              type="button"
              className="w-full text-sm text-secondary-foreground underline"
              onClick={() => {
                setView("login");
                setMessage("");
                setAuthError("");
                setPassword("");
                setConfirmPassword("");
              }}
            >
              로그인으로 돌아가기
            </button>
          )}

          {view === "login" && (
            <button
              type="button"
              className="w-full text-sm text-secondary-foreground underline"
              onClick={() => {
                setView("signup");
                setMessage("");
                setAuthError("");
              }}
            >
              처음이신가요? 회원가입
            </button>
          )}

          {view === "signup" && (
            <button
              type="button"
              className="w-full text-sm text-secondary-foreground underline"
              onClick={() => {
                setView("login");
                setMessage("");
                setAuthError("");
              }}
            >
              이미 계정이 있나요? 로그인
            </button>
          )}
        </form>
      </main>
    );
  }

  return (
    <FoodsProvider userId={session.user.id}>
      <>
        {children}
        <button
          className="fixed right-4 top-4 z-40 rounded-full border bg-card px-3 py-2 text-xs"
          onClick={() => supabase?.auth.signOut()}
        >
          로그아웃
        </button>
      </>
    </FoodsProvider>
  );
}
