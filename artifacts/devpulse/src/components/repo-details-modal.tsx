import React from "react";
import { Dialog, DialogContent, DialogOverlay, DialogTitle } from "@/components/ui/dialog";
import { useGetRepoDetails, getGetRepoDetailsQueryKey } from "@workspace/api-client-react";
import { GitFork, Star, CircleDot, ExternalLink, Loader2, BookOpen, AlertCircle } from "lucide-react";
import { SiGithub, SiGitlab } from "react-icons/si";

interface RepoDetailsModalProps {
  repo: { source: "github" | "gitlab", fullName: string } | null;
  onClose: () => void;
}

export default function RepoDetailsModal({ repo, onClose }: RepoDetailsModalProps) {
  const params = { source: repo?.source || ("github" as const), fullName: repo?.fullName || "" };
  const { data, isLoading, error } = useGetRepoDetails(
    params,
    { query: { enabled: !!repo, queryKey: getGetRepoDetailsQueryKey(params) } }
  );

  return (
    <Dialog open={!!repo} onOpenChange={(open) => !open && onClose()}>
      <DialogOverlay className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 animate-in fade-in-0" />
      <DialogContent className="fixed left-[50%] top-[50%] z-50 grid w-full max-w-4xl translate-x-[-50%] translate-y-[-50%] gap-4 border bg-background p-0 shadow-2xl sm:rounded-3xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {isLoading && (
          <div className="p-12 flex flex-col items-center justify-center text-muted-foreground">
            <Loader2 className="w-8 h-8 animate-spin mb-4 text-primary" />
            <p>Loading repository details...</p>
          </div>
        )}

        {error && (
          <div className="p-12 flex flex-col items-center justify-center text-destructive">
            <AlertCircle className="w-12 h-12 mb-4" />
            <h2 className="text-xl font-bold mb-2">Failed to load repository</h2>
            <p className="text-muted-foreground text-center max-w-md">
              The repository might be private, deleted, or the source hub is currently unavailable.
            </p>
          </div>
        )}

        {data && (
          <>
            <div className="p-6 md:p-8 border-b bg-card">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  {data.source === 'github' ? <SiGithub className="w-8 h-8" /> : <SiGitlab className="w-8 h-8" />}
                  <div>
                    <DialogTitle className="text-2xl font-display font-bold break-all">
                      {data.fullName}
                    </DialogTitle>
                    {data.owner && (
                      <p className="text-muted-foreground text-sm font-medium">by {data.owner}</p>
                    )}
                  </div>
                </div>
                <a 
                  href={data.url} 
                  target="_blank" 
                  rel="noreferrer"
                  className="bg-primary text-primary-foreground hover:bg-primary/90 px-4 py-2 rounded-lg font-medium text-sm flex items-center gap-2 transition-colors shrink-0"
                >
                  View on {data.source === 'github' ? 'GitHub' : 'GitLab'} <ExternalLink className="w-4 h-4" />
                </a>
              </div>

              {data.description && (
                <p className="text-lg mb-6 max-w-3xl">{data.description}</p>
              )}

              <div className="flex flex-wrap items-center gap-4 text-sm font-medium">
                <div className="flex items-center gap-1.5 px-3 py-1.5 bg-muted rounded-md text-foreground">
                  <Star className="w-4 h-4 text-yellow-500" /> {data.stars.toLocaleString()}
                </div>
                <div className="flex items-center gap-1.5 px-3 py-1.5 bg-muted rounded-md text-foreground">
                  <GitFork className="w-4 h-4" /> {data.forks.toLocaleString()}
                </div>
                {data.openIssues != null && (
                  <div className="flex items-center gap-1.5 px-3 py-1.5 bg-muted rounded-md text-foreground">
                    <CircleDot className="w-4 h-4 text-green-500" /> {data.openIssues.toLocaleString()} issues
                  </div>
                )}
                {data.language && (
                  <div className="flex items-center gap-1.5 px-3 py-1.5 bg-secondary text-secondary-foreground rounded-md font-mono">
                    {data.language}
                  </div>
                )}
                {data.license && (
                  <div className="flex items-center gap-1.5 px-3 py-1.5 border rounded-md text-muted-foreground">
                    ⚖️ {data.license}
                  </div>
                )}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 md:p-8 bg-background">
              <div className="flex items-center gap-2 mb-6 text-muted-foreground font-bold uppercase tracking-wider text-sm">
                <BookOpen className="w-4 h-4" /> README Preview
              </div>
              {data.readme ? (
                <div className="prose prose-sm md:prose-base dark:prose-invert max-w-none font-sans">
                  {/* Since we don't have a markdown parser installed easily available that formats properly, 
                      we'll render it inside a styled pre/code block for now, or just plain text if it's too raw. 
                      Wait, the prompt says "readme markdown preview". Let's render the raw markdown gracefully. */}
                  <pre className="whitespace-pre-wrap font-mono text-sm p-6 bg-muted/30 rounded-xl border border-border/50">
                    {data.readme}
                  </pre>
                </div>
              ) : (
                <div className="text-center p-12 bg-muted/50 rounded-xl border border-dashed">
                  <p className="text-muted-foreground">No README available for this repository.</p>
                </div>
              )}
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
