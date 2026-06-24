"use client";

import React from "react";
import type { Comment } from "./Dashboard";

interface CommentsSidebarProps {
  comments: Comment[];
}

function timeAgo(date: Date): string {
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

export default function CommentsSidebar({ comments }: CommentsSidebarProps) {
  return (
    <div className="card-glass p-6 flex flex-col gap-4 h-fit lg:sticky lg:top-24 max-h-[85vh]">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-lg shadow-lg shadow-cyan-500/20">
          💭
        </div>
        <div>
          <h2 className="text-lg font-semibold text-foreground">Recent Comments</h2>
          <p className="text-xs text-muted">
            {comments.length} approved {comments.length === 1 ? "comment" : "comments"}
          </p>
        </div>
      </div>

      {/* Divider */}
      <div className="h-px bg-gradient-to-r from-transparent via-subtle to-transparent" />

      {/* Comments List */}
      <div className="flex-1 overflow-y-auto custom-scroll pr-1 max-h-[600px] flex flex-col gap-3">
        {comments.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 gap-3 text-center">
            <div className="text-4xl opacity-50">💭</div>
            <p className="text-sm text-muted">No comments yet</p>
            <p className="text-xs text-dimmed max-w-[200px]">
              Be the first to leave a message in the guestbook!
            </p>
          </div>
        ) : (
          comments.map((comment) => (
            <div
              key={comment.id}
              className="p-3.5 rounded-xl bg-surface border border-subtle hover:border-indigo-500/50 transition-colors"
            >
              {/* Comment Header */}
              <div className="flex items-center gap-2 mb-2">
                <div className="w-6 h-6 rounded-full bg-gradient-to-br from-indigo-400 to-purple-500 flex items-center justify-center text-[10px] font-bold shrink-0 text-white shadow-sm shadow-indigo-500/10">
                  {comment.author.charAt(0).toUpperCase()}
                </div>
                <span className="text-xs font-semibold text-indigo-300 truncate">
                  {comment.author}
                </span>
                <span className="text-[10px] text-dimmed ml-auto shrink-0">
                  {timeAgo(comment.timestamp)}
                </span>
              </div>

              {/* Comment Body */}
              <p className="text-sm text-secondary leading-relaxed break-words">
                {comment.message}
              </p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
