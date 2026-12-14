"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, X, LoaderCircle, AlertCircle } from "lucide-react";
import jsQR from "jsqr";

type Props = { language: "en" | "ar"; onClose: () => void; onScan: (code: string) => void };
const memberPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function QRScanner({ language, onClose, onScan }: Props) {
  const ar = language === "ar";
  const videoRef = useRef<HTMLVideoElement>(null);
  const callbacks = useRef({ onClose, onScan });
  const [state, setState] = useState<"starting" | "ready" | "failed">("starting");
  const [error, setError] = useState("");
  const [invalid, setInvalid] = useState(false);
  useEffect(() => { callbacks.current = { onClose, onScan }; }, [onClose, onScan]);
  useEffect(() => {
    let cancelled = false;
    let stream: MediaStream | undefined;
    let frame = 0;
    let last = 0;
    const video = videoRef.current;
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    function stop() {
      cancelled = true;
      cancelAnimationFrame(frame);
      stream?.getTracks().forEach(track => track.stop());
      if (video) video.srcObject = null;
    }
    function fail(code: string) { if (!cancelled) { setError(code); setState("failed"); stop(); } }
    function tick(now: number) {
      if (cancelled) return;
      if (video && ctx && video.readyState >= 2 && video.videoWidth && now - last >= 150) {
        last = now;
        try {
          const scale = Math.min(1, 960 / Math.max(video.videoWidth, video.videoHeight));
          canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
          canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const result = jsQR(pixels.data, pixels.width, pixels.height, { inversionAttempts: "attemptBoth" });
          if (result) {
            const code = result.data.trim().toLowerCase();
            if (memberPattern.test(code)) { stop(); callbacks.current.onScan(code); return; }
            setInvalid(true);
          }
        } catch { fail("scan"); return; }
      }
      frame = requestAnimationFrame(tick);
    }
    async function start() {
      if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) { fail("secure"); return; }
      if (!video || !ctx) { fail("scan"); return; }
      try {
        const acquired = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } } });
        if (cancelled) { acquired.getTracks().forEach(track => track.stop()); return; }
        stream = acquired;
        video.srcObject = stream;
        await video.play();
        if (cancelled) return;
        setState("ready");
        frame = requestAnimationFrame(tick);
      } catch (e) {
        const name = e instanceof Error ? e.name : "";
        fail(name === "NotAllowedError" ? "permission" : name === "NotFoundError" ? "missing" : "camera");
      }
    }
    function escape(e: KeyboardEvent) { if (e.key === "Escape") callbacks.current.onClose(); }
    document.addEventListener("keydown", escape);
    void start();
    return () => { stop(); document.removeEventListener("keydown", escape); };
  }, []);
  const messages: Record<string, [string, string]> = {
    secure: ["Camera requires HTTPS or localhost.", "الكاميرا تتطلب HTTPS أو localhost."],
    permission: ["Camera permission denied. Allow access in browser settings and reopen the scanner.", "تم رفض إذن الكاميرا. اسمحي باستخدامها من إعدادات المتصفح ثم أعيدي فتح الماسح."],
    missing: ["No camera found.", "لم يتم العثور على كاميرا."],
    camera: ["Unable to open camera. Check whether another app is using it.", "تعذر فتح الكاميرا. تحققي من عدم استخدامها في تطبيق آخر."],
    scan: ["Unable to scan. Try again or enter the membership ID manually.", "تعذر المسح. حاولي مجدداً أو أدخلي رقم العضوية يدوياً."],
  };
  return (
    <div className="passport-modal-overlay" onClick={onClose}>
      <section role="dialog" aria-modal="true" aria-labelledby="qr-scanner-title" className="passport-modal" onClick={e => e.stopPropagation()}>
        <button type="button" autoFocus className="modal-close" aria-label={ar ? "إغلاق" : "Close"} onClick={onClose}><X size={22} /></button>
        <div className="flex flex-col items-center gap-3 text-center">
          <Camera size={30} className="text-gold-light" />
          <h2 id="qr-scanner-title" className="reward-title">{ar ? "مسح رمز العضوية" : "Scan Membership QR"}</h2>
          <p className="text-sm text-muted">{ar ? "وجّهي الكاميرا نحو رمز QR في جواز العميل." : "Point the camera at the customer's passport QR code."}</p>
        </div>
        <div className={`relative mt-5 overflow-hidden rounded-xl bg-black ${state === "failed" ? "hidden" : ""}`}>
          <video ref={videoRef} muted playsInline autoPlay className="aspect-square w-full object-contain" />
          {state === "ready" && <div aria-hidden="true" className="pointer-events-none absolute inset-[15%] rounded-xl border-2 border-[#cda66b]" />}
        </div>
        {state === "starting" && <p role="status" className="mt-4 flex items-center justify-center gap-2 text-sm text-muted"><LoaderCircle size={18} className="animate-spin" />{ar ? "جاري فتح الكاميرا..." : "Opening camera..."}</p>}
        {state === "ready" && invalid && <p role="status" className="mt-4 text-center text-sm text-muted">{ar ? "هذا الرمز ليس رقم عضوية صالحاً. جربي رمز جواز العميل." : "This is not a valid membership ID. Scan the customer's passport QR."}</p>}
        {state === "failed" && <div role="alert" className="mt-4 flex items-start gap-2 text-sm text-muted"><AlertCircle size={20} className="shrink-0" />{(messages[error] ?? messages.camera)[ar ? 1 : 0]}</div>}
        <button type="button" className="outline-button mt-5 w-full" onClick={onClose}>{ar ? "إغلاق والبحث يدوياً" : "Close and search manually"}</button>
      </section>
    </div>
  );
}
