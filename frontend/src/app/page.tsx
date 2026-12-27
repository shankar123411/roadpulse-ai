"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Activity,
  AlertTriangle,
  Camera,
  CheckCircle2,
  CreditCard,
  FileDown,
  FileText,
  Film,
  MapPin,
  Scale,
  Search,
  Shield,
  Sparkles,
  Upload,
  Video,
  Volume2,
  VolumeX,
  XCircle
} from "lucide-react";
import { playSound, setSoundEnabled } from "@/lib/soundEffects";

const PYTHON_API = process.env.NEXT_PUBLIC_PYTHON_API || "http://localhost:8000";
const JAVA_API = process.env.NEXT_PUBLIC_JAVA_API || "http://localhost:8080";

interface CameraNode {
  id: string;
  name: string;
  zone: string;
  speedLimit: string;
}

const ERODE_CBE_CORRIDOR: CameraNode[] = [
  { id: "CAM-ERD-01", name: "Erode Bus Stand & Mettur Rd", zone: "Erode Main", speedLimit: "40 km/h" },
  { id: "CAM-ERD-02", name: "Perundurai Rd · GH Roundabout", zone: "Erode Main", speedLimit: "40 km/h" },
  { id: "CAM-ERD-03", name: "Brough Rd · Clock Tower", zone: "Erode Main", speedLimit: "30 km/h" },
  { id: "CAM-ERD-04", name: "Veerappanchatram · Bhavani Rd", zone: "Erode Local", speedLimit: "40 km/h" },
  { id: "CAM-ERD-05", name: "Surampatti Four Roads", zone: "Erode Local", speedLimit: "40 km/h" },
  { id: "CAM-ERD-06", name: "Thindal · Nasiyanur Ring Rd", zone: "Erode Local", speedLimit: "50 km/h" },
  { id: "CAM-ERD-07", name: "Karungalpalayam Bridge", zone: "Erode Local", speedLimit: "40 km/h" },
  { id: "CAM-NH544-05", name: "Chithode · Perundurai SIPCOT", zone: "NH-544", speedLimit: "80 km/h" },
  { id: "CAM-NH544-07", name: "Chengapalli · Avinashi Bypass", zone: "NH-544", speedLimit: "80 km/h" },
  { id: "CAM-CBE-08", name: "Neelambur · Gandhipuram, CBE", zone: "Coimbatore", speedLimit: "60 km/h" }
];

interface DetectionResult {
  plateNumber: string;
  violationCode: string;
  violationLabel: string;
  legalSection: string;
  fineAmount: number;
  vehicleType: string;
  vehicleColor?: string;
  vehicleMake?: string;
  confidence: number;
  notes: string;
  aiEngine?: string;
  location: string;
  cameraId: string;
  annotatedImageBase64: string;
  plateCropBase64: string;
  frameIndex?: number;
}

interface Challan {
  id: number;
  challanNumber: string;
  plateNumber: string;
  ownerName: string;
  rtoOffice: string;
  vehicleModel: string;
  violationLabel: string;
  legalSection: string;
  fineAmount: number;
  repeatOffender?: boolean;
  offenseCount?: number;
  disputeStatus?: string;
  disputeReason?: string;
  location: string;
  cameraId: string;
  confidence: number;
  status: "UNPAID" | "PAID" | "DISMISSED";
  paymentRef?: string;
  issuedAt: string;
  evidenceImageBase64?: string;
}

interface Stats {
  total: number;
  unpaid: number;
  paid: number;
  repeatOffenders?: number;
  disputed?: number;
  collectedRevenue: number;
  pendingRevenue: number;
  byViolation?: Record<string, number>;
}

function IndianPlateBadge({ plate }: { plate: string }) {
  return (
    <div className="inline-flex items-stretch overflow-hidden rounded-md border-2 border-[#111318] bg-white shadow-sm">
      <div className="flex flex-col items-center justify-center bg-[#1d4ed8] px-1.5 py-1 text-[8px] font-bold leading-none text-white">
        <span>IND</span>
      </div>
      <span className="px-3 py-1 font-mono text-base font-bold tracking-wider text-[#111318]">
        {plate}
      </span>
    </div>
  );
}

export default function RoadPulseSwissPortal() {
  const [activeTab, setActiveTab] = useState<"command" | "ledger" | "citizen" | "disputes">("command");
  const [inputMode, setInputMode] = useState<"photo" | "video" | "webcam">("photo");
  const [soundOn, setSoundOn] = useState(true);
  const [pythonOnline, setPythonOnline] = useState(false);
  const [visionEnabled, setVisionEnabled] = useState(false);
  const [javaOnline, setJavaOnline] = useState(false);

  const [selectedNode, setSelectedNode] = useState<CameraNode>(ERODE_CBE_CORRIDOR[1]);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>("");

  const [detecting, setDetecting] = useState(false);
  const [detection, setDetection] = useState<DetectionResult | null>(null);
  const [videoDetections, setVideoDetections] = useState<DetectionResult[]>([]);
  const [issuing, setIssuing] = useState(false);
  const [toast, setToast] = useState<string>("");

  const [challans, setChallans] = useState<Challan[]>([]);
  const [stats, setStats] = useState<Stats>({
    total: 0,
    unpaid: 0,
    paid: 0,
    repeatOffenders: 0,
    disputed: 0,
    collectedRevenue: 0,
    pendingRevenue: 0,
    byViolation: {}
  });

  const [citizenQuery, setCitizenQuery] = useState("TN 33 AB 1234");
  const [citizenResults, setCitizenResults] = useState<Challan[]>([]);
  const [searching, setSearching] = useState(false);
  const [disputeInputs, setDisputeInputs] = useState<Record<number, string>>({});

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [webcamActive, setWebcamActive] = useState(false);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 4200);
  };

  const checkHealthAndLoad = async () => {
    try {
      const pyRes = await fetch(`${PYTHON_API}/health`);
      if (pyRes.ok) {
        const d = await pyRes.json();
        setPythonOnline(true);
        setVisionEnabled(Boolean(d.visionAiEnabled));
      } else setPythonOnline(false);
    } catch {
      setPythonOnline(false);
    }

    try {
      const jRes = await fetch(`${JAVA_API}/api/v1/challans`);
      if (jRes.ok) {
        setJavaOnline(true);
        const data = await jRes.json();
        setChallans(data.challans || []);
        if (data.stats) setStats(data.stats);
      } else setJavaOnline(false);
    } catch {
      setJavaOnline(false);
    }
  };

  useEffect(() => {
    checkHealthAndLoad();
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const stopWebcam = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setWebcamActive(false);
  };

  const startWebcam = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
      setWebcamActive(true);
    } catch {
      showToast("Camera permission denied or no webcam available.");
    }
  };

  const captureWebcamAndScan = async () => {
    if (!videoRef.current) return;
    playSound("scanStart");
    const canvas = document.createElement("canvas");
    canvas.width = videoRef.current.videoWidth || 800;
    canvas.height = videoRef.current.videoHeight || 600;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(async (blob) => {
      if (!blob) return;
      const file = new File([blob], "live_cctv_capture.jpg", { type: "image/jpeg" });
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
      await runSingleImageScan(file);
    }, "image/jpeg", 0.92);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFile(file);
    setDetection(null);
    setVideoDetections([]);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const loadSampleFrame = async (scenario: "no-helmet" | "nh544-speed" | "triple-riding") => {
    try {
      setInputMode("photo");
      stopWebcam();
      const res = await fetch(`${PYTHON_API}/api/v1/sample-frame/${scenario}`);
      const data = await res.json();
      setPreviewUrl(data.imageBase64);
      setDetection(null);
      setVideoDetections([]);
      const blob = await (await fetch(data.imageBase64)).blob();
      const file = new File([blob], `${scenario}_${data.plateHint.replace(/\s+/g, "-")}.jpg`, {
        type: "image/jpeg"
      });
      setSelectedFile(file);
      const nodeIdx = scenario === "nh544-speed" ? 7 : scenario === "triple-riding" ? 9 : 0;
      setSelectedNode(ERODE_CBE_CORRIDOR[nodeIdx]);
      playSound("sample");
      showToast(`Loaded feed: ${ERODE_CBE_CORRIDOR[nodeIdx].name}`);
    } catch {
      playSound("error");
      showToast("Python AI service (:8000) is offline.");
    }
  };

  const loadSampleVideo = async () => {
    try {
      setInputMode("video");
      stopWebcam();
      setDetection(null);
      setVideoDetections([]);
      const res = await fetch(`${PYTHON_API}/api/v1/sample-video`);
      if (!res.ok) throw new Error("Failed");
      const blob = await res.blob();
      const file = new File([blob], "chithode_nh544_sample_TN-38-CK-4455.mp4", { type: "video/mp4" });
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(blob));
      setSelectedNode(ERODE_CBE_CORRIDOR[7]);
      playSound("sample");
      showToast("Loaded NH-544 sample MP4 video (TN 38 CK 4455). Click Scan Video Keyframes!");
    } catch {
      playSound("error");
      showToast("Python AI service (:8000) is offline.");
    }
  };

  const runSingleImageScan = async (fileToScan: File) => {
    playSound("scanStart");
    setDetecting(true);
    setVideoDetections([]);
    try {
      const form = new FormData();
      form.append("file", fileToScan);
      form.append("location", selectedNode.name);
      form.append("cameraId", selectedNode.id);

      const res = await fetch(`${PYTHON_API}/api/v1/detect`, { method: "POST", body: form });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setDetection(data);
      playSound("scanSuccess");
      showToast(`Detected ${data.plateNumber} · ${data.violationLabel}`);
    } catch (err: unknown) {
      playSound("error");
      showToast(err instanceof Error ? err.message : "AI scan failed");
    } finally {
      setDetecting(false);
    }
  };

  const runAiScan = async () => {
    if (!selectedFile) {
      playSound("error");
      showToast("Upload a photo/video or pick a corridor sample first.");
      return;
    }
    if (inputMode === "video") {
      playSound("scanStart");
      setDetecting(true);
      setDetection(null);
      try {
        const form = new FormData();
        form.append("file", selectedFile);
        form.append("location", selectedNode.name);
        form.append("cameraId", selectedNode.id);
        const res = await fetch(`${PYTHON_API}/api/v1/detect-video`, { method: "POST", body: form });
        const data = await res.json();
        const list: DetectionResult[] = data.detections || [];
        setVideoDetections(list);
        if (list[0]) setDetection(list[0]);
        playSound("scanSuccess");
        showToast(`Scanned ${data.totalFramesScanned || 0} video keyframes.`);
      } catch {
        playSound("error");
        showToast("Video scan failed.");
      } finally {
        setDetecting(false);
      }
      return;
    }
    await runSingleImageScan(selectedFile);
  };

  const issueChallanToJava = async (target: DetectionResult | null = detection) => {
    if (!target) return;
    setIssuing(true);
    try {
      const res = await fetch(`${JAVA_API}/api/v1/challans/issue`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(target)
      });
      if (!res.ok) throw new Error("Java Backend failed");
      const created: Challan = await res.json();
      playSound("issue");
      showToast(
        created.repeatOffender
          ? `Repeat Offender (#${created.offenseCount}) — Issued ${created.challanNumber} (₹${created.fineAmount})`
          : `Issued ${created.challanNumber} for ${created.plateNumber} (₹${created.fineAmount})`
      );
      // Clear workbench immediately so accidental double-clicks can't duplicate challans
      setDetection(null);
      setVideoDetections([]);
      setSelectedFile(null);
      setPreviewUrl("");
      await checkHealthAndLoad();
    } catch (err: unknown) {
      playSound("error");
      showToast(err instanceof Error ? err.message : "Issue failed");
    } finally {
      setIssuing(false);
    }
  };

  const payFine = async (id: number) => {
    const res = await fetch(`${JAVA_API}/api/v1/challans/${id}/pay`, { method: "POST" });
    if (res.ok) {
      playSound("pay");
      showToast("Fine paid. QR E-Challan receipt updated.");
      await checkHealthAndLoad();
      if (activeTab === "citizen") await handleCitizenSearch();
    }
  };

  const submitDispute = async (id: number) => {
    const reason = disputeInputs[id]?.trim() || "Requesting officer review of evidence";
    const res = await fetch(`${JAVA_API}/api/v1/challans/${id}/dispute`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason })
    });
    if (res.ok) {
      playSound("action");
      showToast("Dispute submitted for officer review.");
      await checkHealthAndLoad();
      await handleCitizenSearch();
    }
  };

  const resolveDispute = async (id: number, action: "APPROVE" | "REJECT") => {
    const res = await fetch(`${JAVA_API}/api/v1/challans/${id}/resolve-dispute`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action })
    });
    if (res.ok) {
      playSound(action === "APPROVE" ? "pay" : "action");
      showToast(action === "APPROVE" ? "Dispute approved — challan dismissed." : "Dispute rejected.");
      await checkHealthAndLoad();
    }
  };

  const handleCitizenSearch = async () => {
    if (!citizenQuery.trim()) return;
    playSound("action");
    setSearching(true);
    try {
      const res = await fetch(
        `${JAVA_API}/api/v1/challans/search?query=${encodeURIComponent(citizenQuery.trim())}`
      );
      const data = await res.json();
      setCitizenResults(Array.isArray(data) ? data : []);
    } finally {
      setSearching(false);
    }
  };

  const pendingDisputes = challans.filter((c) => c.disputeStatus === "PENDING");
  const violationEntries = Object.entries(stats.byViolation || {});
  const maxViolationCount = Math.max(1, ...violationEntries.map(([, v]) => v));

  return (
    <div className="min-h-screen bg-[#f6f5f1] text-[#111318]">
      {/* Top Precision Navigation Header */}
      <header className="sticky top-0 z-30 border-b border-[#e5e4df] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1380px] flex-wrap items-center justify-between gap-4 px-6 py-3">
          <div className="flex items-center gap-3">
            <img
              src="/logo.png"
              alt="RoadPulse AI Logo"
              className="h-10 w-10 rounded-lg border border-[#e5e4df] bg-[#1c1f26] object-contain p-0.5"
            />
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-extrabold tracking-tight text-[#111318]">RoadPulse AI</span>
                <span className="rounded border border-[#e5e4df] bg-[#f6f5f1] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#525866]">
                  ERODE · NH-544 · CBE
                </span>
              </div>
              <p className="text-[11px] text-[#64748b]">Traffic Enforcement &amp; ANPR E-Challan System</p>
            </div>
          </div>

          <nav className="flex items-center gap-1 rounded-lg border border-[#e5e4df] bg-[#f6f5f1] p-1">
            {[
              { id: "command", label: "Command & Scanner", icon: Camera },
              { id: "ledger", label: "Challan Ledger", icon: FileText },
              { id: "citizen", label: "Citizen Lookup", icon: Search },
              { id: "disputes", label: `Disputes (${pendingDisputes.length})`, icon: Scale }
            ].map((t) => {
              const Icon = t.icon;
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => {
                    playSound("tab");
                    setActiveTab(t.id as typeof activeTab);
                    if (t.id === "citizen") handleCitizenSearch();
                  }}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                    active ? "bg-[#1c1f26] text-white shadow-sm" : "text-[#525866] hover:text-[#111318]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {t.label}
                </button>
              );
            })}
          </nav>

          <div className="hidden items-center gap-3 font-mono text-[11px] md:flex">
            <button
              onClick={() => {
                const next = !soundOn;
                setSoundOn(next);
                setSoundEnabled(next);
                if (next) playSound("action");
              }}
              title={soundOn ? "Mute UI Sounds" : "Enable UI Sounds"}
              className={`inline-flex cursor-pointer items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold transition ${
                soundOn
                  ? "border-[#e5e4df] bg-[#f6f5f1] text-[#111318] hover:border-[#1c1f26]"
                  : "border-[#e5e4df] bg-white text-[#94a3b8]"
              }`}
            >
              {soundOn ? <Volume2 className="h-3.5 w-3.5 text-[#15803d]" /> : <VolumeX className="h-3.5 w-3.5" />}
              {soundOn ? "SFX On" : "Muted"}
            </button>
            <span className="text-[#d1d5db]">|</span>
            <span className="inline-flex items-center gap-1.5 text-[#525866]">
              <span className={`h-2 w-2 rounded-full ${pythonOnline ? "bg-[#15803d]" : "bg-[#d9381e]"}`} />
              Python {visionEnabled ? "Vision" : "OpenCV"}
            </span>
            <span className="text-[#d1d5db]">|</span>
            <span className="inline-flex items-center gap-1.5 text-[#525866]">
              <span className={`h-2 w-2 rounded-full ${javaOnline ? "bg-[#15803d]" : "bg-[#d9381e]"}`} />
              Java Spring
            </span>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="fixed right-6 top-16 z-50 rounded-lg border border-[#2d313b] bg-[#1c1f26] px-4 py-2.5 text-xs font-medium text-white shadow-xl"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>

      <main className="mx-auto max-w-[1380px] px-6 py-6">
        {/* Clean Single-Bar Telemetry Strip (Replaces generic 4 floating boxes) */}
        <div className="mb-6 grid grid-cols-2 divide-y divide-[#e5e4df] overflow-hidden rounded-xl border border-[#e5e4df] bg-white md:grid-cols-4 md:divide-x md:divide-y-0">
          {[
            { label: "Issued Challans", value: stats.total, hint: "Erode & NH-544" },
            { label: "Unpaid Notices", value: stats.unpaid, hint: "Awaiting settlement", accent: "text-[#d9381e]" },
            { label: "Repeat Offenders", value: stats.repeatOffenders || 0, hint: "+50% surcharge rule", accent: "text-[#b45309]" },
            { label: "Collected Fines", value: `₹${stats.collectedRevenue.toLocaleString("en-IN")}`, hint: "QR verified", accent: "text-[#15803d]" }
          ].map((item) => (
            <div key={item.label} className="px-5 py-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748b]">{item.label}</p>
              <p className={`mt-1 font-mono text-2xl font-bold tabular-nums ${item.accent || "text-[#111318]"}`}>
                {item.value}
              </p>
              <p className="text-[11px] text-[#94a3b8]">{item.hint}</p>
            </div>
          ))}
        </div>

        {activeTab === "command" && (
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Left Rail (3 cols): Vertical Erode -> Coimbatore NH-544 Corridor Timeline */}
            <aside className="rounded-xl border border-[#e5e4df] bg-white p-4 lg:col-span-3">
              <div className="mb-3 flex items-center justify-between border-b border-[#f0efe9] pb-2.5">
                <h2 className="text-xs font-bold uppercase tracking-wider text-[#525866]">
                  Corridor Cameras (10)
                </h2>
                <Activity className="h-3.5 w-3.5 text-[#15803d]" />
              </div>
              <div className="relative space-y-1.5 pl-4 before:absolute before:bottom-3 before:left-[7px] before:top-3 before:w-px before:bg-[#e5e4df]">
                {ERODE_CBE_CORRIDOR.map((node) => {
                  const active = selectedNode.id === node.id;
                  return (
                    <button
                      key={node.id}
                      onClick={() => {
                        playSound("camera");
                        setSelectedNode(node);
                      }}
                      className={`relative block w-full cursor-pointer rounded-lg px-2.5 py-2 text-left transition ${
                        active ? "bg-[#1c1f26] text-white" : "hover:bg-[#f6f5f1]"
                      }`}
                    >
                      <span
                        className={`absolute -left-[13px] top-3 h-2.5 w-2.5 rounded-full border-2 border-white ${
                          active ? "bg-[#d9381e]" : "bg-[#94a3b8]"
                        }`}
                      />
                      <div className="flex items-center justify-between font-mono text-[10px]">
                        <span className={active ? "text-[#f59e0b]" : "text-[#64748b]"}>{node.id}</span>
                        <span className={active ? "text-slate-300" : "text-[#94a3b8]"}>{node.zone}</span>
                      </div>
                      <p className="mt-0.5 truncate text-xs font-semibold">{node.name}</p>
                    </button>
                  );
                })}
              </div>
            </aside>

            {/* Right Main Workbench (9 cols) */}
            <div className="space-y-6 lg:col-span-9">
              <div className="grid gap-6 xl:grid-cols-12">
                {/* Input Panel */}
                <section className="rounded-xl border border-[#e5e4df] bg-white p-5 xl:col-span-5">
                  <div className="mb-4 flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-[#111318]">Capture &amp; Input</h3>
                      <p className="flex items-center gap-1 text-[11px] text-[#64748b]">
                        <MapPin className="h-3 w-3 text-[#d9381e]" /> {selectedNode.name}
                      </p>
                    </div>
                    <div className="flex rounded-lg border border-[#e5e4df] bg-[#f6f5f1] p-0.5 text-[11px]">
                      {[
                        { id: "photo", label: "Photo", icon: Camera },
                        { id: "video", label: "Video", icon: Film },
                        { id: "webcam", label: "Cam", icon: Video }
                      ].map((m) => (
                        <button
                          key={m.id}
                          onClick={() => {
                            playSound("mode");
                            setInputMode(m.id as typeof inputMode);
                            setSelectedFile(null);
                            setPreviewUrl("");
                            if (m.id === "webcam") startWebcam();
                            else stopWebcam();
                          }}
                          className={`cursor-pointer rounded-md px-2.5 py-1 font-semibold ${
                            inputMode === m.id ? "bg-[#1c1f26] text-white" : "text-[#525866]"
                          }`}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {inputMode === "webcam" ? (
                    <div className="space-y-3">
                      <div className="relative overflow-hidden rounded-lg border border-[#e5e4df] bg-[#111318]">
                        <video ref={videoRef} autoPlay playsInline className="h-52 w-full object-cover" />
                        {!webcamActive && (
                          <div className="absolute inset-0 flex items-center justify-center text-xs text-slate-300">
                            Initializing webcam feed...
                          </div>
                        )}
                      </div>
                      <button
                        onClick={captureWebcamAndScan}
                        disabled={!webcamActive || detecting}
                        className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#d9381e] py-2.5 text-xs font-bold text-white hover:bg-[#b92b15] disabled:opacity-50"
                      >
                        <Camera className="h-4 w-4" />
                        {detecting ? "Scanning Frame..." : "Capture & Run ANPR"}
                      </button>
                    </div>
                  ) : (
                    <>
                      <label className="flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-[#cbd5e1] bg-[#fafaf8] p-6 text-center transition hover:border-[#1c1f26]">
                        <Upload className="mb-2 h-5 w-5 text-[#1c1f26]" />
                        <span className="text-xs font-bold text-[#111318]">
                          {selectedFile
                            ? selectedFile.name
                            : inputMode === "video"
                              ? "Select Traffic Video (.MP4 / .MOV)"
                              : "Select Vehicle Image (JPG, PNG, WEBP)"}
                        </span>
                        <span className="mt-1 text-[11px] text-[#64748b]">
                          Real camera photos &amp; highway videos supported
                        </span>
                        <input
                          type="file"
                          accept={inputMode === "video" ? "video/*" : "image/*"}
                          onChange={handleFileChange}
                          className="hidden"
                        />
                      </label>

                      <div className="mt-3 flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] font-medium text-[#64748b]">Samples:</span>
                        <button
                          onClick={() => loadSampleFrame("no-helmet")}
                          className="cursor-pointer rounded border border-[#e5e4df] bg-[#f6f5f1] px-2 py-1 text-[11px] font-medium text-[#111318] hover:border-[#1c1f26]"
                        >
                          Erode Bus Stand
                        </button>
                        <button
                          onClick={() => loadSampleFrame("nh544-speed")}
                          className="cursor-pointer rounded border border-[#e5e4df] bg-[#f6f5f1] px-2 py-1 text-[11px] font-medium text-[#111318] hover:border-[#1c1f26]"
                        >
                          Chithode NH-544
                        </button>
                        <button
                          onClick={() => loadSampleFrame("triple-riding")}
                          className="cursor-pointer rounded border border-[#e5e4df] bg-[#f6f5f1] px-2 py-1 text-[11px] font-medium text-[#111318] hover:border-[#1c1f26]"
                        >
                          CBE Gandhipuram
                        </button>
                        <button
                          onClick={loadSampleVideo}
                          className="cursor-pointer rounded border border-[#d9381e]/30 bg-red-50 px-2 py-1 text-[11px] font-semibold text-[#d9381e] hover:border-[#d9381e]"
                        >
                          Sample Video (.MP4)
                        </button>
                      </div>

                      <button
                        onClick={runAiScan}
                        disabled={detecting || !selectedFile}
                        className="mt-4 flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#1c1f26] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#2d313b] disabled:opacity-50"
                      >
                        <Sparkles className="h-4 w-4 text-[#f59e0b]" />
                        {detecting ? "Analyzing with Python AI..." : inputMode === "video" ? "Scan Video Keyframes" : "Run ANPR & Violation Scan"}
                      </button>
                    </>
                  )}
                </section>

                {/* Evidence Output Panel */}
                <section className="rounded-xl border border-[#e5e4df] bg-white p-5 xl:col-span-7">
                  <div className="mb-4 flex items-center justify-between">
                    <h3 className="text-sm font-bold text-[#111318]">Detection Evidence &amp; Dispatch</h3>
                    {detection && (
                      <span className="rounded border border-[#e5e4df] bg-[#f6f5f1] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#525866]">
                        {detection.aiEngine} · {Math.round(detection.confidence * 100)}%
                      </span>
                    )}
                  </div>

                  {detection ? (
                    <div className="space-y-4">
                      <div className="grid gap-4 md:grid-cols-12">
                        <div className="overflow-hidden rounded-lg border border-[#e5e4df] bg-[#f6f5f1] md:col-span-7">
                          <img src={detection.annotatedImageBase64} alt="Annotated Evidence" className="w-full object-cover" />
                        </div>
                        <div className="flex flex-col justify-between space-y-3 md:col-span-5">
                          <div className="space-y-2.5 rounded-lg border border-[#e5e4df] bg-[#fafaf8] p-3.5 text-xs">
                            <div>
                              <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-[#64748b]">
                                Extracted Plate
                              </p>
                              <IndianPlateBadge plate={detection.plateNumber} />
                            </div>
                            <p className="text-[11px] text-[#334155]">
                              <b>Vehicle:</b> {detection.vehicleColor} {detection.vehicleMake} ({detection.vehicleType})
                            </p>
                            <div>
                              <p className="font-bold text-[#d9381e]">{detection.violationLabel}</p>
                              <p className="text-[10px] text-[#64748b]">{detection.legalSection}</p>
                            </div>
                            <p className="text-[11px] text-[#525866]">{detection.notes}</p>
                            <div className="flex items-center justify-between border-t border-[#e5e4df] pt-2">
                              <span className="text-[#64748b]">Base Fine</span>
                              <span className="font-mono text-base font-bold text-[#111318]">₹{detection.fineAmount}</span>
                            </div>
                          </div>

                          <button
                            onClick={() => issueChallanToJava(detection)}
                            disabled={issuing}
                            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#d9381e] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#b92b15] disabled:opacity-50"
                          >
                            <AlertTriangle className="h-4 w-4" />
                            {issuing ? "Issuing..." : "Issue E-Challan & QR PDF"}
                          </button>
                        </div>
                      </div>

                      {videoDetections.length > 1 && (
                        <div className="flex flex-wrap gap-2 border-t border-[#e5e4df] pt-3">
                          <span className="text-[11px] font-semibold text-[#64748b]">Keyframes:</span>
                          {videoDetections.map((vd, i) => (
                            <button
                              key={i}
                              onClick={() => {
                                playSound("action");
                                setDetection(vd);
                              }}
                              className={`cursor-pointer rounded px-2.5 py-1 font-mono text-[11px] ${
                                detection === vd ? "bg-[#1c1f26] text-white font-bold" : "border border-[#e5e4df] bg-[#f6f5f1] text-[#111318]"
                              }`}
                            >
                              Frame #{vd.frameIndex}: {vd.plateNumber}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : previewUrl && inputMode === "photo" ? (
                    <div className="relative flex h-64 items-center justify-center overflow-hidden rounded-lg border border-[#e5e4df] bg-[#fafaf8]">
                      <img src={previewUrl} alt="Preview" className="max-h-60 object-contain" />
                      {detecting && (
                        <div className="scan-sweep absolute inset-x-0 top-0 h-1 bg-[#d9381e] shadow-[0_0_16px_#d9381e]" />
                      )}
                    </div>
                  ) : (
                    <div className="flex h-64 flex-col items-center justify-center rounded-lg border border-dashed border-[#cbd5e1] bg-[#fafaf8] text-center">
                      <Camera className="mb-2 h-7 w-7 text-[#94a3b8]" />
                      <p className="text-xs font-medium text-[#525866]">
                        Upload a vehicle photo/video or pick a corridor sample on the left.
                      </p>
                    </div>
                  )}
                </section>
              </div>

              {/* Analytics + Recent Ledger Preview */}
              <div className="grid gap-6 xl:grid-cols-12">
                <section className="rounded-xl border border-[#e5e4df] bg-white p-5 xl:col-span-4">
                  <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-[#525866]">
                    Violation Distribution
                  </h3>
                  <div className="space-y-3">
                    {violationEntries.map(([label, count]) => (
                      <div key={label} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="font-medium text-[#111318]">{label}</span>
                          <span className="font-mono font-bold text-[#525866]">{count}</span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-[#f0efe9]">
                          <div
                            className="h-full rounded-full bg-[#d9381e]"
                            style={{ width: `${Math.round((count / maxViolationCount) * 100)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="rounded-xl border border-[#e5e4df] bg-white p-5 xl:col-span-8">
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#525866]">
                      Recent E-Challans (Java Spring Boot)
                    </h3>
                    <button
                      onClick={() => {
                        playSound("tab");
                        setActiveTab("ledger");
                      }}
                      className="cursor-pointer text-xs font-semibold text-[#d9381e] hover:underline"
                    >
                      View All &rarr;
                    </button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-[#e5e4df] text-[#64748b]">
                        <tr>
                          <th className="pb-2 pr-3">Challan</th>
                          <th className="pb-2 pr-3">Plate</th>
                          <th className="pb-2 pr-3">Violation</th>
                          <th className="pb-2 pr-3">Fine</th>
                          <th className="pb-2 pr-3">Status</th>
                          <th className="pb-2">PDF</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#f0efe9]">
                        {challans.slice(0, 5).map((c) => (
                          <tr key={c.id} className="hover:bg-[#fafaf8]">
                            <td className="py-2.5 pr-3 font-mono font-semibold text-[#111318]">
                              {c.challanNumber}
                              {c.repeatOffender && (
                                <span className="ml-1.5 rounded bg-amber-100 px-1.5 py-0.5 text-[9px] font-bold text-amber-800">
                                  REPEAT #{c.offenseCount}
                                </span>
                              )}
                            </td>
                            <td className="py-2.5 pr-3 font-mono font-bold">{c.plateNumber}</td>
                            <td className="py-2.5 pr-3 text-[#d9381e]">{c.violationLabel}</td>
                            <td className="py-2.5 pr-3 font-mono font-bold">₹{c.fineAmount}</td>
                            <td className="py-2.5 pr-3">
                              <span
                                className={`rounded px-2 py-0.5 font-mono text-[10px] font-bold ${
                                  c.status === "PAID"
                                    ? "bg-emerald-50 text-[#15803d]"
                                    : c.status === "DISMISSED"
                                      ? "bg-slate-100 text-slate-600"
                                      : "bg-red-50 text-[#d9381e]"
                                }`}
                              >
                                {c.status}
                              </span>
                            </td>
                            <td className="py-2.5">
                              <a
                                href={`${JAVA_API}/api/v1/challans/${c.id}/pdf`}
                                target="_blank"
                                rel="noreferrer"
                                onClick={() => playSound("action")}
                                className="inline-flex items-center gap-1 rounded border border-[#e5e4df] px-2 py-1 text-[11px] font-semibold hover:border-[#1c1f26]"
                              >
                                <FileDown className="h-3 w-3" /> QR PDF
                              </a>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              </div>
            </div>
          </div>
        )}

        {activeTab === "ledger" && (
          <section className="rounded-xl border border-[#e5e4df] bg-white p-6">
            <h2 className="mb-4 text-base font-bold">Full E-Challan Registry (Java Spring Boot + SQL)</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#e5e4df] text-[#64748b]">
                  <tr>
                    <th className="pb-2.5 pr-3">Challan</th>
                    <th className="pb-2.5 pr-3">Plate &amp; Owner</th>
                    <th className="pb-2.5 pr-3">Corridor Location</th>
                    <th className="pb-2.5 pr-3">Violation</th>
                    <th className="pb-2.5 pr-3">Fine</th>
                    <th className="pb-2.5 pr-3">Status</th>
                    <th className="pb-2.5">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f0efe9]">
                  {challans.map((c) => (
                    <tr key={c.id} className="hover:bg-[#fafaf8]">
                      <td className="py-2.5 pr-3 font-mono font-bold">{c.challanNumber}</td>
                      <td className="py-2.5 pr-3">
                        <div className="font-mono font-bold">{c.plateNumber}</div>
                        <div className="text-[11px] text-[#64748b]">{c.ownerName}</div>
                      </td>
                      <td className="py-2.5 pr-3 text-[#525866]">{c.location}</td>
                      <td className="py-2.5 pr-3 font-medium text-[#d9381e]">{c.violationLabel}</td>
                      <td className="py-2.5 pr-3 font-mono font-bold">₹{c.fineAmount}</td>
                      <td className="py-2.5 pr-3 font-mono font-bold">{c.status}</td>
                      <td className="py-2.5">
                        <div className="flex items-center gap-1.5">
                          <a
                            href={`${JAVA_API}/api/v1/challans/${c.id}/pdf`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded border border-[#e5e4df] px-2.5 py-1 text-[11px] font-semibold"
                          >
                            <FileDown className="h-3 w-3" /> QR PDF
                          </a>
                          {c.status === "UNPAID" && (
                            <button
                              onClick={() => payFine(c.id)}
                              className="cursor-pointer rounded bg-[#1c1f26] px-2.5 py-1 text-[11px] font-semibold text-white"
                            >
                              Mark Paid
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {activeTab === "citizen" && (
          <section className="rounded-xl border border-[#e5e4df] bg-white p-6">
            <h2 className="text-base font-bold">Citizen E-Challan Lookup, Payment &amp; Dispute</h2>
            <div className="mt-3 flex flex-wrap gap-3">
              <input
                value={citizenQuery}
                onChange={(e) => setCitizenQuery(e.target.value)}
                placeholder="Enter Vehicle Number (e.g. TN 33 AB 1234)..."
                className="min-w-[240px] flex-1 rounded-lg border border-[#cbd5e1] bg-[#fafaf8] px-4 py-2 text-xs focus:border-[#1c1f26] focus:outline-none"
              />
              <button
                onClick={handleCitizenSearch}
                disabled={searching}
                className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#1c1f26] px-5 py-2 text-xs font-bold text-white"
              >
                <Search className="h-4 w-4" />
                {searching ? "Searching..." : "Search Challans"}
              </button>
            </div>

            <div className="mt-5 grid gap-4 md:grid-cols-2">
              {citizenResults.map((c) => (
                <div key={c.id} className="space-y-3 rounded-lg border border-[#e5e4df] bg-[#fafaf8] p-4 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold">{c.challanNumber} · {c.plateNumber}</span>
                    <span className="rounded border border-[#e5e4df] bg-white px-2 py-0.5 font-mono text-[10px] font-bold">
                      {c.status}
                    </span>
                  </div>
                  <p><b>Owner:</b> {c.ownerName} ({c.rtoOffice})</p>
                  <p><b>Violation:</b> {c.violationLabel} — <b>₹{c.fineAmount}</b></p>
                  {c.evidenceImageBase64 && (
                    <img src={c.evidenceImageBase64} alt="Evidence" className="max-h-36 w-full rounded object-cover" />
                  )}
                  <div className="flex flex-wrap gap-2">
                    <a
                      href={`${JAVA_API}/api/v1/challans/${c.id}/pdf`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded border border-[#e5e4df] bg-white px-3 py-1.5 font-semibold"
                    >
                      <FileDown className="h-3.5 w-3.5" /> QR PDF
                    </a>
                    {c.status === "UNPAID" && (
                      <button
                        onClick={() => payFine(c.id)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded bg-[#d9381e] px-3 py-1.5 font-bold text-white"
                      >
                        <CreditCard className="h-3.5 w-3.5" /> Pay Fine (₹{c.fineAmount})
                      </button>
                    )}
                  </div>
                  {c.status === "UNPAID" && (!c.disputeStatus || c.disputeStatus === "NONE") && (
                    <div className="flex gap-2 border-t border-[#e5e4df] pt-2">
                      <input
                        value={disputeInputs[c.id] || ""}
                        onChange={(e) => setDisputeInputs({ ...disputeInputs, [c.id]: e.target.value })}
                        placeholder="Dispute reason..."
                        className="flex-1 rounded border border-[#cbd5e1] bg-white px-2.5 py-1 text-[11px]"
                      />
                      <button
                        onClick={() => submitDispute(c.id)}
                        className="cursor-pointer rounded border border-[#e5e4df] bg-white px-3 py-1 text-[11px] font-semibold"
                      >
                        Raise Dispute
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {activeTab === "disputes" && (
          <section className="rounded-xl border border-[#e5e4df] bg-white p-6">
            <h2 className="mb-4 text-base font-bold">Officer Dispute Review Queue</h2>
            {pendingDisputes.length === 0 ? (
              <p className="text-xs text-[#64748b]">No pending citizen disputes right now.</p>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {pendingDisputes.map((c) => (
                  <div key={c.id} className="space-y-3 rounded-lg border border-amber-300 bg-amber-50/50 p-4 text-xs">
                    <div className="flex justify-between font-mono font-bold">
                      <span>{c.challanNumber} · {c.plateNumber}</span>
                      <span>₹{c.fineAmount}</span>
                    </div>
                    <p><b>Reason:</b> {c.disputeReason}</p>
                    <div className="flex gap-2">
                      <button
                        onClick={() => resolveDispute(c.id, "APPROVE")}
                        className="inline-flex cursor-pointer items-center gap-1 rounded bg-[#15803d] px-3 py-1.5 font-bold text-white"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Approve &amp; Dismiss
                      </button>
                      <button
                        onClick={() => resolveDispute(c.id, "REJECT")}
                        className="inline-flex cursor-pointer items-center gap-1 rounded bg-[#d9381e] px-3 py-1.5 font-bold text-white"
                      >
                        <XCircle className="h-3.5 w-3.5" /> Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
