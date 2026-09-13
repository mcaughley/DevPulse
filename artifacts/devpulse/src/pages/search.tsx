import React, { useState, useEffect, useRef } from "react";
import { Layout } from "@/components/layout";
import { Search, Sparkles, X, History, Filter, ArrowRight, Github, Gitlab, Package, Database, HelpCircle, Code2, AlertCircle } from "lucide-react";
import { 
  useFederatedSearch, 
  useAiAssist, 
  useAiSummarize, 
  useListRecentSearches,
  useClearRecentSearches,
  getFederatedSearchQueryKey,
  useSearchCode,
  getSearchCodeQueryKey,
  type CodeMatch,
} from "@workspace/api-client-react";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import RepoDetailsModal from "@/components/repo-details-modal";
import { SiGithub, SiGitlab, SiNpm, SiStackoverflow, SiHuggingface } from "react-icons/si";

type SourceType = "github" | "gitlab" | "stackoverflow" | "npm" | "huggingface" | "code";

const SOURCE_ICONS: Record<SourceType, React.ElementType> = {
  github: SiGithub,
  gitlab: SiGitlab,
  stackoverflow: SiStackoverflow,
  npm: SiNpm,
  huggingface: SiHuggingface,
  code: Code2
};

const SOURCE_LABELS: Record<SourceType, string> = {
  github: "GitHub Repos",
  gitlab: "GitLab",
  stackoverflow: "Stack Overflow",
  npm: "npm Packages",
  huggingface: "Hugging Face",
  code: "Code Search"
};

const CODE_LANGUAGES: Array<{ value: string; label: string }> = [
  { value: "javascript", label: "JavaScript" },
  { value: "typescript", label: "TypeScript" },
  { value: "python", label: "Python" },
  { value: "java", label: "Java" },
  { value: "go", label: "Go" },
  { value: "rust", label: "Rust" },
  { value: "c", label: "C" },
  { value: "cpp", label: "C++" },
  { value: "csharp", label: "C#" },
  { value: "php", label: "PHP" },
  { value: "ruby", label: "Ruby" },
  { value: "swift", label: "Swift" },
  { value: "kotlin", label: "Kotlin" },
  { value: "scala", label: "Scala" },
  { value: "shell", label: "Shell" },
  { value: "html", label: "HTML" },
  { value: "css", label: "CSS" },
];

const ALL_SOURCES: SourceType[] = ["github", "gitlab", "stackoverflow", "npm", "huggingface", "code"];
const STORAGE_KEY = "devpulse.searchSettings";

function loadInitialSettings(): { sources: SourceType[]; language: string; query: string } {
  const defaults = { sources: ALL_SOURCES, language: "", query: "" };
  if (typeof window === "undefined") return defaults;

  let sources: SourceType[] | null = null;
  let language: string | null = null;
  let query = "";

  // URL params take priority (shareable links)
  try {
    const params = new URLSearchParams(window.location.search);
    const q = params.get("q");
    if (q) query = q;
    const src = params.get("sources");
    if (src !== null) {
      const parsed = src.split(",").filter((s): s is SourceType => ALL_SOURCES.includes(s as SourceType));
      sources = parsed;
    }
    const lang = params.get("lang");
    if (lang !== null) language = lang;
  } catch { /* ignore malformed URL */ }

  // Fall back to localStorage
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const saved = JSON.parse(raw);
      if (sources === null && Array.isArray(saved.sources)) {
        sources = saved.sources.filter((s: string): s is SourceType => ALL_SOURCES.includes(s as SourceType));
      }
      if (language === null && typeof saved.language === "string") {
        language = saved.language;
      }
      if (!query && typeof saved.query === "string") {
        query = saved.query;
      }
    }
  } catch { /* ignore corrupted storage */ }

  return {
    sources: sources ?? defaults.sources,
    language: language ?? defaults.language,
    query,
  };
}

export default function SearchPage() {
  const [initial] = useState(loadInitialSettings);
  const [inputValue, setInputValue] = useState(initial.query);
  const [activeQuery, setActiveQuery] = useState(initial.query);
  const [activeSources, setActiveSources] = useState<SourceType[]>(initial.sources);
  const [selectedRepo, setSelectedRepo] = useState<{ source: "github" | "gitlab", fullName: string } | null>(null);
  const [codeLanguage, setCodeLanguage] = useState<string>(initial.language);

  // Persist settings to localStorage and reflect them in the URL (shareable)
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ sources: activeSources, language: codeLanguage, query: activeQuery }));
    } catch { /* storage unavailable */ }
    try {
      const params = new URLSearchParams(window.location.search);
      if (activeQuery) params.set("q", activeQuery); else params.delete("q");
      if (activeSources.length !== ALL_SOURCES.length) params.set("sources", activeSources.join(",")); else params.delete("sources");
      if (codeLanguage) params.set("lang", codeLanguage); else params.delete("lang");
      const qs = params.toString();
      const newUrl = `${window.location.pathname}${qs ? `?${qs}` : ""}${window.location.hash}`;
      window.history.replaceState(null, "", newUrl);
    } catch { /* ignore */ }
  }, [activeQuery, activeSources, codeLanguage]);
  
  const { data: recentSearches, refetch: refetchRecent } = useListRecentSearches();
  const clearRecent = useClearRecentSearches();

  const handleSearch = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (inputValue.trim()) {
      setActiveQuery(inputValue.trim());
      refetchRecent();
    }
  };

  const searchParams = { 
    q: activeQuery, 
    sources: activeSources.filter(s => s !== 'code').join(","),
    ...(codeLanguage ? { language: codeLanguage } : {})
  };
  const { data: searchResults, isLoading: isSearching, error: searchError } = useFederatedSearch(
    searchParams,
    { query: { enabled: !!activeQuery, queryKey: getFederatedSearchQueryKey(searchParams) } }
  );

  const codeSearchParams = { q: activeQuery, ...(codeLanguage ? { language: codeLanguage } : {}) };
  const { data: codeResults, isLoading: isCodeSearching } = useSearchCode(
    codeSearchParams,
    { query: { enabled: !!activeQuery && activeSources.includes("code"), queryKey: getSearchCodeQueryKey(codeSearchParams) } }
  );

  const assistMutation = useAiAssist();
  const summarizeMutation = useAiSummarize();

  // AI Assist Refinement
  const handleAiAssist = () => {
    if (!inputValue.trim()) return;
    assistMutation.mutate({ data: { query: inputValue } }, {
      onSuccess: (res) => {
        setInputValue(res.refinedQuery);
        setActiveQuery(res.refinedQuery);
      }
    });
  };

  // Trigger Summary when results arrive
  useEffect(() => {
    if (searchResults?.groups && searchResults.groups.length > 0) {
      const topItems = searchResults.groups.flatMap(g => g.items).slice(0, 10);
      summarizeMutation.mutate({ data: { query: activeQuery, items: topItems } });
    }
  }, [searchResults?.groups]);

  const toggleSource = (source: SourceType) => {
    setActiveSources(prev => 
      prev.includes(source) ? prev.filter(s => s !== source) : [...prev, source]
    );
  };

  const isInitialState = !activeQuery && !isSearching;

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8 max-w-6xl">
        <motion.div 
          layout
          className={cn(
            "flex flex-col mx-auto transition-all duration-500 ease-in-out",
            isInitialState ? "mt-[15vh] max-w-3xl" : "mt-0 max-w-full"
          )}
        >
          {isInitialState && (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-center mb-10"
            >
              <h1 className="text-5xl md:text-6xl font-display font-extrabold mb-4 bg-clip-text text-transparent bg-gradient-to-r from-primary to-accent">
                Sweep the coding world.
              </h1>
              <p className="text-xl text-muted-foreground font-medium">
                One query searches GitHub, GitLab, Stack Overflow, npm, and Hugging Face.
              </p>
            </motion.div>
          )}

          <div className="relative group flex flex-col gap-3">
            <form onSubmit={handleSearch} className="relative z-10 flex items-center">
              <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none">
                <Search className={cn("w-6 h-6 transition-colors", isSearching ? "text-primary animate-pulse" : "text-muted-foreground group-focus-within:text-primary")} />
              </div>
              <input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="Search repos, packages, answers, models..."
                className="w-full bg-card border-2 border-input focus:border-primary focus:ring-4 focus:ring-primary/20 text-foreground rounded-2xl pl-14 pr-32 py-5 text-lg shadow-sm transition-all outline-none"
              />
              <div className="absolute inset-y-0 right-2 flex items-center gap-2">
                {inputValue && (
                  <button
                    type="button"
                    onClick={() => setInputValue("")}
                    className="p-2 text-muted-foreground hover:text-foreground rounded-full hover:bg-muted transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleAiAssist}
                  disabled={!inputValue.trim() || assistMutation.isPending}
                  className="bg-primary/10 text-primary hover:bg-primary/20 disabled:opacity-50 disabled:cursor-not-allowed px-3 py-2 rounded-xl flex items-center gap-2 font-semibold text-sm transition-colors"
                >
                  <Sparkles className={cn("w-4 h-4", assistMutation.isPending && "animate-spin")} />
                  <span className="hidden sm:inline">AI Assist</span>
                </button>
              </div>
            </form>

            <AnimatePresence>
              {assistMutation.data && activeQuery === assistMutation.data.refinedQuery && (
                <motion.div 
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="bg-primary/5 border border-primary/20 rounded-xl p-4 text-sm flex gap-3 items-start"
                >
                  <Sparkles className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-primary block mb-1">Query Refined</strong>
                    <p className="text-muted-foreground leading-relaxed">{assistMutation.data.explanation}</p>
                    <div className="flex flex-wrap gap-2 mt-3">
                      {assistMutation.data.keywords.map(kw => (
                        <span key={kw} className="bg-primary/10 text-primary px-2 py-1 rounded-md text-xs font-mono">{kw}</span>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {!isInitialState && (
              <div className="flex flex-wrap items-center gap-2 mt-2">
                <span className="text-sm font-medium text-muted-foreground flex items-center gap-2 mr-2">
                  <Filter className="w-4 h-4" /> Sources:
                </span>
                {(["github", "gitlab", "stackoverflow", "npm", "huggingface", "code"] as SourceType[]).map((source) => {
                  const Icon = SOURCE_ICONS[source];
                  const isActive = activeSources.includes(source);
                  return (
                    <button
                      key={source}
                      onClick={() => toggleSource(source)}
                      className={cn(
                        "flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-sm font-medium transition-all",
                        isActive 
                          ? "bg-foreground text-background border-foreground shadow-sm" 
                          : "bg-card text-muted-foreground hover:bg-muted"
                      )}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {SOURCE_LABELS[source]}
                    </button>
                  );
                })}
                <div className="flex items-center gap-2 ml-2 pl-3 border-l">
                  <span className="text-sm font-medium text-muted-foreground flex items-center gap-1.5">
                    <Code2 className="w-4 h-4" /> Language:
                  </span>
                  <select
                    value={codeLanguage}
                    onChange={(e) => setCodeLanguage(e.target.value)}
                    className="bg-card border rounded-full px-3 py-1.5 text-sm font-medium text-foreground hover:bg-muted transition-colors outline-none focus:ring-2 focus:ring-primary/30 cursor-pointer"
                    aria-label="Filter search results by programming language"
                  >
                    <option value="">All languages</option>
                    {CODE_LANGUAGES.map((lang) => (
                      <option key={lang.value} value={lang.value}>{lang.label}</option>
                    ))}
                  </select>
                </div>
              </div>
            )}
          </div>

          {isInitialState && recentSearches && recentSearches.length > 0 && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="mt-12"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold tracking-wider text-muted-foreground uppercase flex items-center gap-2">
                  <History className="w-4 h-4" /> Recent Searches
                </h3>
                <button 
                  onClick={() => { clearRecent.mutate(); refetchRecent(); }}
                  className="text-xs text-muted-foreground hover:text-destructive transition-colors"
                >
                  Clear All
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {recentSearches.slice(0, 8).map(search => (
                  <button
                    key={search.id}
                    onClick={() => {
                      setInputValue(search.query);
                      setActiveQuery(search.query);
                    }}
                    className="flex items-center gap-2 bg-card border hover:border-primary/50 hover:bg-primary/5 px-4 py-2 rounded-xl text-sm font-medium transition-all group"
                  >
                    <Search className="w-3.5 h-3.5 text-muted-foreground group-hover:text-primary transition-colors" />
                    {search.query}
                  </button>
                ))}
              </div>
            </motion.div>
          )}
        </motion.div>

        {/* Results Area */}
        {activeQuery && (
          <div className="mt-8">
            <AnimatePresence>
              {summarizeMutation.data && !isSearching && (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mb-8 bg-card border-2 border-primary/20 shadow-sm rounded-2xl p-6 relative overflow-hidden"
                >
                  <div className="absolute top-0 right-0 p-3 opacity-10">
                    <Sparkles className="w-24 h-24 text-primary" />
                  </div>
                  <h3 className="text-primary font-bold flex items-center gap-2 mb-3">
                    <Sparkles className="w-5 h-5" /> AI Summary
                  </h3>
                  <p className="text-foreground leading-relaxed md:text-lg relative z-10 max-w-4xl">
                    {summarizeMutation.data.summary}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>

            {isSearching && (
              <div className="py-20 flex flex-col items-center justify-center text-muted-foreground space-y-4">
                <div className="w-12 h-12 border-4 border-primary/20 border-t-primary rounded-full animate-spin"></div>
                <p className="font-mono text-sm animate-pulse">Querying federated sources...</p>
              </div>
            )}

            {searchError && (
              <div className="p-6 bg-destructive/10 text-destructive border border-destructive/20 rounded-xl flex items-center gap-3">
                <AlertCircle className="w-5 h-5" />
                <p className="font-medium">Failed to execute search. Please try again.</p>
              </div>
            )}

            {!isSearching && searchResults?.groups && (
              <div className="space-y-12">
                {searchResults.groups
                  .filter(g => activeSources.includes(g.source as SourceType))
                  .map((group) => (
                  <div key={group.source} className="space-y-4">
                    <div className="flex items-center gap-3 pb-2 border-b">
                      {React.createElement(SOURCE_ICONS[group.source as SourceType] || Package, { className: "w-6 h-6 text-foreground" })}
                      <h2 className="text-2xl font-display font-bold">{SOURCE_LABELS[group.source as SourceType]}</h2>
                      <span className="bg-muted px-2.5 py-0.5 rounded-full text-xs font-bold text-muted-foreground">
                        {group.totalCount} results
                      </span>
                      {group.error && (
                         <span className="ml-auto flex items-center gap-1 text-xs text-destructive bg-destructive/10 px-2 py-1 rounded">
                           <AlertCircle className="w-3 h-3" /> Source returned partial error
                         </span>
                      )}
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {group.items.map((item, idx) => (
                        <ResultCard 
                          key={item.id} 
                          item={item} 
                          index={idx}
                          onOpenRepo={() => {
                            if (item.source === 'github' || item.source === 'gitlab') {
                              setSelectedRepo({ source: item.source, fullName: item.title });
                            } else {
                              window.open(item.url, '_blank');
                            }
                          }}
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Code Search Results */}
            {activeSources.includes("code") && (isCodeSearching || codeResults) && (
              <div className="mt-12 space-y-4">
                <div className="flex items-center gap-3 pb-2 border-b">
                  <Code2 className="w-6 h-6 text-foreground" />
                  <h2 className="text-2xl font-display font-bold">Code Search</h2>
                  {codeResults && !codeResults.authRequired && (
                    <span className="bg-muted px-2.5 py-0.5 rounded-full text-xs font-bold text-muted-foreground">
                      {codeResults.totalCount.toLocaleString()} results
                    </span>
                  )}
                  <span className="flex items-center gap-1 text-xs text-green-600 bg-green-500/10 px-2 py-1 rounded ml-2">
                    <SiGithub className="w-3 h-3" /> GitHub Connected
                  </span>
                </div>

                {isCodeSearching && (
                  <div className="py-8 flex items-center justify-center text-muted-foreground gap-3">
                    <div className="w-5 h-5 border-2 border-primary/20 border-t-primary rounded-full animate-spin" />
                    <span className="text-sm font-mono animate-pulse">Searching code...</span>
                  </div>
                )}

                {codeResults?.authRequired && (
                  <div className="flex flex-col items-center justify-center py-14 text-center gap-4 bg-card border rounded-2xl">
                    <SiGithub className="w-12 h-12 text-muted-foreground/40" />
                    <div>
                      <p className="font-semibold text-foreground">GitHub connection pending</p>
                      <p className="text-sm text-muted-foreground mt-1">Token is being provisioned — try again in a moment.</p>
                    </div>
                  </div>
                )}

                {codeResults?.error && (
                  <div className="p-4 bg-destructive/10 text-destructive border border-destructive/20 rounded-xl flex items-center gap-3 text-sm">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    {codeResults.error}
                  </div>
                )}

                {!isCodeSearching && codeResults && !codeResults.authRequired && codeResults.items.length === 0 && (
                  <p className="text-center text-muted-foreground py-10 text-sm">No code files matched this query.</p>
                )}

                {!isCodeSearching && codeResults && !codeResults.authRequired && codeResults.items.length > 0 && (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {codeResults.items.map((match, idx) => (
                      <CodeMatchCard key={match.id} match={match} index={idx} />
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      <RepoDetailsModal 
        repo={selectedRepo} 
        onClose={() => setSelectedRepo(null)} 
      />
    </Layout>
  );
}

function ResultCard({ item, index, onOpenRepo }: { item: any, index: number, onOpenRepo: () => void }) {
  const Icon = SOURCE_ICONS[item.source as SourceType] || Package;
  
  return (
    <motion.button
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      onClick={onOpenRepo}
      className="text-left bg-card hover:bg-muted/30 border border-card-border hover:border-primary/40 p-5 rounded-2xl transition-all hover:shadow-md group flex flex-col h-full"
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2 text-muted-foreground mb-1">
          <Icon className="w-4 h-4" />
          <span className="text-xs font-bold uppercase tracking-wider">{item.kind}</span>
        </div>
        {item.language && (
          <span className="text-[10px] font-mono bg-secondary text-secondary-foreground px-2 py-1 rounded-md">
            {item.language}
          </span>
        )}
      </div>
      
      <h3 className="font-bold text-lg mb-2 text-foreground group-hover:text-primary transition-colors line-clamp-1 break-all">
        {item.title}
      </h3>
      
      {item.description && (
        <p className="text-sm text-muted-foreground line-clamp-2 mb-4 flex-1">
          {item.description}
        </p>
      )}

      <div className="mt-auto pt-4 flex flex-wrap items-center gap-3 text-xs font-medium text-muted-foreground border-t border-card-border/50">
        {item.stars != null && (
          <span className="flex items-center gap-1">
            <span className="text-yellow-500">★</span> {item.stars.toLocaleString()}
          </span>
        )}
        {item.downloads != null && (
          <span className="flex items-center gap-1">
            <Database className="w-3.5 h-3.5" /> {item.downloads.toLocaleString()}/wk
          </span>
        )}
        {item.isAnswered && (
          <span className="text-green-600 flex items-center gap-1 bg-green-500/10 px-1.5 py-0.5 rounded">
             ✓ Answered
          </span>
        )}
        <div className="ml-auto text-primary opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1">
          View <ArrowRight className="w-3 h-3" />
        </div>
      </div>
    </motion.button>
  );
}

function CodeMatchCard({ match, index }: { match: CodeMatch; index: number }) {
  return (
    <motion.a
      href={match.htmlUrl}
      target="_blank"
      rel="noopener noreferrer"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.04 }}
      className="flex flex-col bg-card hover:bg-muted/30 border border-card-border hover:border-primary/40 rounded-2xl p-5 transition-all hover:shadow-md group"
    >
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex items-center gap-2 min-w-0">
          <SiGithub className="w-4 h-4 shrink-0 text-muted-foreground" />
          <span className="text-xs font-bold text-muted-foreground truncate">{match.repoFullName}</span>
        </div>
        {match.language && (
          <span className="text-[10px] font-mono bg-secondary text-secondary-foreground px-2 py-1 rounded-md shrink-0">
            {match.language}
          </span>
        )}
      </div>

      <p className="font-semibold text-sm text-foreground group-hover:text-primary transition-colors truncate mb-1">
        {match.path}
      </p>

      {match.snippet && (
        <pre className="mt-2 text-xs font-mono bg-muted/60 border border-border rounded-lg p-3 overflow-x-auto whitespace-pre-wrap break-all leading-relaxed text-muted-foreground line-clamp-5">
          {match.snippet}
        </pre>
      )}

      <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
        <span className="truncate">{match.fileName}</span>
        <span className="ml-2 text-primary opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 shrink-0">
          View <ArrowRight className="w-3 h-3" />
        </span>
      </div>
    </motion.a>
  );
}
