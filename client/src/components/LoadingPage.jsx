// LoadingPage.jsx
export default function LoadingPage({ message = "Loading..." }) {
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#F7F8F4] dark:bg-[#111411]">
      <div className="h-12 w-12 animate-spin rounded-full border-4 border-[#EAF0E7] border-t-[#526B50] dark:border-gray-800 dark:border-t-[#7A9A77]" />
      <p className="mt-4 animate-pulse text-sm font-medium text-[#526B50] dark:text-[#8FB38C]">
        {message}
      </p>
    </div>
  );
}
