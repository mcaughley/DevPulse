import React, { useState, useEffect } from "react";
import { Layout } from "@/components/layout";
import { 
  useGetNicheReport, 
  useRefreshNicheReport,
  getGetNicheReportQueryKey 
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Progress } from "@/components/ui/progress";
import { Target, RefreshCw, Info, Cpu, Briefcase, Terminal, Copy, CheckCircle, FileDown, ClipboardCopy } from "lucide-react";
import { buildNicheMarkdown, exportNichePdf } from "@/lib/niche-export";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

function PromptCard({ prompt }: { prompt: string }) {
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);
  
  const onCopy = () => {
    navigator.clipboard.writeText(prompt);
    setCopied(true);
    toast({ title: "Copied to clipboard", description: "Prompt ready to paste." });
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="group relative bg-muted/40 hover:bg-muted/60 border border-border/50 rounded-lg p-3 pr-10 transition-colors">
      <p className="text-xs font-mono text-muted-foreground whitespace-pre-wrap leading-relaxed">
        {prompt}
      </p>
      <button 
        onClick={onCopy} 
        className="absolute top-2 right-2 p-1.5 bg-background border rounded-md text-muted-foreground hover:text-foreground shadow-sm transition-opacity opacity-0 group-hover:opacity-100"
        title="Copy prompt"
      >
        {copied ? <CheckCircle className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5" />}
      </button>
    </div>
  );
}

function NicheCard({ niche, index, generatedAt }: { niche: any, index: number, generatedAt?: string }) {
  const { toast } = useToast();
  const [mdCopied, setMdCopied] = useState(false);

  const onExportPdf = () => {
    try {
      exportNichePdf(niche, generatedAt);
      toast({ title: "One-pager exported", description: `Niche #${niche.rank} PDF downloaded.` });
    } catch (err) {
      toast({ title: "Export failed", variant: "destructive", description: "Could not generate the PDF." });
    }
  };

  const onCopyMarkdown = () => {
    navigator.clipboard.writeText(buildNicheMarkdown(niche, generatedAt));
    setMdCopied(true);
    toast({ title: "Copied as Markdown", description: "Niche one-pager ready to paste." });
    setTimeout(() => setMdCopied(false), 2000);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index * 0.05, 0.5) }}
      className="flex flex-col lg:flex-row gap-6 p-6 border-2 border-border/50 rounded-2xl bg-card hover:border-primary/30 transition-colors shadow-sm"
    >
      <div className="lg:w-48 shrink-0 border-b lg:border-b-0 lg:border-r border-border pb-4 lg:pb-0 lg:pr-6">
        <div className="text-6xl font-display font-black text-muted-foreground/30 tracking-tighter mb-3 leading-none">
          {niche.rank.toString().padStart(2, '0')}
        </div>
        <div className="bg-primary/10 text-primary px-3 py-1.5 rounded-md text-xs font-bold uppercase tracking-wider inline-block">
          {niche.category}
        </div>
      </div>

      <div className="flex-1 space-y-6">
        <div>
          <div className="flex items-start justify-between gap-3 mb-2">
            <h3 className="text-2xl font-bold font-display">{niche.name}</h3>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={onCopyMarkdown}
                title="Copy as Markdown"
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border bg-background text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors shadow-sm"
              >
                {mdCopied ? <CheckCircle className="w-3.5 h-3.5 text-green-500" /> : <ClipboardCopy className="w-3.5 h-3.5" />}
                <span className="hidden sm:inline">Markdown</span>
              </button>
              <button
                onClick={onExportPdf}
                title="Export as PDF one-pager"
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-primary/30 bg-primary/10 text-xs font-bold text-primary hover:bg-primary/20 transition-colors shadow-sm"
              >
                <FileDown className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Export PDF</span>
              </button>
            </div>
          </div>
          <p className="text-foreground leading-relaxed md:text-lg">{niche.thesis}</p>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 bg-muted/20 p-5 rounded-xl border border-border/50">
          <div className="space-y-6">
            <div>
              <h4 className="flex items-center gap-2 text-sm font-bold text-muted-foreground uppercase tracking-wider mb-2">
                <Cpu className="w-4 h-4 text-primary" /> Why AI?
              </h4>
              <p className="text-sm text-foreground/90 leading-relaxed">{niche.aiCase}</p>
            </div>
            
            <div>
              <h4 className="flex items-center gap-2 text-sm font-bold text-muted-foreground uppercase tracking-wider mb-2">
                <Briefcase className="w-4 h-4 text-primary" /> Strategy
              </h4>
              <div className="space-y-3">
                <div>
                  <span className="text-xs text-muted-foreground block mb-0.5">Business Model</span>
                  <span className="text-sm font-medium">{niche.businessModel}</span>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground block mb-0.5">Agent Type</span>
                  <span className="text-sm font-medium">{niche.agentType}</span>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground block mb-0.5">Platforms</span>
                  <div className="flex flex-wrap gap-1.5 mt-1">
                    {niche.platforms.map((p: string) => (
                      <span key={p} className="bg-background border px-2 py-0.5 rounded text-xs font-mono">{p}</span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-6 xl:border-l border-border xl:pl-6">
            <div>
              <h4 className="flex items-center gap-2 text-sm font-bold text-muted-foreground uppercase tracking-wider mb-2">
                <Target className="w-4 h-4 text-primary" /> Competition
              </h4>
              <div className="bg-background border rounded-xl p-4">
                <div className="text-xs font-mono text-muted-foreground mb-2">Keyword: "{niche.keyword}"</div>
                {niche.competitionRepoCount === null ? (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground font-mono">
                    <RefreshCw className="w-4 h-4 animate-spin text-primary" /> Scanning GitHub...
                  </div>
                ) : (
                  <div className="flex items-center gap-3">
                    <div className="text-3xl font-mono font-bold text-foreground">
                      {niche.competitionRepoCount.toLocaleString()}
                    </div>
                    <div className={cn(
                      "px-3 py-1 rounded-md text-xs font-bold uppercase tracking-wider",
                      niche.competitionLabel === 'low' ? 'bg-green-500/10 text-green-600 border border-green-500/20' :
                      niche.competitionLabel === 'moderate' ? 'bg-yellow-500/10 text-yellow-600 border border-yellow-500/20' :
                      'bg-destructive/10 text-destructive border border-destructive/20'
                    )}>
                      {niche.competitionLabel}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div>
              <h4 className="flex items-center gap-2 text-sm font-bold text-muted-foreground uppercase tracking-wider mb-2">
                <Terminal className="w-4 h-4 text-primary" /> Starter Prompts
              </h4>
              <div className="space-y-2">
                {niche.starterPrompts.map((prompt: string, i: number) => (
                  <PromptCard key={i} prompt={prompt} />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

export default function NichesPage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [intervalMs, setIntervalMs] = useState<number | false>(false);

  const { data, error, isError, isLoading } = useGetNicheReport({
    query: {
      retry: false,
      refetchInterval: intervalMs,
      queryKey: getGetNicheReportQueryKey()
    }
  });

  const refreshMutation = useRefreshNicheReport();

  useEffect(() => {
    // A 503 error means the report is currently generating.
    if (isError) {
      setIntervalMs(5000);
    } else if (data && data.scannedCount < data.totalCount) {
      setIntervalMs(8000);
    } else {
      setIntervalMs(false);
    }
  }, [isError, data]);

  const handleRegenerate = () => {
    refreshMutation.mutate(undefined as any, {
      onSuccess: () => {
        toast({ title: "Regeneration started", description: "The AI is synthesizing a new report." });
        queryClient.invalidateQueries({ queryKey: getGetNicheReportQueryKey() });
      },
      onError: () => {
        toast({ title: "Failed to start", variant: "destructive", description: "Could not trigger regeneration." });
      }
    });
  };

  const isGenerating = (isError && !data) || refreshMutation.isPending || isLoading;

  if (isGenerating) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-8 max-w-6xl min-h-[70vh] flex flex-col items-center justify-center text-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="relative w-32 h-32 mb-10"
          >
            <div className="absolute inset-0 border-4 border-primary/20 rounded-full animate-pulse" />
            <div className="absolute inset-0 border-4 border-t-primary border-l-primary rounded-full animate-spin duration-1000" />
            <Target className="absolute inset-0 m-auto w-10 h-10 text-primary animate-pulse" />
          </motion.div>
          <h2 className="text-3xl font-display font-bold mb-4">Synthesizing Market Gaps</h2>
          <p className="text-lg text-muted-foreground max-w-lg mx-auto leading-relaxed">
            AI is scanning GitHub, analyzing competition, and generating a fresh intelligence report of 30 under-served coding niches.
          </p>
          <div className="mt-8 font-mono text-sm text-primary/80 bg-primary/10 px-4 py-2 rounded-full animate-pulse">
            This typically takes about 60 seconds
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8 max-w-5xl">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-6 mb-10">
          <div>
            <h1 className="text-4xl font-display font-extrabold mb-3">Top 30 AI Coding Niches</h1>
            <p className="text-lg text-muted-foreground">
              Evidence-based intelligence report on under-served markets prime for AI integration.
              {data?.generatedAt && (
                <span className="text-sm font-mono mt-2 block">
                  Generated: {new Date(data.generatedAt).toLocaleString()}
                </span>
              )}
            </p>
          </div>
          <button
            onClick={handleRegenerate}
            disabled={refreshMutation.isPending}
            className="shrink-0 bg-secondary text-secondary-foreground hover:bg-secondary/80 px-4 py-2.5 rounded-xl font-medium text-sm flex items-center gap-2 transition-colors border shadow-sm"
          >
            <RefreshCw className={cn("w-4 h-4", refreshMutation.isPending && "animate-spin")} />
            Regenerate Report
          </button>
        </div>

        <div className="bg-secondary/30 text-foreground text-sm p-4 rounded-xl mb-8 flex gap-3 items-start border border-border/50">
          <Info className="w-5 h-5 shrink-0 mt-0.5 text-muted-foreground" />
          <p className="leading-relaxed text-muted-foreground">
            <strong className="text-foreground">Disclaimer:</strong> This intelligence report is generated by AI analyzing GitHub and market trends. Business structures and agent recommendations are practical strategies, not legal or financial advice. Niches are ranked by a combination of market gap size and technical feasibility.
          </p>
        </div>

        {data && data.scannedCount < data.totalCount && (
          <div className="bg-card border-2 border-primary/20 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center gap-5 mb-8 shadow-sm">
            <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
              <RefreshCw className="w-6 h-6 text-primary animate-spin" />
            </div>
            <div className="flex-1">
              <div className="flex flex-col sm:flex-row sm:justify-between text-sm font-bold mb-3 gap-1">
                <span className="text-primary">Live GitHub Competition Scan Active</span>
                <span className="font-mono text-muted-foreground">{data.scannedCount} / {data.totalCount} niches verified</span>
              </div>
              <Progress value={(data.scannedCount / data.totalCount) * 100} className="h-2" />
            </div>
          </div>
        )}

        {data?.niches && (
          <div className="space-y-6">
            {data.niches.map((niche, idx) => (
              <NicheCard key={niche.rank} niche={niche} index={idx} generatedAt={data.generatedAt} />
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
