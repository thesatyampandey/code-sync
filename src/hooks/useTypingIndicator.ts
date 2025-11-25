import { useEffect, useRef, useState } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";

type TypingPayload = { email: string };

export const useTypingIndicator = (
  channel: RealtimeChannel | null,
  currentUserEmail: string
) => {
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  const [isTyping, setIsTyping] = useState(false);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const currentUserEmailRef = useRef(currentUserEmail);

  useEffect(() => {
    currentUserEmailRef.current = currentUserEmail;
  }, [currentUserEmail]);

  useEffect(() => {
    if (!channel) return;

    channel
      .on("broadcast", { event: "typing" }, ({ payload }: { payload: TypingPayload }) => {
        if (payload.email !== currentUserEmailRef.current) {
          setTypingUsers((prev) => {
            if (!prev.includes(payload.email)) {
              return [...prev, payload.email];
            }
            return prev;
          });

          setTimeout(() => {
            setTypingUsers((prev) => prev.filter((u) => u !== payload.email));
          }, 3000);
        }
      })
      .on("broadcast", { event: "stop-typing" }, ({ payload }: { payload: TypingPayload }) => {
        setTypingUsers((prev) => prev.filter((u) => u !== payload.email));
      });

    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
        typingTimeoutRef.current = null;
      }
    };
  }, [channel]);

  const handleTyping = () => {
    if (!channel || !currentUserEmail) return;

    if (!isTyping) {
      setIsTyping(true);
      channel.send({
        type: "broadcast",
        event: "typing",
        payload: { email: currentUserEmail },
      });
    }

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    const timeout = setTimeout(() => {
      setIsTyping(false);
      channel.send({
        type: "broadcast",
        event: "stop-typing",
        payload: { email: currentUserEmail },
      });
    }, 2000);

    typingTimeoutRef.current = timeout;
  };

  return { typingUsers, handleTyping };
};

