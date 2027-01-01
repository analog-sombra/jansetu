"use client";

import { useEffect, useRef, useState } from "react";
import { AudioOutlined, StopOutlined } from "@ant-design/icons";
import { Alert, Button, Card, Progress, Typography } from "antd";
import { useLanguage } from "@/components/provider/language_provider";

type RecognitionResultEvent = Event & {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      [index: number]: { transcript: string };
    };
  };
};

type RecognitionErrorEvent = Event & {
  error: string;
};

interface BrowserSpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onresult: ((event: RecognitionResultEvent) => void) | null;
  onerror: ((event: RecognitionErrorEvent) => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

type RecognitionConstructor = new () => BrowserSpeechRecognition;

type SpeechWindow = Window & {
  SpeechRecognition?: RecognitionConstructor;
  webkitSpeechRecognition?: RecognitionConstructor;
};

type VoiceDictationProps = {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
};

const { Text, Title } = Typography;

export function VoiceDictation({
  value,
  onChange,
  disabled = false,
}: VoiceDictationProps) {
  const { language, t } = useLanguage();
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const baseTextRef = useRef("");
  const finalTextRef = useRef("");
  const [supported, setSupported] = useState(true);
  const [listening, setListening] = useState(false);
  const [requestingPermission, setRequestingPermission] = useState(false);
  const [interimText, setInterimText] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    return () => recognitionRef.current?.abort();
  }, []);

  useEffect(() => {
    recognitionRef.current?.stop();
  }, [language]);

  const updateTranscript = () => {
    const finalText = [baseTextRef.current, finalTextRef.current]
      .filter(Boolean)
      .join(" ")
      .trim();
    onChange(finalText.slice(0, 1000));
  };

  const getMicrophoneError = (error: unknown) => {
    if (
      error instanceof DOMException &&
      (error.name === "NotAllowedError" || error.name === "SecurityError")
    ) {
      return t("newComplaint.voice.errorPermission");
    }
    if (error instanceof DOMException && error.name === "NotFoundError") {
      return t("newComplaint.voice.errorNoMicrophone");
    }
    if (error instanceof DOMException && error.name === "NotReadableError") {
      return t("newComplaint.voice.errorMicrophoneBusy");
    }
    return t("newComplaint.voice.errorGeneric");
  };

  const startListening = async () => {
    const speechWindow = window as SpeechWindow;
    const Recognition =
      speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition;

    if (!window.isSecureContext) {
      setError(t("newComplaint.voice.errorHttps"));
      return;
    }

    if (!Recognition) {
      setSupported(false);
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      setError(t("newComplaint.voice.errorHttps"));
      return;
    }

    setError("");
    setInterimText("");
    baseTextRef.current = value.trim();
    finalTextRef.current = "";
    setRequestingPermission(true);

    try {
      const permissionStream = await navigator.mediaDevices.getUserMedia({
        audio: true,
      });
      permissionStream.getTracks().forEach((track) => track.stop());
    } catch (permissionError) {
      setError(getMicrophoneError(permissionError));
      setRequestingPermission(false);
      return;
    }

    const recognition = new Recognition();
    recognition.lang =
      language === "hi" ? "hi-IN" : language === "pa" ? "pa-IN" : "en-IN";
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setRequestingPermission(false);
      setListening(true);
    };
    recognition.onend = () => {
      setListening(false);
      setInterimText("");
      recognitionRef.current = null;
      updateTranscript();
    };
    recognition.onerror = (event) => {
      setListening(false);
      setRequestingPermission(false);
      setInterimText("");
      setError(
        event.error === "not-allowed" || event.error === "service-not-allowed"
          ? t("newComplaint.voice.errorPermission")
          : event.error === "audio-capture"
            ? t("newComplaint.voice.errorNoMicrophone")
          : event.error === "network"
            ? t("newComplaint.voice.errorNetwork")
            : t("newComplaint.voice.errorGeneric"),
      );
    };
    recognition.onresult = (event) => {
      let interim = "";
      let final = "";

      for (let index = event.resultIndex; index < event.results.length; index++) {
        const result = event.results[index];
        const transcript = result[0]?.transcript?.trim() ?? "";
        if (result.isFinal) {
          final = [final, transcript].filter(Boolean).join(" ");
        } else {
          interim = [interim, transcript].filter(Boolean).join(" ");
        }
      }

      if (final) {
        finalTextRef.current = [finalTextRef.current, final]
          .filter(Boolean)
          .join(" ");
        updateTranscript();
      }
      setInterimText(interim);
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
      setRequestingPermission(false);
    } catch {
      setError(t("newComplaint.voice.errorGeneric"));
      setListening(false);
      setRequestingPermission(false);
      recognitionRef.current = null;
    }
  };

  const stopListening = () => {
    recognitionRef.current?.stop();
  };

  return (
    <Card
      className="voice-dictation-card"
      size="small"
      style={{
        marginBottom: 16,
        borderColor: listening ? "#ff4d4f" : "#91caff",
        background: listening ? "#fff1f0" : "#f0f7ff",
      }}
    >
      <Title level={5} style={{ marginBottom: 6 }}>
        {t("newComplaint.voice.title")}
      </Title>
      <Text type="secondary" style={{ display: "block", fontSize: 13 }}>
        {t("newComplaint.voice.guideWebSpeech")}
      </Text>

      {supported === false && (
        <Alert
          type="warning"
          showIcon
          title={t("newComplaint.voice.unsupported")}
          style={{ marginTop: 12 }}
        />
      )}

      {error && (
        <Alert
          type="error"
          showIcon
          title={error}
          closable
          onClose={() => setError("")}
          style={{ marginTop: 12 }}
        />
      )}

      <div
        className="voice-dictation-actions"
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          gap: 12,
          marginTop: 14,
        }}
      >
        <Button
          htmlType="button"
          type={listening ? "default" : "primary"}
          danger={listening}
          icon={listening ? <StopOutlined /> : <AudioOutlined />}
          onClick={listening ? stopListening : startListening}
          loading={requestingPermission}
          disabled={disabled || !supported || requestingPermission}
        >
          {listening
            ? t("newComplaint.voice.stop")
            : t("newComplaint.voice.start")}
        </Button>
        {listening && (
          <Text strong style={{ color: "#cf1322" }}>
            {t("newComplaint.voice.listening")}
          </Text>
        )}
      </div>

      {(listening || interimText) && (
        <div style={{ marginTop: 12 }}>
          <Progress percent={interimText ? 100 : 65} showInfo={false} status="active" />
          <Text style={{ display: "block", color: "#595959", minHeight: 22 }}>
            {interimText || t("newComplaint.voice.speakNow")}
          </Text>
        </div>
      )}

      <Text type="secondary" style={{ display: "block", fontSize: 12, marginTop: 12 }}>
        {t("newComplaint.voice.privacyWebSpeech")}
      </Text>
    </Card>
  );
}
