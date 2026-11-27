import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { ArrowLeft, LogOut, Star } from "lucide-react";
import useAuth from "../hooks/useauth";
import { setUserData } from "../Redux/UserSclice";
import { sendFeedback } from "../services/meta.service";
import ThemeToggle from "../components/ThemeToggle";

function Settings() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const userdata = useSelector((state) => state.user.userData);
  const { logouthandler, loading, error } = useAuth();

  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [feedbackMessage, setFeedbackMessage] = useState("");
  const [sending, setSending] = useState(false);

  const handleLogout = async () => {
    try {
      await logouthandler();
      dispatch(setUserData(null));
      navigate("/login");
    } catch (err) {
      console.log(err);
    }
  };

  const handleFeedback = async () => {
    if (!rating) {
      setFeedbackMessage("Please choose a rating first.");
      return;
    }
    try {
      setSending(true);
      const response = await sendFeedback(rating, comment);
      setFeedbackMessage(response.message);
      setRating(0);
      setComment("");
    } catch (err) {
      setFeedbackMessage(err.response?.data?.message || "Could not send feedback.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F8F5] dark:bg-[#111411] text-gray-800 dark:text-gray-100 p-5 md:p-10">
      <div className="max-w-xl mx-auto">
        <div className="flex items-center justify-between mb-5">
          <Link
            to="/dashboard"
            className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400 hover:text-[#526B50] dark:hover:text-[#8FB38C]"
          >
            <ArrowLeft size={17} />
            Back to Dashboard
          </Link>
          <ThemeToggle />
        </div>

        <h1 className="text-2xl sm:text-3xl font-semibold mb-8">Settings</h1>

        <div className="bg-white dark:bg-[#181C18] border border-gray-200 dark:border-gray-800 rounded-2xl p-6 space-y-5">
          <div>
            <p className="text-xs text-gray-400">Name</p>
            <p className="font-medium capitalize">{userdata?.name}</p>
          </div>
          <div>
            <p className="text-xs text-gray-400">Email</p>
            <p className="font-medium">{userdata?.email}</p>
          </div>
        </div>

        <div className="bg-white dark:bg-[#181C18] border border-gray-200 dark:border-gray-800 rounded-2xl p-6 mt-6 flex items-center justify-between gap-4">
          <div>
            <h2 className="font-semibold">Appearance</h2>
            <p className="text-xs text-gray-400 mt-1">
              Switch between Light and Dark theme
            </p>
          </div>
          <ThemeToggle showLabel />
        </div>

        <div className="bg-white dark:bg-[#181C18] border border-gray-200 dark:border-gray-800 rounded-2xl p-6 mt-6">
          <h2 className="font-semibold">How is WallStudio working for you?</h2>
          <div className="flex gap-1 mt-3">
            {[1, 2, 3, 4, 5].map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setRating(value)}
                aria-label={`${value} star${value > 1 ? "s" : ""}`}
              >
                <Star
                  size={26}
                  className={
                    value <= rating
                      ? "fill-amber-400 text-amber-400"
                      : "text-gray-300 dark:text-gray-600"
                  }
                />
              </button>
            ))}
          </div>
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            maxLength={500}
            rows={3}
            placeholder="Anything we should improve? (optional)"
            className="w-full mt-4 border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#111411] rounded-xl p-3 text-sm outline-none focus:border-[#526B50] dark:focus:border-[#8FB38C]"
          />
          <button
            type="button"
            onClick={handleFeedback}
            disabled={sending}
            className="mt-3 bg-[#526B50] text-white px-5 py-2.5 rounded-lg text-sm hover:bg-[#405640] transition disabled:opacity-60"
          >
            {sending ? "Sending..." : "Send feedback"}
          </button>
          {feedbackMessage && (
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-3">{feedbackMessage}</p>
          )}
        </div>

        {error && <p className="text-sm text-red-500 mt-4">{error}</p>}

        <button
          type="button"
          onClick={handleLogout}
          disabled={loading}
          className="mt-6 w-full flex items-center justify-center gap-2 rounded-lg border border-red-200 dark:border-red-900/50 py-3 text-sm font-medium text-red-500 hover:bg-red-500 hover:text-white transition disabled:opacity-60"
        >
          <LogOut size={17} />
          {loading ? "Logging out..." : "Log out"}
        </button>
      </div>
    </div>
  );
}

export default Settings;
