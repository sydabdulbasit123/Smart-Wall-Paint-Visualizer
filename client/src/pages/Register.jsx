import { Link, useNavigate } from "react-router-dom";
import { User, Mail, Lock } from "lucide-react";
import { useState } from "react";
import useAuth from "../hooks/useauth";
import { setUserData } from "../Redux/UserSclice";
import { useDispatch } from "react-redux";
import ThemeToggle from "../components/ThemeToggle";

function Register() {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");

  const { registerhandler, error, loading } = useAuth();

  const submithandler = async (e) => {
    e.preventDefault();
    try {
      const data = await registerhandler({
        name,
        email,
        password,
      });
      dispatch(setUserData(data.user));

      setName("");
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
          <h1 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">
            Create Your Account
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Sign up and start exploring features tailored just for you.
          </p>
        </div>

        <form onSubmit={submithandler} className="mt-8 space-y-5">
          {/* Full Name */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-900 dark:text-gray-200">
              Full Name
            </label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                type="text"
                placeholder="John Doe"
                className="w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#111411] text-gray-900 dark:text-gray-100 py-2.5 pl-9 pr-3 text-sm outline-none placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:border-[#526B50] dark:focus:border-[#8FB38C]"
              />
            </div>
          </div>

          {/* Email */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-900 dark:text-gray-200">
              Email Address
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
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
            <label className="text-sm font-medium text-gray-900 dark:text-gray-200">
              Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                type="password"
                placeholder="Min 8 characters"
                className="w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#111411] text-gray-900 dark:text-gray-100 py-2.5 pl-9 pr-3 text-sm outline-none placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:border-[#526B50] dark:focus:border-[#8FB38C]"
              />
            </div>
          </div>

          {error && <p className="text-red-500 text-sm">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-[#526B50] py-2.5 text-sm font-medium text-white transition hover:bg-[#405640] disabled:opacity-60"
          >
            {loading ? "Registering..." : "Get Started"}
          </button>

          <p className="text-center text-sm text-gray-500 dark:text-gray-400">
            Already have an account?
            <Link
              to="/login"
              className="ml-1 font-medium text-[#526B50] dark:text-[#8FB38C] hover:underline"
            >
              Login
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}

export default Register;
