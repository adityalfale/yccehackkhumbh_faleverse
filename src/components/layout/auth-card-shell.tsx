"use client";

import { MotionConfig, motion } from "framer-motion";
import { AlertTriangle, Microscope } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface AuthCardShellProps {
  title: string;
  description: string;
  supabaseConfigured: boolean;
  children: ReactNode;
  footer?: ReactNode;
}

export function AuthCardShell({
  title,
  description,
  supabaseConfigured,
  children,
  footer,
}: AuthCardShellProps) {
  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-10 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: "easeOut" }}
          className="w-full max-w-md space-y-4"
        >
          <div className="flex items-center justify-center gap-2 text-xs font-mono tracking-widest text-cyan-300/80 uppercase">
            <Microscope className="size-4 text-teal-300" aria-hidden="true" />
            <span>BioScope Access Control</span>
          </div>

          <Card className="border-cyan-400/20">
            <CardHeader>
              <CardTitle className="text-xl text-slate-50">{title}</CardTitle>
              <CardDescription>{description}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {!supabaseConfigured ? (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-amber-400/30 bg-amber-500/10 p-3.5 text-xs leading-relaxed text-amber-100"
                >
                  <AlertTriangle
                    className="mt-0.5 size-4 shrink-0 text-amber-300"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="font-semibold text-amber-200">
                      Supabase environment not configured
                    </p>
                    <p className="mt-1 text-amber-100/85">
                      Set{" "}
                      <code className="font-mono text-[11px]">
                        NEXT_PUBLIC_SUPABASE_URL
                      </code>{" "}
                      and{" "}
                      <code className="font-mono text-[11px]">
                        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
                      </code>{" "}
                      to enable authentication requests.
                    </p>
                  </div>
                </div>
              ) : null}

              {children}
            </CardContent>
          </Card>

          {footer ? (
            <div className="text-center text-xs text-slate-400">{footer}</div>
          ) : (
            <div className="text-center text-xs text-slate-400">
              <Link href="/" className="text-cyan-300 hover:underline">
                Return to BioScope home
              </Link>
            </div>
          )}
        </motion.div>
      </div>
    </MotionConfig>
  );
}
