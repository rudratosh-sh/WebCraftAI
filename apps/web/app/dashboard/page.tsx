export default function DashboardPage() {
  return (
    <div className="max-w-7xl mx-auto px-8 py-10">
      {/* Page Header */}
      <div className="flex items-end justify-between mb-12">
        <div>
          <h2 className="text-4xl font-black tracking-tight text-on-surface mb-2">Projects</h2>
          <p className="text-on-surface-variant font-body">Manage your AI-powered build environments and deployments.</p>
        </div>
        <div className="flex gap-4">
          <div className="bg-surface-container-high p-1 rounded-xl flex">
            <button className="px-6 py-2 rounded-lg bg-white shadow-sm text-sm font-semibold text-primary">All</button>
            <button className="px-6 py-2 rounded-lg text-sm font-medium text-slate-500 hover:text-slate-900 transition-colors">Starred</button>
            <button className="px-6 py-2 rounded-lg text-sm font-medium text-slate-500 hover:text-slate-900 transition-colors">Trash</button>
          </div>
        </div>
      </div>

      {/* Empty state / placeholder grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {/* Promo card */}
        <div className="lg:col-span-1 bg-primary-container text-on-primary-container rounded-2xl p-8 flex flex-col justify-between relative overflow-hidden shadow-xl shadow-primary/10">
          <div className="absolute -top-10 -right-10 w-40 h-40 bg-white/10 rounded-full blur-3xl"></div>
          <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-white/5 rounded-full blur-3xl"></div>
          <div>
            <div className="w-12 h-12 bg-white/20 backdrop-blur-lg rounded-xl flex items-center justify-center mb-6">
              <span className="material-symbols-outlined text-white" style={{ fontVariationSettings: "'FILL' 1" }}>auto_awesome</span>
            </div>
            <h3 className="text-2xl font-black tracking-tight mb-3">Optimize your flows with AI Flux</h3>
            <p className="text-primary-fixed text-sm font-medium leading-relaxed opacity-90">
              Our new predictive model can reduce build times by up to 45% based on your project structure.
            </p>
          </div>
          <button className="mt-8 bg-white text-primary py-3 px-6 rounded-xl font-bold text-sm hover:bg-slate-50 transition-all w-fit active:scale-95">
            Upgrade Workspace
          </button>
        </div>

        {/* Create new project card */}
        <button className="group bg-surface-container border-2 border-dashed border-outline-variant/30 rounded-2xl p-6 flex flex-col items-center justify-center min-h-[340px] hover:bg-surface-container-high transition-all duration-300 hover:border-primary/40">
          <div className="w-16 h-16 rounded-full bg-white/50 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
            <span className="material-symbols-outlined text-primary text-3xl">add</span>
          </div>
          <span className="font-bold text-lg">Create New Project</span>
          <p className="text-sm text-slate-400 mt-2">Start from a template or source</p>
        </button>
      </div>
    </div>
  );
}
