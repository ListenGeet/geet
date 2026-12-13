/* eslint-disable */
// @ts-nocheck
const AssistantScreen = dynamic(() => import('./AssistantScreen'), {
  loading: () => (
    <div className="public-page" aria-busy="true">
      Loading Ask Geet…
    </div>
  ),
});
