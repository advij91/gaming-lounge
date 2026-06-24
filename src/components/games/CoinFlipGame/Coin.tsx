"use client";

import React from "react";

interface CoinProps {
  result: "heads" | "tails" | null;
  flipping: boolean;
}

export default function Coin({ result, flipping }: CoinProps) {
  let coinClass = "coin-inner";
  if (flipping) {
    if (result === "heads") {
      coinClass += " coin-flip-heads";
    } else {
      coinClass += " coin-flip-tails";
    }
  } else if (result === "heads") {
    coinClass += " coin-show-heads";
  } else if (result === "tails") {
    coinClass += " coin-show-tails";
  }

  return (
    <div className="coin-container">
      <div className={coinClass}>
        {/* Heads Face */}
        <div className="coin-face coin-face-heads">
          <div className="coin-content select-none">
            <span className="coin-emoji">👑</span>
            <span className="coin-text">HEADS</span>
          </div>
        </div>

        {/* Tails Face */}
        <div className="coin-face coin-face-tails">
          <div className="coin-content select-none">
            <span className="coin-emoji">🛡️</span>
            <span className="coin-text">TAILS</span>
          </div>
        </div>
      </div>
    </div>
  );
}
