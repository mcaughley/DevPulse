import React from "react";
import { Layout } from "@/components/layout";
import { 
  useGetTrendsOverview, 
  useGetTrendsCommentary 
} from "@workspace/api-client-react";
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell
} from "recharts";
import { Sparkles, TrendingUp, GitMerge, Star, Hash, Box, Cpu } from "lucide-react";
import { motion } from "framer-motion";
import { SiGithub, SiHuggingface } from "react-icons/si";
import { cn } from "@/lib/utils";

const COLORS = ['hsl(var(--primary))', 'hsl(280, 80%, 60%)', 'hsl(300, 80%, 60%)', 'hsl(320, 80%, 60%)', 'hsl(340, 80%, 60%)', 'hsl(var(--muted-foreground))'];

export default function TrendsPage() {
  const { data: overview, isLoading: overviewLoading } = useGetTrendsOverview();
  const { data: commentary, isLoading: commentaryLoading } = useGetTrendsCommentary();

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        <div className="mb-10">
          <h1 className="text-4xl font-display font-extrabold mb-3">AI Coding Trends</h1>
          <p className="text-lg text-muted-foreground">
            Live telemetry on the models, languages, and tools defining the next era of development.
          </p>
        </div>

        {commentaryLoading ? (
          <div className="h-32 bg-card rounded-2xl border animate-pulse mb-8" />
        ) : commentary ? (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-10 bg-primary/5 border border-primary/20 rounded-2xl p-6 relative overflow-hidden"
          >
            <div className="absolute -right-4 -top-4 opacity-5">
              <Sparkles className="w-48 h-48 text-primary" />
            </div>
            <div className="flex gap-4">
              <div className="shrink-0 mt-1">
                <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center text-primary">
                  <Sparkles className="w-5 h-5" />
                </div>
              </div>
              <div>
                <h3 className="text-sm font-bold tracking-wider uppercase text-primary mb-2">AI Commentary</h3>
                <p className="text-foreground leading-relaxed md:text-lg relative z-10 max-w-4xl">
                  {commentary.commentary}
                </p>
                <div className="mt-4 text-xs font-mono text-muted-foreground">
                  Generated {new Date(commentary.generatedAt).toLocaleString()}
                </div>
              </div>
            </div>
          </motion.div>
        ) : null}

        {overviewLoading ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="h-[400px] bg-card rounded-2xl border animate-pulse" />
            <div className="h-[400px] bg-card rounded-2xl border animate-pulse" />
          </div>
        ) : overview ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            
            {/* Main Charts */}
            <div className="lg:col-span-2 space-y-8">
              
              {/* Activity Chart */}
              <motion.div 
                initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
                className="bg-card border rounded-2xl p-6 shadow-sm"
              >
                <div className="flex items-center gap-2 mb-6">
                  <TrendingUp className="w-5 h-5 text-primary" />
                  <h2 className="text-xl font-bold">New AI Repositories (Monthly)</h2>
                </div>
                <div className="h-[300px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={overview.activity}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                      <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{fill: 'hsl(var(--muted-foreground))', fontSize: 12}} dy={10} />
                      <YAxis axisLine={false} tickLine={false} tick={{fill: 'hsl(var(--muted-foreground))', fontSize: 12}} />
                      <Tooltip 
                        cursor={{fill: 'hsl(var(--muted))'}}
                        contentStyle={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '8px' }}
                      />
                      <Bar dataKey="newRepos" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </motion.div>

              {/* Language Share */}
              <motion.div 
                initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
                className="bg-card border rounded-2xl p-6 shadow-sm"
              >
                <div className="flex items-center gap-2 mb-6">
                  <Hash className="w-5 h-5 text-primary" />
                  <h2 className="text-xl font-bold">Language Share in AI Projects</h2>
                </div>
                <div className="flex flex-col md:flex-row items-center">
                  <div className="h-[250px] w-full md:w-1/2">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={overview.languageShare}
                          cx="50%" cy="50%"
                          innerRadius={60} outerRadius={80}
                          paddingAngle={5}
                          dataKey="percent"
                        >
                          {overview.languageShare.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip 
                          contentStyle={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '8px' }}
                          formatter={(value: number) => [`${value}%`, 'Share']}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="w-full md:w-1/2 space-y-3">
                    {overview.languageShare.map((lang, idx) => (
                      <div key={lang.language} className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[idx % COLORS.length] }} />
                          <span className="font-medium text-foreground">{lang.language}</span>
                        </div>
                        <div className="text-right">
                          <div className="font-mono text-sm">{lang.percent}%</div>
                          <div className="text-xs text-muted-foreground">{lang.count.toLocaleString()} repos</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>
            </div>

            {/* Sidebar Data */}
            <div className="space-y-8">
              
              {/* Top Tools / Models */}
              <motion.div 
                initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }}
                className="bg-card border rounded-2xl p-6 shadow-sm"
              >
                <div className="flex items-center gap-2 mb-6">
                  <Cpu className="w-5 h-5 text-primary" />
                  <h2 className="text-xl font-bold">Top Models & Tools</h2>
                </div>
                <div className="space-y-4">
                  {overview.topTools.map((tool, idx) => (
                    <a 
                      key={tool.name} 
                      href={tool.url}
                      target="_blank"
                      rel="noreferrer"
                      className="block group p-3 rounded-xl hover:bg-muted/50 transition-colors border border-transparent hover:border-border"
                    >
                      <div className="flex items-start justify-between mb-1">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-mono text-muted-foreground">0{idx + 1}</span>
                          <span className="font-bold group-hover:text-primary transition-colors">{tool.name}</span>
                        </div>
                        {tool.source === 'github' ? <SiGithub className="w-4 h-4 text-muted-foreground" /> : <SiHuggingface className="w-4 h-4 text-muted-foreground" />}
                      </div>
                      {tool.description && (
                        <p className="text-xs text-muted-foreground line-clamp-1 mb-2">{tool.description}</p>
                      )}
                      <div className="flex items-center justify-between text-xs font-medium">
                        <span className="bg-secondary px-2 py-0.5 rounded text-secondary-foreground">
                          {tool.metricValue.toLocaleString()} {tool.metricLabel}
                        </span>
                        {tool.language && <span className="font-mono text-muted-foreground">{tool.language}</span>}
                      </div>
                    </a>
                  ))}
                </div>
              </motion.div>

              {/* Trending Repos */}
              <motion.div 
                initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.4 }}
                className="bg-card border rounded-2xl p-6 shadow-sm"
              >
                <div className="flex items-center gap-2 mb-6">
                  <Star className="w-5 h-5 text-primary" />
                  <h2 className="text-xl font-bold">Trending Repos</h2>
                </div>
                <div className="space-y-4">
                  {overview.trendingRepos.map((repo) => (
                    <div key={repo.fullName} className="pb-4 border-b last:border-0 last:pb-0">
                      <a href={repo.url} target="_blank" rel="noreferrer" className="block group">
                        <h3 className="font-bold text-sm mb-1 group-hover:text-primary transition-colors break-all">
                          {repo.fullName}
                        </h3>
                        {repo.description && (
                          <p className="text-xs text-muted-foreground line-clamp-2 mb-2">
                            {repo.description}
                          </p>
                        )}
                        <div className="flex items-center gap-3 text-xs font-medium">
                          <span className="flex items-center gap-1 text-yellow-600 dark:text-yellow-500">
                            ★ {repo.stars.toLocaleString()}
                          </span>
                          {repo.language && (
                            <span className="font-mono text-muted-foreground">
                              {repo.language}
                            </span>
                          )}
                        </div>
                      </a>
                    </div>
                  ))}
                </div>
              </motion.div>

            </div>
          </div>
        ) : null}

      </div>
    </Layout>
  );
}
