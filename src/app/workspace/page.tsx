import { WorkspaceList } from "@/components/analysis/WorkspaceList";

export default function WorkspacePage() {
  return (
    <main className="page">
      <h1>Your workspace</h1>
      <p className="lede">Reopen a saved snapshot, rename it, or run the same place again with current data.</p>
      <WorkspaceList />
    </main>
  );
}
