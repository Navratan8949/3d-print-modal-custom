"use client";

import { useState, useEffect, useRef, useCallback } from "react";

const WHATSAPP_LABEL = "Inquire on WhatsApp";

function WhatsAppBrandIcon({ className = "w-6 h-6" }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M16.004 2.667C8.64 2.667 2.667 8.64 2.667 16.004c0 2.346.613 4.636 1.775 6.652L2.667 29.333l6.839-1.744a13.28 13.28 0 0 0 6.498 1.693h.005c7.362 0 13.324-5.972 13.324-13.333 0-3.562-1.387-6.911-3.904-9.43a13.246 13.246 0 0 0-9.425-3.852Zm7.795 18.887c-.328.921-1.91 1.762-2.642 1.874-.672.102-1.522.144-2.456-.153-.567-.18-1.294-.42-2.228-.824-3.918-1.691-6.476-5.639-6.671-5.899-.196-.26-1.592-2.119-1.592-4.041 0-1.922 1.006-2.866 1.363-3.257.357-.39.779-.488 1.038-.488.26 0 .52.002.747.014.239.012.56-.091.876.669.328.789 1.116 2.724 1.213 2.92.098.195.163.423.033.683-.13.26-.195.423-.39.65-.195.228-.41.509-.585.684-.195.195-.398.406-.171.797.227.39 1.01 1.667 2.169 2.7 1.491 1.33 2.749 1.742 3.139 1.937.39.195.617.163.844-.098.228-.26.975-1.138 1.235-1.529.26-.39.52-.325.877-.195.357.13 2.273 1.072 2.663 1.267.39.195.65.293.747.456.098.163.098.943-.23 1.864Z"
        fill="currentColor"
      />
    </svg>
  );
}

export default function FloatingWhatsApp() {
  const [isOpen, setIsOpen] = useState(false);
  const [typedText, setTypedText] = useState("");
  const intervalRef = useRef(null);
  const timeoutRef = useRef(null);

  const clearTimers = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  const startTyping = useCallback(
    (autoCloseAfter = false) => {
      clearTimers();
      setIsOpen(true);
      setTypedText("");

      let charIndex = 0;
      intervalRef.current = setInterval(() => {
        charIndex += 1;
        setTypedText(WHATSAPP_LABEL.slice(0, charIndex));

        if (charIndex >= WHATSAPP_LABEL.length) {
          clearInterval(intervalRef.current);
          intervalRef.current = null;

          if (autoCloseAfter) {
            timeoutRef.current = setTimeout(() => {
              setIsOpen(false);
              setTypedText("");
            }, 1400);
          }
        }
      }, 45);
    },
    [clearTimers]
  );

  // Initial mount: open in X direction, type "Inquire on WhatsApp", then collapse to icon-only
  useEffect(() => {
    const startTimer = setTimeout(() => {
      startTyping(true);
    }, 550);

    return () => {
      clearTimeout(startTimer);
      clearTimers();
    };
  }, [startTyping, clearTimers]);

  const handleMouseEnter = () => {
    startTyping(false);
  };

  const handleMouseLeave = () => {
    clearTimers();
    setIsOpen(false);
    setTypedText("");
  };

  return (
    <aside
      aria-label="Direct WhatsApp Contact"
      className="fixed bottom-5 right-4 sm:right-5 z-40"
    >
      <a
        href="https://wa.me/916376145171"
        target="_blank"
        rel="noopener noreferrer"
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        className={`flex items-center justify-center bg-[#25D366] hover:bg-[#1ebe5d] text-white rounded-full shadow-[0_10px_28px_rgba(37,211,102,0.38)] hover:shadow-[0_14px_34px_rgba(37,211,102,0.5)] transition-all duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-95 h-12 ${
          isOpen ? "px-4 gap-2.5" : "w-12 px-0 gap-0"
        }`}
        aria-label="Inquire on WhatsApp"
        title="Inquire on WhatsApp"
      >
        <div className="relative shrink-0 flex items-center justify-center">
          <WhatsAppBrandIcon className="w-6 h-6 text-white" />
          <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-white rounded-full opacity-75 animate-ping" />
          <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-100 border border-[#25D366] rounded-full" />
        </div>

        <span
          className={`overflow-hidden whitespace-nowrap text-xs font-bold tracking-wide transition-all duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] flex items-center ${
            isOpen ? "max-w-[190px] opacity-100" : "max-w-0 opacity-0"
          }`}
        >
          <span>{typedText}</span>
          {isOpen && typedText.length < WHATSAPP_LABEL.length && (
            <span className="inline-block w-0.5 h-3.5 bg-white ml-0.5 animate-pulse" />
          )}
        </span>
      </a>
    </aside>
  );
}
