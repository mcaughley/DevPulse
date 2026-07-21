import React from "react";
import { Link } from "wouter";
import { Layout } from "@/components/layout";

export default function NotFound() {
  return (
    <Layout>
      <div className="flex-1 flex flex-col items-center justify-center p-8 text-center min-h-[60vh]">
        <div className="w-16 h-16 bg-muted rounded-2xl flex items-center justify-center mb-6">
          <span className="text-2xl font-mono text-muted-foreground">404</span>
        </div>
        <h1 className="text-3xl font-display font-bold mb-2">Page Not Found</h1>
        <p className="text-muted-foreground max-w-md mb-8">
          The code you're looking for doesn't exist or has been moved.
        </p>
        <Link
          href="/"
          className="bg-primary text-primary-foreground px-6 py-2.5 rounded-lg font-medium hover:bg-primary/90 transition-colors"
        >
          Return to Search
        </Link>
      </div>
    </Layout>
  );
}
