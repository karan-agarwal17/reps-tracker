import TabBar from "@/components/TabBar";
import AuthGuard from "@/components/AuthGuard";

export default function ExerciseDetailLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthGuard>
      <div className="flex min-h-screen flex-col bg-background">
        <main className="flex-1 pb-20">
          <div className="mx-auto max-w-lg px-4 py-6">{children}</div>
        </main>
        <TabBar />
      </div>
    </AuthGuard>
  );
}
