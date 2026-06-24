"use client";

import React, { useState, useRef } from "react";

interface ApiResponse {
  approved: boolean;
  reason: string;
}

type BannerType = "success" | "error" | "info" | null;

interface GuestbookProps {
  playerName: string;
  hydrated: boolean;
  onCommentApproved: (author: string, message: string) => void;
}

export default function Guestbook({ playerName, hydrated, onCommentApproved }: GuestbookProps) {
  const [comment, setComment] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [banner, setBanner] = useState<{ type: BannerType; message: string }>({
    type: null,
    message: "",
  });
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const trimmed = comment.trim();
    if (!trimmed) {
      setBanner({ type: "error", message: "Please write something before submitting." });
      return;
    }

    if (trimmed.length < 3) {
      setBanner({ type: "error", message: "Comment is too short. Write at least 3 characters." });
      return;
    }

    setIsSubmitting(true);
    setBanner({ type: "info", message: "Moderator agent is analyzing your comment..." });

    try {
      const res = await fetch("/api/comment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          author: playerName,
          message: trimmed,
        }),
      });

      const data: ApiResponse = await res.json();

      if (res.ok && data.approved) {
        setBanner({
          type: "success",
          message: `✅ Comment approved and logged! "${data.reason}"`,
        });
        onCommentApproved(playerName, trimmed);
        setComment("");
        // Auto-dismiss success banner after 5 seconds
        setTimeout(() => {
          setBanner((prev) => (prev.type === "success" ? { type: null, message: "" } : prev));
        }, 5000);
      } else {
        setBanner({
          type: "error",
          message: `❌ Comment rejected: ${data.reason}`,
        });
      }
    } catch {
      setBanner({
        type: "error",
        message: "Network error. Could not reach the moderation service.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const bannerStyles: Record<string, string> = {
    success: "banner-win",
    error: "banner-lose",
    info: "banner-info",
  };

  // SSR placeholder
  if (!hydrated) {
    return (
      <div className="card-glass p-6 min-h-[280px] flex items-center justify-center">
        <div className="spinner" />
      </div>
    );
  }

  return (
    <div className="card-glass p-6 flex flex-col gap-5">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-pink-600 flex items-center justify-center text-lg">
          💬
        </div>
        <div>
          <h2 className="text-lg font-semibold text-foreground">Guestbook</h2>
          <p className="text-xs text-muted">AI-moderated comments</p>
        </div>
      </div>

      {/* Author Badge */}
      <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-surface border border-subtle">
        <div className="w-6 h-6 rounded-full bg-gradient-to-br from-indigo-400 to-purple-500 flex items-center justify-center text-[10px] font-bold">
          {playerName.charAt(0).toUpperCase()}
        </div>
        <span className="text-sm text-secondary">
          Posting as <span className="font-semibold text-indigo-300">{playerName}</span>
        </span>
      </div>

      {/* Banner */}
      {banner.type && (
        <div className={`${bannerStyles[banner.type]} rounded-xl px-4 py-3 text-sm font-medium fade-in-up`}>
          {banner.type === "info" ? (
            <span className="flex items-center gap-2">
              <span className="spinner" />
              <span className="shimmer-text">{banner.message}</span>
            </span>
          ) : (
            banner.message
          )}
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <textarea
          ref={textareaRef}
          className="textarea-styled"
          placeholder="Share your thoughts, feedback, or a shoutout..."
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          disabled={isSubmitting}
          maxLength={500}
        />

        <div className="flex items-center justify-between">
          <span className="text-xs text-muted">
            {comment.length}/500 characters
          </span>
          <button
            type="submit"
            className="btn-primary flex items-center gap-2"
            disabled={isSubmitting || !comment.trim()}
          >
            {isSubmitting ? (
              <>
                <span className="spinner" />
                Analyzing...
              </>
            ) : (
              <>
                <span>📤</span>
                Submit Comment
              </>
            )}
          </button>
        </div>
      </form>

      {/* Footer Note */}
      <div className="text-center">
        <p className="text-[11px] text-dimmed">
          Comments are reviewed by AI before publishing.
        </p>
      </div>
    </div>
  );
}
