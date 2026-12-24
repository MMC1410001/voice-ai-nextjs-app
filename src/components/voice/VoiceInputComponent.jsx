"use client";

import { Bot, Mic, Pause } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import Lottie from "lottie-react";
import voiceAnimationData from "./voice-lottie-2.json";
import micAnimationData from "./mic-anim-1.json";
import pearlAnimationData from "./pearl.json";
import { Button } from "../ui/button";
import { useRouter } from "next/navigation";
import { tts } from "@/app/actions/tts";

const WS_ENDPOINT = process.env.NEXT_PUBLIC_ACMEVOICE_ENDPOINT || "wss://api.example.com/ws/chat";

export default function VoiceInputComponent() {
  const [transcript, setTranscript] = useState("");
  const [history, setHistory] = useState([]);
  const [isRecording, setIsRecording] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const audioRef = useRef(null);
  const wsRef = useRef(null);
  const hasSpokenRef = useRef(false);

  useEffect(() => {
    const connectWebSocket = () => {
      if (wsRef.current) return;

      const ws = new WebSocket(WS_ENDPOINT);
      wsRef.current = ws;

      ws.onopen = () => console.log("WebSocket connected");

      ws.onmessage = (event) => {
        if (event.data) {
          handleAIResponse(event.data);
        }
      };

      ws.onerror = (error) => {
        console.error("WebSocket error:", error);
      };

      ws.onclose = () => {
        console.log("WebSocket disconnected, reconnecting...");
        wsRef.current = null;
        setTimeout(connectWebSocket, 3000);
      };
    };

    connectWebSocket();

    return () => {
      wsRef.current?.close();
    };
  }, []);

  const sendToWebSocket = (question) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ 
        question, 
        // conversation_history: history, 
        // next_step: "search" 
      }));
    } else {
      console.error("WebSocket not connected, retrying...");
    }
  };

  const handleAIResponse = async (response) => {
    try {
      setIsThinking(false);
      const audioUrl = await tts(response);
      const audio = new Audio(audioUrl);
      audioRef.current = audio;
      audio.onplay = () => setIsSpeaking(true);
      audio.onended = () => setIsSpeaking(false);
      audio.play();

      setHistory((prev) => [...prev, { role: "model", parts: [{ text: response.text }] }]);
    } catch (error) {
      console.error("Error playing audio:", error);
    }
  };

  const handleSpeechRecognition = () => {
    if (isBusy || isRecording || isSpeaking) return;
    setIsBusy(true);

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.interimResults = true;

    if (window.speechSynthesis.speaking) {
      window.speechSynthesis.cancel();
      setIsRecording(false);
      setIsSpeaking(false);
      setIsBusy(false);
      return;
    }

    recognition.onresult = (event) => {
      const current = event.resultIndex;
      setTranscript(event.results[current][0].transcript);
    };

    recognition.onend = () => {
      setIsRecording(false);
      setIsBusy(false);
    };

    recognition.start();
    setIsRecording(true);
  };

  useEffect(() => {
    if (!transcript.trim() || hasSpokenRef.current) return;
    hasSpokenRef.current = true;

    const timer = setTimeout(() => {
      setHistory((prev) => [...prev, { role: "user", parts: [{ text: transcript }] }]);
      setIsThinking(true);
      sendToWebSocket(transcript);
    }, 800);

    return () => {
      clearTimeout(timer);
      hasSpokenRef.current = false;
    };
  }, [transcript]);

  return (
    <div className="flex flex-col items-center justify-center py-10">
      <button onClick={handleSpeechRecognition} disabled={isRecording || isBusy}>
        {isRecording ? (
          <Lottie className="w-96" animationData={micAnimationData} loop={true} />
        ) : isSpeaking ? (
          <div className="flex flex-col gap-2 items-center justify-center" onClick={() => audioRef.current?.pause()}>
            <Lottie className="w-96" animationData={voiceAnimationData} loop />
            <p className="text-gray-200 text-sm flex items-center gap-1">Click to pause <Pause /></p>
          </div>
        ) : (
          <div className="flex flex-col gap-2 items-center justify-center">
            <div className="relative w-96 h-96">
              <Lottie className="w-96 absolute" animationData={pearlAnimationData} loop={true} />
              {!isThinking && <p className="absolute left-1/2 top-1/2 -translate-x-1/2">Tap to speak</p>}
            </div>
            {isThinking && <p className="text-gray-200 text-sm flex items-center gap-1">Thinking <Bot /></p>}
          </div>
        )}
      </button>
    </div>
  );
}
