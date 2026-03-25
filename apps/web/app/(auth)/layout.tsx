import Image from 'next/image';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-background font-body text-on-surface min-h-screen flex flex-col selection:bg-primary-container selection:text-on-primary-container">
      <main className="flex-grow flex items-center justify-center p-6 relative overflow-hidden">
        {/* Ambient background */}
        <div className="absolute inset-0 z-0 pointer-events-none opacity-20">
          <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-primary/20 blur-[120px] rounded-full"></div>
          <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-secondary/20 blur-[120px] rounded-full"></div>
        </div>
        <div className="z-10 w-full flex justify-center">
          {children}
        </div>
      </main>

      <footer className="bg-slate-50 border-t border-slate-200/50 py-6">
        <div className="flex flex-col md:flex-row justify-between items-center w-full px-8 max-w-7xl mx-auto gap-4">
          <div className="text-lg font-bold text-slate-900 tracking-tighter">
            <Image src="/assets/images/logo-without-tagline.png" alt="WebCraft AI" width={120} height={34} className="object-contain h-8 w-auto" />
          </div>
          <div className="flex gap-6">
            <a href="#" className="text-slate-500 hover:text-slate-900 text-sm font-medium transition-colors">Privacy</a>
            <a href="#" className="text-slate-500 hover:text-slate-900 text-sm font-medium transition-colors">Terms</a>
            <a href="#" className="text-slate-500 hover:text-slate-900 text-sm font-medium transition-colors">Support</a>
          </div>
          <div className="font-label text-[10px] uppercase tracking-widest text-slate-400">
            © 2024 WebCraft AI. Precision Engineered.
          </div>
        </div>
      </footer>
    </div>
  );
}
