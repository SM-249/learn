// Editor pages are full-screen — no AppShell/sidebar wrapper
export default function EditorLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
