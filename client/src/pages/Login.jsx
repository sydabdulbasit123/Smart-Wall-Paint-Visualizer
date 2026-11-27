import { MailIcon, LockIcon } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import useAuth from "../hooks/useauth";
import { useState } from "react";
import { setUserData } from "../Redux/UserSclice";
import { useDispatch } from "react-redux";
import ThemeToggle from "../components/ThemeToggle";

function Login() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const { loginhandler, loading, error } = useAuth();

  const submithandler = async (e) => {
    e.preventDefault();

    try {
      const data = await loginhandler({
        email,
        password,
      });
      dispatch(setUserData(data.user));

      setEmail("");
      setPassword("");

      navigate("/dashboard");
    } catch (err) {
      console.log(err);
    }
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center bg-[#F8F8F5] dark:bg-[#111411] px-4 py-10">
      <div className="absolute top-4 right-4 sm:top-6 sm:right-6">
        <ThemeToggle />
      </div>

      <div className="w-full max-w-sm rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-[#181C18] p-6 sm:p-8 shadow-lg">
        <div className="text-center space-y-2">
          <Link to="/" className="inline-block text-xl font-bold text-[#526B50] dark:text-[#8FB38C]">
            WallStudio.
          </Link>
          <h1 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">Welcome Back</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Log in to continue exploring features tailored just for you.
          </p>
        </div>

        <form onSubmit={submithandler} className="mt-8 space-y-5">
          {/* Email */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-900 dark:text-gray-200">
              Email Address
            </label>
            <div className="relative">
              <MailIcon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                type="email"
                placeholder="you@example.com"
                className="w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#111411] text-gray-900 dark:text-gray-100 py-2.5 pl-9 pr-3 text-sm outline-none placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:border-[#526B50] dark:focus:border-[#8FB38C]"
              />
            </div>
          </div>

          {/* Password */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-gray-900 dark:text-gray-200">
                Password
              </label>
            </div>
            <div className="relative">
              <LockIcon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                type="password"
                placeholder="••••••••"
                className="w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#111411] text-gray-900 dark:text-gray-100 py-2.5 pl-9 pr-3 text-sm outline-none placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:border-[#526B50] dark:focus:border-[#8FB38C]"
              />
            </div>
          </div>

          {error && <p className="text-red-500 text-sm">{error}</p>}

          <button
            disabled={loading}
            type="submit"
            className="w-full rounded-lg bg-[#526B50] py-2.5 text-sm font-medium text-white transition hover:bg-[#405640] disabled:opacity-60"
          >
            {loading ? "Logging in..." : "Login"}
          </button>

          <p className="text-center text-sm text-gray-500 dark:text-gray-400">
            Don't have an account?
            <Link
              to="/register"
              className="ml-1 font-medium text-[#526B50] dark:text-[#8FB38C] hover:underline"
            >
              Sign up
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}

export default Login;
