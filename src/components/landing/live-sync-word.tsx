"use client";

import { useEffect, useState } from "react";
import { presencePalette, presenceTextColor } from "@/domain/colors";

interface CollaboratorWord {
  word: string;
  author: string;
  color: string;
}

const SEQUENCE: CollaboratorWord[] = [
  { word: "sync", author: "Amara", color: presencePalette[0] },
  { word: "flow", author: "Chidi", color: presencePalette[2] },
  { word: "tune", author: "Tobi", color: presencePalette[5] },
];

type Phase = "typing" | "hold" | "select" | "clear";

export function LiveSyncWord() {
  const [index, setIndex] = useState(0);
  const [text, setText] = useState(SEQUENCE[0]!.word);
  const [phase, setPhase] = useState<Phase>("hold");
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      setReduced(mq.matches);
      if (mq.matches) {
        setIndex(0);
        setText(SEQUENCE[0]!.word);
        setPhase("hold");
      }
    };
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (reduced) return;

    const current = SEQUENCE[index]!;
    let timer: ReturnType<typeof setTimeout>;

    if (phase === "hold") {
      timer = setTimeout(() => setPhase("select"), 1900);
    } else if (phase === "select") {
      timer = setTimeout(() => setPhase("clear"), 420);
    } else if (phase === "clear") {
      timer = setTimeout(() => {
        setIndex((prev) => (prev + 1) % SEQUENCE.length);
        setText("");
        setPhase("typing");
      }, 150);
    } else {
      if (text.length < current.word.length) {
        // Natural slightly varied typing cadence
        const delay = 75 + ((text.length * 29) % 45);
        timer = setTimeout(() => {
          setText(current.word.slice(0, text.length + 1));
        }, delay);
      } else {
        timer = setTimeout(() => setPhase("hold"), 120);
      }
    }

    return () => clearTimeout(timer);
  }, [phase, text, index, reduced]);

  const current = SEQUENCE[index]!;
  const isSelected = phase === "select" || phase === "clear";
  const textColor = presenceTextColor(current.color);

  return (
    <span className="relative inline-flex items-baseline justify-start">
      <span
        className="relative inline-flex items-baseline rounded-xl px-2 py-0.5 transition-[background-color] duration-200 sm:px-3"
        style={{
          backgroundColor: isSelected
            ? `${current.color}36`
            : `${current.color}18`,
        }}
      >
        <span className="relative inline-flex items-baseline text-foreground">
          {/* Reserve exact height when text is briefly cleared */}
          <span className="invisible select-none" aria-hidden="true">
            {text.length === 0 ? "i" : ""}
          </span>
          <span>{text}</span>

          {/* Caret + collaborator tag hugging the live insertion point */}
          <span
            aria-hidden="true"
            className="relative ml-px inline-block h-[0.9em] w-0.5 translate-y-[0.06em] rounded-full transition-colors duration-200"
            style={{ backgroundColor: current.color }}
          >
            <span
              className={
                phase === "typing"
                  ? "hidden"
                  : "landing-cursor-caret absolute inset-0 rounded-full"
              }
              style={{ backgroundColor: current.color }}
            />
            <span
              key={current.author}
              className="landing-author-pop pointer-events-none absolute -bottom-6 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-medium leading-none tracking-normal sm:-bottom-7"
              style={{
                backgroundColor: current.color,
                color: textColor,
              }}
            >
              {current.author}
            </span>
          </span>
        </span>
      </span>
      <span className="sr-only">sync</span>
    </span>
  );
}
