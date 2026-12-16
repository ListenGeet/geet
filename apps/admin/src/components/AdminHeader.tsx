import { cdnAsset } from '@/lib/cdn';
import { SITE_URL } from '@/lib/site';

export function AdminHeader() {
  return (
    <header className="admin-shell-header">
      <div>
        <img
          src={cdnAsset('/brand/geet-wordmark-white-bars.png')}
          alt="Geet"
          width={62}
          height={20}
        />
        <span>Admin</span>
      </div>
      <a href={SITE_URL}>Back to Geet</a>
    </header>
  );
}
