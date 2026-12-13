/* eslint-disable */
// @ts-nocheck
const AdminScreen = dynamic(() => import('./AdminScreen'), {
  loading: () => (
    <div className="public-page" aria-busy="true">
      Loading admin tools…
    </div>
  ),
});
