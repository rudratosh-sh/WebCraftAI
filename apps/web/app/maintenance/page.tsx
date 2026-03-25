export default async function MaintenancePage() {
  const apiUrl = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL;
  const res = await fetch(
    `${apiUrl}/api/v1/system/status`,
    {
      cache: 'no-store',
    }
  );
  const data = await res.json();
  const message = data.data?.message || 'We are currently performing maintenance. Please check back soon.';

  return (
    <div className="min-h-screen flex items-center justify-center bg-surface">
      <div className="text-center max-w-md px-6">
        <h1 className="text-4xl font-bold mb-4">Under Maintenance</h1>
        <p className="text-lg text-[var(--text-secondary)] mb-8">{message}</p>
        <div className="animate-pulse">
          <div className="h-2 bg-primary rounded w-full"></div>
        </div>
      </div>
    </div>
  );
}
