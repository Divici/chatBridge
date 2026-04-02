import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="text-center space-y-4">
        <h2 className="text-xl font-semibold">Page not found</h2>
        <Link href="/chat" className="text-primary hover:underline">
          Go to chat
        </Link>
      </div>
    </div>
  );
}
