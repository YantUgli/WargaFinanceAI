import { ImageResponse } from "next/og";

// Menjalankan fungsi ini di Edge runtime agar lebih cepat
export const runtime = "edge";

// Ukuran favicon standar
export const size = {
  width: 32,
  height: 32,
};
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: "8px", // Setara rounded-xl pada skala kecil
          background: "linear-gradient(to top right, #059669, #14b8a6)", // emerald-600 ke teal-500
          color: "white",
        }}
      >
        {/* Menggunakan tag SVG langsung karena komponen eksternal seperti lucide-react 
            kadang tidak ter-render sempurna di dalam ImageResponse */}
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M21 12V7H5a2 2 0 0 1 0-4h14v4" />
          <path d="M3 5v14a2 2 0 0 0 2 2h16v-5" />
          <path d="M18 12a2 2 0 0 0 0 4h4v-4Z" />
        </svg>
      </div>
    ),
    {
      ...size,
    }
  );
}