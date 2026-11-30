import Link from "next/link";

// Fallback for paths the locale middleware does not handle.
export default function RootNotFound() {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui", padding: 40 }}>
        <h1>Page not found</h1>
        <p><Link href="/en">Back to home</Link></p>
      </body>
    </html>
  );
}
