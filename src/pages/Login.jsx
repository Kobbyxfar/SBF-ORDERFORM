import { useState } from "react";

export default function Login({ signIn }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    const { error: err } = await signIn(email.trim(), password);
    setBusy(false);
    if (err) setError(err.message || "Couldn't sign in — check your email and password.");
  };

  return (
    <div className="w-full h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-6">
          <div className="text-[20px] font-bold text-gray-900">StyleByFef Operations</div>
          <div className="text-[13px] text-gray-500 mt-1">Sign in with the account your admin set up for you.</div>
        </div>
        <form onSubmit={submit} className="bg-white border border-gray-200 rounded-xl p-5 flex flex-col gap-3.5">
          <div>
            <label className="block text-[12.5px] font-medium text-gray-700 mb-1">Email</label>
            <input type="email" required autoFocus value={email} onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 text-[13.5px] border border-gray-300 rounded-lg outline-none focus:border-violet-500" placeholder="you@stylebyfef.com" />
          </div>
          <div>
            <label className="block text-[12.5px] font-medium text-gray-700 mb-1">Password</label>
            <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3 py-2 text-[13.5px] border border-gray-300 rounded-lg outline-none focus:border-violet-500" placeholder="••••••••" />
          </div>
          {error && <div className="text-[12.5px] text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</div>}
          <button type="submit" disabled={busy} className="mt-1 w-full py-2.5 rounded-lg text-[13.5px] font-semibold text-white bg-violet-600 hover:bg-violet-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors">
            {busy ? "Signing in…" : "Sign in"}
          </button>
        </form>
        <div className="text-center text-[11.5px] text-gray-400 mt-4">Don't have an account? Ask an admin to invite you from the Supabase dashboard.</div>
      </div>
    </div>
  );
}
