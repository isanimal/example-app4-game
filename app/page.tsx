import Platformer from '@/components/Platformer';

export default function Home() {
  return (
    <main className="min-h-screen bg-neutral-900 flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-4xl mx-auto">
        <Platformer />
      </div>
    </main>
  );
}
