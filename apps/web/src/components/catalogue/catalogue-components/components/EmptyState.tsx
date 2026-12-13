/* eslint-disable */
// @ts-nocheck
export function EmptyState({
  title,
  sentence,
  image = cdnAsset('/illustrations/no-downloads.svg'),
  action,
}: {
  title: string;
  sentence: string;
  image?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="empty-state">
      <Image src={image} alt="" width={240} height={200} unoptimized />
      <h2>{title}</h2>
      <p>{sentence}</p>
      {action}
    </div>
  );
}
