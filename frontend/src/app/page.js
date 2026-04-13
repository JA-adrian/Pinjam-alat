export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-lg p-8 max-w-md w-full">
        <h1 className="text-3xl font-bold text-gray-800 mb-4">
          Sistem Peminjaman Alat ✅
        </h1>
        <p className="text-gray-600 mb-6">
          Tailwind v3 sudah jalan!
        </p>
        <button className="w-full bg-blue-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-blue-700 transition-all">
          Test Button
        </button>
      </div>
    </div>
  );
}